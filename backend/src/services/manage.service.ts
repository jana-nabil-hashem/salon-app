import { BookingModel } from "../models/booking.model";
import { localize } from "../models/common";
import { TestimonialModel } from "../models/content.model";
import { ServiceModel } from "../models/service.model";
import { StaffMemberModel } from "../models/staff-member.model";
import { cancelBooking, moveBooking } from "../repositories/booking.repository";
import { CHANGE_NOTICE_HOURS, type Locale } from "../shared/constants";
import { toSalonDay } from "../shared/format";
import { AppError } from "../utils/app-error";
import { hashManageToken } from "../utils/manage-token";
import { findAvailability } from "./availability.service";
import { type BookingService, savedConfirmation } from "./booking.service";

const HOUR = 60 * 60 * 1000;

/** The customer's own booking, found by the secret in her link. */
async function findByToken(token: string) {
  const saved = await BookingModel.findOne({
    manageTokenHash: hashManageToken(token),
  }).lean();
  // One message for a wrong and an old link, so links cannot be guessed.
  if (!saved) throw new AppError("booking_not_found", 404);
  return saved;
}

type Saved = Awaited<ReturnType<typeof findByToken>>;

/** The booked services, in order (several when booked together). */
const serviceIdsOf = (saved: Saved) =>
  saved.items?.length
    ? saved.items.map((item) => String(item.service))
    : [String(saved.service)];

const changeUntil = (saved: Saved) =>
  new Date(saved.start.getTime() - CHANGE_NOTICE_HOURS * HOUR);

const canChange = (saved: Saved) =>
  saved.status === "confirmed" && Date.now() < changeUntil(saved).getTime();

const visited = (saved: Saved) =>
  saved.status === "completed" ||
  (saved.status === "confirmed" && saved.end.getTime() < Date.now());

/** "Rima Haddad" → "Rima H.", so reviews never show full names. */
const shortName = (name: string) => {
  const [first = "", ...rest] = name.trim().split(/\s+/);
  const last = rest.at(-1);
  return last ? `${first} ${last[0]?.toUpperCase()}.` : first;
};

/** What customers can do from the link in their emails. */
export function createManageService(bookings: BookingService) {
  /** The booking as the customer sees it, in her language. */
  const view = async (token: string, lang: Locale) => {
    const saved = await findByToken(token);
    const ids = serviceIdsOf(saved);
    const [services, staff, review] = await Promise.all([
      ServiceModel.find({ _id: { $in: ids } })
        .select("name")
        .lean(),
      StaffMemberModel.findById(saved.staff).select("name").lean(),
      TestimonialModel.findOne({ booking: saved._id })
        .select("rating quote")
        .lean(),
    ]);
    return {
      status: saved.status,
      serviceId: String(saved.service),
      staffId: String(saved.staff),
      serviceName:
        services.length === ids.length
          ? ids
              .map((id) =>
                localize(
                  services.find((s) => String(s._id) === id)?.name,
                  lang,
                ),
              )
              .join(" + ")
          : saved.snapshot.serviceName,
      staffName: localize(staff?.name, lang) || saved.snapshot.staffName,
      start: saved.start.toISOString(),
      end: saved.end.toISOString(),
      price: saved.snapshot.price,
      durationMinutes: saved.snapshot.durationMinutes,
      customerName: saved.customer.name.split(/\s+/)[0] ?? "",
      changeUntil: changeUntil(saved).toISOString(),
      canChange: canChange(saved),
      canReview: visited(saved) && !review,
      review: review
        ? { rating: review.rating ?? 5, comment: review.quote.en }
        : null,
    };
  };

  const assertChangeable = (saved: Saved) => {
    if (!canChange(saved)) throw new AppError("too_late_to_change", 409);
  };

  /** Free times on one day, counting the booking's own time as free. */
  const slots = async (token: string, date: string) => {
    const saved = await findByToken(token);
    assertChangeable(saved);
    const { starts } = await findAvailability({
      serviceIds: serviceIdsOf(saved),
      staffId: String(saved.staff),
      date,
      ignoreBooking: String(saved._id),
    });
    return starts.map((start) => ({ start: new Date(start).toISOString() }));
  };

  const cancel = async (token: string): Promise<void> => {
    const saved = await findByToken(token);
    assertChangeable(saved);
    if (!(await cancelBooking(String(saved._id)))) {
      throw new AppError("too_late_to_change", 409);
    }
    void bookings.notify(
      String(saved._id),
      saved.staff,
      savedConfirmation(saved),
      saved.customer,
      { event: "cancelled" },
    );
  };

  const move = async (token: string, startIso: string): Promise<void> => {
    const saved = await findByToken(token);
    assertChangeable(saved);
    const start = Date.parse(startIso);
    const { starts } = await findAvailability({
      serviceIds: serviceIdsOf(saved),
      staffId: String(saved.staff),
      date: toSalonDay(new Date(start)),
      ignoreBooking: String(saved._id),
    });
    if (!starts.includes(start)) throw new AppError("slot_unavailable", 409);
    await moveBooking(
      String(saved._id),
      saved.staff,
      new Date(start),
      saved.snapshot.durationMinutes,
    );
    void bookings.notify(
      String(saved._id),
      saved.staff,
      savedConfirmation({ ...saved, start: new Date(start) }),
      saved.customer,
      { event: "moved", token },
    );
  };

  /** Saves the customer's review, hidden until the owner publishes it. */
  const review = async (
    token: string,
    input: { rating: number; comment: string },
  ): Promise<void> => {
    const saved = await findByToken(token);
    if (!visited(saved)) throw new AppError("not_visited_yet", 409);
    try {
      await TestimonialModel.create({
        booking: saved._id,
        author: shortName(saved.customer.name),
        quote: { en: input.comment, ar: input.comment },
        rating: input.rating,
        serviceName: saved.snapshot.serviceName,
        staffName: saved.snapshot.staffName,
        staff: saved.staff,
        isPublished: false,
      });
    } catch (error) {
      if (error instanceof Error && "code" in error && error.code === 11000) {
        throw new AppError("already_reviewed", 409);
      }
      throw error;
    }
  };

  return { view, slots, cancel, move, review };
}

export type ManageService = ReturnType<typeof createManageService>;
