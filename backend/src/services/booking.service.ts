import { Types } from "mongoose";
import type { Env } from "../config/env";
import { checkAnswers } from "../content/form.service";
import type { CustomerDetails, EmailLinks } from "../emails/booking-emails";
import type { Mailer } from "../emails/mailer";
import { AdminModel } from "../models/admin.model";
import { type BookingDocument, BookingModel } from "../models/booking.model";
import { localize } from "../models/common";
import { servicePrice } from "../models/service.model";
import {
  insertBooking,
  insertBookings,
} from "../repositories/booking.repository";
import { findServiceStaff } from "../repositories/catalog.repository";
import type {
  BookingConfirmation,
  GroupConfirmation,
  GuestConfirmation,
  ServiceStaff,
  Slot,
} from "../shared/booking";
import type { Locale } from "../shared/constants";
import { toSalonDay } from "../shared/format";
import { AppError } from "../utils/app-error";
import { assignStaff } from "../utils/group";
import { logger } from "../utils/logger";
import { newManageToken } from "../utils/manage-token";
import {
  ANY_STAFF,
  type BookingInput,
  type GroupBookingInput,
  type GroupGuest,
} from "../validators/booking.validator";
import { findAvailability, type SlotQuery } from "./availability.service";
import {
  type BookingEmailOptions,
  sendBookingEmails,
  sendCustomerNotice,
  sendGroupConfirmation,
} from "./notification.service";

/** The confirmation of a saved booking, from its stored copy. */
export const savedConfirmation = (
  saved: Pick<BookingDocument, "snapshot" | "start">,
): BookingConfirmation => ({
  serviceName: saved.snapshot.serviceName,
  staffName: saved.snapshot.staffName,
  price: saved.snapshot.price,
  durationMinutes: saved.snapshot.durationMinutes,
  start: saved.start.toISOString(),
});

/** Creates the booking operations: stylists, free times and saving a booking. */
export function createBookingService(env: Env, mailer: Mailer | null) {
  const staff = (
    serviceIds: string | readonly string[],
    locale: Locale,
  ): Promise<ServiceStaff> => findServiceStaff(serviceIds, locale);

  /** Ids of the active stylists who offer every one of the services. */
  const serviceStaffIds = async (serviceIds: readonly string[]) =>
    (await findServiceStaff(serviceIds, "en")).map((member) => member.id);

  /** Free starts; with "any", the times when at least one stylist is free. */
  const freeStarts = async (query: SlotQuery): Promise<number[]> => {
    if (query.staffId !== ANY_STAFF) {
      return (await findAvailability(query)).starts;
    }
    const ids = await serviceStaffIds(query.serviceIds);
    if (!ids.length) throw new AppError("invalid_choice", 422);
    const each = await Promise.all(
      ids.map((staffId) => findAvailability({ ...query, staffId })),
    );
    return [...new Set(each.flatMap((found) => found.starts))].sort(
      (a, b) => a - b,
    );
  };

  const slots = async (query: SlotQuery): Promise<Slot[]> =>
    (await freeStarts(query)).map((start) => ({
      start: new Date(start).toISOString(),
    }));

  /**
   * The stylists to try for a booking. With "any": those free at that time,
   * least busy that day first, so work is shared fairly.
   */
  const candidates = async (input: BookingInput, start: number) => {
    const date = toSalonDay(new Date(start));
    const ids =
      input.staffId === ANY_STAFF
        ? await serviceStaffIds(input.serviceIds)
        : [input.staffId];
    const found = await Promise.all(
      ids.map((staffId) =>
        findAvailability({ serviceIds: input.serviceIds, staffId, date }),
      ),
    );
    const free = found.filter((option) => option.starts.includes(start));
    if (free.length < 2) return free;
    const loads = await Promise.all(
      free.map((option) =>
        BookingModel.countDocuments({
          staff: option.staff._id,
          status: { $ne: "cancelled" },
          start: { $gte: new Date(start - 12 * 3_600_000) },
          end: { $lte: new Date(start + 12 * 3_600_000) },
        }),
      ),
    );
    return free
      .map((option, index) => ({ option, load: loads[index] ?? 0 }))
      .sort((a, b) => a.load - b.load)
      .map(({ option }) => option);
  };

  /** The links in the emails; `token` adds the customer's manage page. */
  const links = (locale: Locale, token?: string): EmailLinks => ({
    website: env.WEB_ORIGIN,
    dashboard: env.DASHBOARD_ORIGIN,
    ...(token && { manage: `${env.WEB_ORIGIN}/${locale}/booking/${token}` }),
  });

  /** Active stylist accounts linked to the booked stylist. */
  const stylistAccounts = (staffId: Types.ObjectId | string) =>
    AdminModel.find({ staff: staffId, isActive: true, isDeleted: false })
      .select("email firstName")
      .lean()
      .catch((error: unknown) => {
        logger.error({ err: error }, "Stylist accounts not loaded");
        return [];
      });

  /** Emails everyone about a booking event and records how it went. */
  const notify = async (
    id: string,
    staffId: Types.ObjectId | string,
    confirmation: BookingConfirmation,
    customer: CustomerDetails,
    options: BookingEmailOptions & { token?: string } = {},
  ) => {
    const emailStatus = await sendBookingEmails(
      mailer,
      env.OWNER_EMAIL,
      confirmation,
      customer,
      {
        ...options,
        links: links(customer.locale, options.token),
        stylists: await stylistAccounts(staffId),
      },
    );
    await BookingModel.updateOne({ _id: id }, { emailStatus }).catch(
      (error: unknown) =>
        logger.error({ err: error }, "Email status not saved"),
    );
  };

  /**
   * Sends the emails of a saved booking again, with a new manage link
   * (only a hash of the old one was kept).
   */
  const resend = async (id: string): Promise<void> => {
    const saved = await BookingModel.findById(id).lean();
    if (!saved || saved.status !== "confirmed") {
      throw new AppError("Only a confirmed booking can be emailed", 409);
    }
    const { token, hash } = newManageToken();
    await BookingModel.updateOne({ _id: id }, { manageTokenHash: hash });
    await notify(id, saved.staff, savedConfirmation(saved), saved.customer, {
      answers: saved.answers,
      token,
    });
  };

  /** After a visit: asks the customer for a review, once. */
  const requestReview = async (id: string): Promise<void> => {
    const { token, hash } = newManageToken();
    const saved = await BookingModel.findOneAndUpdate(
      { _id: id, status: "completed", reviewRequestedAt: null },
      { manageTokenHash: hash, reviewRequestedAt: new Date() },
      { new: true },
    ).lean();
    if (!saved) return;
    await sendCustomerNotice(
      mailer,
      savedConfirmation(saved),
      saved.customer,
      links(saved.customer.locale, token),
      "review",
    );
  };

  /**
   * Reminds customers the day before. A booking made less than a day ahead
   * gets none (its confirmation is fresh), nor one starting within the hour.
   * Each booking is claimed before sending, so it is reminded only once.
   */
  const sendDueReminders = async (now = new Date()): Promise<number> => {
    const HOUR = 60 * 60 * 1000;
    let sent = 0;
    for (;;) {
      const saved = await BookingModel.findOneAndUpdate(
        {
          status: "confirmed",
          reminderSentAt: null,
          start: {
            $gt: new Date(now.getTime() + HOUR),
            $lte: new Date(now.getTime() + 24 * HOUR),
          },
          $expr: {
            $lte: ["$createdAt", { $subtract: ["$start", 24 * HOUR] }],
          },
        },
        { reminderSentAt: now },
        { new: true, sort: { start: 1 } },
      ).lean();
      if (!saved) return sent;
      await sendCustomerNotice(
        mailer,
        savedConfirmation(saved),
        saved.customer,
        links(saved.customer.locale),
        "reminder",
      );
      sent += 1;
    }
  };

  /** After a no-show: tells the customer, once, with a link to book again. */
  const sendMissedNotice = async (id: string): Promise<void> => {
    const saved = await BookingModel.findOneAndUpdate(
      { _id: id, status: "no_show", missedNoticeAt: null },
      { missedNoticeAt: new Date() },
      { new: true },
    ).lean();
    if (!saved) return;
    const { locale } = saved.customer;
    await sendCustomerNotice(
      mailer,
      savedConfirmation(saved),
      saved.customer,
      {
        ...links(locale),
        // The same service is already chosen on the booking page.
        bookAgain: `${env.WEB_ORIGIN}/${locale}/book?service=${String(saved.service)}`,
      },
      "missed",
    );
  };

  /** Re-checks the choice, saves it, then emails without delaying the reply. */
  const book = async (input: BookingInput): Promise<BookingConfirmation> => {
    const start = Date.parse(input.start);
    const options = await candidates(input, start);
    if (!options.length) throw new AppError("slot_unavailable", 409);
    const answers = await checkAnswers("booking", input.answers);
    const { name, phone, email, locale } = input;

    // With "any", if two people take the same stylist at once, try the next.
    for (const [index, found] of options.entries()) {
      const { services, durationMinutes } = found;
      const [first] = services;
      if (!first) throw new AppError("invalid_choice", 422);
      const names = (lang: Locale) =>
        services.map((item) => localize(item.name, lang)).join(" + ");
      const price = services.reduce(
        (sum, item) => sum + servicePrice(item).price,
        0,
      );
      const confirmation: BookingConfirmation = {
        serviceName: names(locale),
        staffName: localize(found.staff.name, locale),
        start: new Date(start).toISOString(),
        durationMinutes,
        price,
      };
      const { token, hash } = newManageToken();
      let id: string;
      try {
        // The transaction has the final say if two people pick one time.
        id = await insertBooking({
          answers,
          service: first._id,
          ...(services.length > 1 && {
            items: services.map((item) => ({
              service: item._id,
              name: localize(item.name, "en"),
              price: servicePrice(item).price,
              durationMinutes: item.durationMinutes,
            })),
          }),
          staff: found.staff._id,
          start: new Date(start),
          end: new Date(start + durationMinutes * 60_000),
          customer: { name, phone, email, locale },
          manageTokenHash: hash,
          snapshot: {
            serviceName: names("en"),
            staffName: localize(found.staff.name, "en"),
            price,
            durationMinutes,
          },
        });
      } catch (error) {
        const last = index === options.length - 1;
        if (!last && error instanceof AppError && error.statusCode === 409)
          continue;
        throw error;
      }
      void notify(id, found.staff._id, confirmation, input, { answers, token });
      return confirmation;
    }
    throw new AppError("slot_unavailable", 409);
  };

  /** Each guest's possible stylists that day, with their free starts. */
  const guestOptions = (guests: readonly GroupGuest[], date: string) =>
    Promise.all(
      guests.map(async (guest) => {
        const ids =
          guest.staffId === ANY_STAFF
            ? await serviceStaffIds(guest.serviceIds)
            : [guest.staffId];
        if (!ids.length) throw new AppError("invalid_choice", 422);
        const found = await Promise.all(
          ids.map((staffId) =>
            findAvailability({ serviceIds: guest.serviceIds, staffId, date }),
          ),
        );
        return found.map((option) => ({
          ...option,
          free: new Set(option.starts),
        }));
      }),
    );
  type GuestOption = Awaited<ReturnType<typeof guestOptions>>[number][number];

  /** One different, free stylist per guest at this start, or null. */
  const groupAt = (
    options: readonly (readonly GuestOption[])[],
    start: number,
  ): GuestOption[] | null => {
    const free = options.map((list) => list.filter((o) => o.free.has(start)));
    const pick = assignStaff(
      free.map((list) => list.map((o) => String(o.staff._id))),
    );
    if (!pick) return null;
    const chosen = free.flatMap((list, index) =>
      list.filter((o) => String(o.staff._id) === pick[index]).slice(0, 1),
    );
    return chosen.length === free.length ? chosen : null;
  };

  /** Times when the whole group can start together. */
  const groupSlots = async (query: {
    date: string;
    guests: readonly GroupGuest[];
  }): Promise<Slot[]> => {
    const options = await guestOptions(query.guests, query.date);
    const starts = [
      ...new Set(options.flatMap((list) => list.flatMap((o) => o.starts))),
    ].sort((a, b) => a - b);
    return starts
      .filter((start) => groupAt(options, start))
      .map((start) => ({ start: new Date(start).toISOString() }));
  };

  /**
   * Books everyone in a group at one start, each with her own stylist, all
   * or nothing. The customer gets one email; each stylist her own notice.
   */
  const bookGroup = async (
    input: GroupBookingInput,
  ): Promise<GroupConfirmation> => {
    const start = Date.parse(input.start);
    const options = await guestOptions(
      input.guests,
      toSalonDay(new Date(start)),
    );
    const chosen = groupAt(options, start);
    if (!chosen) throw new AppError("slot_unavailable", 409);
    const answers = await checkAnswers("booking", input.answers);
    const { name, phone, email, locale } = input;
    const group = new Types.ObjectId();
    const guestLabel = (index: number, lang: Locale) =>
      lang === "ar" ? `ضيفة ${index + 1}` : `Guest ${index + 1}`;

    const parts = chosen.map((found, index) => {
      const guest = input.guests[index];
      const own = index === 0 ? name : guest?.name?.trim();
      const { services, durationMinutes } = found;
      const names = (lang: Locale) =>
        services.map((item) => localize(item.name, lang)).join(" + ");
      const price = services.reduce(
        (sum, item) => sum + servicePrice(item).price,
        0,
      );
      const token = newManageToken();
      const first = services[0];
      if (!first) throw new AppError("invalid_choice", 422);
      const confirmation: GuestConfirmation = {
        guestName: own || guestLabel(index, locale),
        serviceName: names(locale),
        staffName: localize(found.staff.name, locale),
        start: new Date(start).toISOString(),
        durationMinutes,
        price,
      };
      const doc = {
        group,
        answers: index === 0 ? answers : [],
        service: first._id,
        ...(services.length > 1 && {
          items: services.map((item) => ({
            service: item._id,
            name: localize(item.name, "en"),
            price: servicePrice(item).price,
            durationMinutes: item.durationMinutes,
          })),
        }),
        staff: found.staff._id,
        start: new Date(start),
        end: new Date(start + durationMinutes * 60_000),
        // The salon sees who each guest came with.
        customer: {
          name: own || `${name} · ${guestLabel(index, "en")}`,
          phone,
          email,
          locale,
        },
        manageTokenHash: token.hash,
        snapshot: {
          serviceName: names("en"),
          staffName: localize(found.staff.name, "en"),
          price,
          durationMinutes,
        },
      };
      return {
        doc,
        confirmation,
        token: token.token,
        staffId: found.staff._id,
      };
    });

    const ids = await insertBookings(parts.map((part) => part.doc));
    const result: GroupConfirmation = {
      start: new Date(start).toISOString(),
      guests: parts.map((part) => part.confirmation),
    };
    // Emails go out in the background, after the reply.
    void (async () => {
      for (const [index, part] of parts.entries()) {
        const id = ids[index];
        if (!id) continue;
        await notify(id, part.staffId, part.confirmation, part.doc.customer, {
          answers: part.doc.answers,
          customerEmail: false,
        });
      }
      await sendGroupConfirmation(
        mailer,
        result,
        { name, phone, email, locale },
        links(locale, parts[0]?.token),
      );
    })().catch((error: unknown) =>
      logger.error({ err: error }, "Group emails failed"),
    );
    return result;
  };

  return {
    staff,
    slots,
    groupSlots,
    book,
    bookGroup,
    resend,
    requestReview,
    sendMissedNotice,
    sendDueReminders,
    notify,
  };
}

export type BookingService = ReturnType<typeof createBookingService>;
