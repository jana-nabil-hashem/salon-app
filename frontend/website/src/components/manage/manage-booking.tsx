"use client";

import {
  QueryClient,
  QueryClientProvider,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { LoadError, Loading } from "@/components/booking/parts";
import { TimeStep } from "@/components/booking/time-step";
import { buttonStyles } from "@/components/ui/button-styles";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import {
  ApiError,
  cancelManagedBooking,
  fetchManagedBooking,
  fetchManageSlots,
  type ManagedBooking,
  moveManagedBooking,
} from "@/services/booking-api";
import { formatDate, formatPrice, formatTime, type Locale } from "@/shared";
import { errorKey } from "./errors";
import { ReviewForm } from "./review-form";

interface ManageProps {
  readonly apiUrl: string;
  readonly token: string;
}

const STATUS_STYLE = {
  confirmed: "bg-green-100 text-green-800",
  completed: "bg-sand text-ink",
  cancelled: "bg-blush text-rose-deep",
  no_show: "bg-blush text-rose-deep",
} as const;

function Details({ booking }: { readonly booking: ManagedBooking }) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  return (
    <div className="rounded-3xl bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-2xl text-rose-deep">
            <bdi>{booking.serviceName}</bdi>
          </p>
          <p className="text-sm text-ink-soft">
            {t("services.minutes", { count: booking.durationMinutes })} ·{" "}
            <bdi>{formatPrice(booking.price, locale)}</bdi>
          </p>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-3 py-1 text-xs font-semibold",
            STATUS_STYLE[booking.status],
          )}
        >
          {t(`manage.status.${booking.status}`)}
        </span>
      </div>
      <dl className="mt-5 grid gap-1">
        <dt className="sr-only">{t("booking.chooseStaff")}</dt>
        <dd>
          <bdi>{booking.staffName}</bdi>
        </dd>
        <dt className="sr-only">{t("booking.chooseTime")}</dt>
        <dd className="font-semibold">
          {formatDate(booking.start, locale)} ·{" "}
          <bdi dir="ltr">
            {formatTime(booking.start, locale)}–
            {formatTime(booking.end, locale)}
          </bdi>
        </dd>
      </dl>
    </div>
  );
}

function ChangeActions({
  apiUrl,
  token,
  booking,
}: ManageProps & { readonly booking: ManagedBooking }) {
  const t = useTranslations("manage");
  const locale = useLocale() as Locale;
  const client = useQueryClient();
  const [mode, setMode] = useState<"idle" | "move" | "cancel">("idle");
  const [date, setDate] = useState<string | null>(null);
  const [start, setStart] = useState<string | null>(null);
  const [moved, setMoved] = useState(false);
  const refresh = () => client.invalidateQueries({ queryKey: ["managed"] });

  const move = useMutation({
    mutationFn: (newStart: string) =>
      moveManagedBooking(apiUrl, token, newStart),
    onSuccess: async () => {
      setMoved(true);
      setMode("idle");
      setDate(null);
      setStart(null);
      await refresh();
    },
    onError: () => client.invalidateQueries({ queryKey: ["slots"] }),
  });
  const cancel = useMutation({
    mutationFn: () => cancelManagedBooking(apiUrl, token),
    onSuccess: refresh,
  });

  if (!booking.canChange) {
    return (
      <p className="mt-6 rounded-2xl bg-sand p-5 text-sm">{t("tooLate")}</p>
    );
  }

  return (
    <div className="mt-6">
      {moved && (
        <output className="mb-4 block rounded-2xl bg-green-100 p-4 text-sm">
          {t("moved")}
        </output>
      )}
      <p className="text-sm text-ink-soft">
        {t("changeUntil", {
          date: formatDate(booking.changeUntil, locale),
          time: formatTime(booking.changeUntil, locale),
        })}
      </p>

      {mode === "idle" && (
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            className={buttonStyles("primary")}
            onClick={() => {
              setMoved(false);
              setMode("move");
            }}
          >
            {t("changeTime")}
          </button>
          <button
            type="button"
            className={buttonStyles("outline")}
            onClick={() => setMode("cancel")}
          >
            {t("cancel")}
          </button>
        </div>
      )}

      {mode === "move" && (
        <>
          <TimeStep
            apiUrl={apiUrl}
            serviceIds={["manage"]}
            staffId={token}
            date={date}
            start={start}
            title={t("pickNew")}
            loadSlots={(day) => fetchManageSlots(apiUrl, token, day)}
            onDate={(day) => {
              setDate(day);
              setStart(null);
            }}
            onStart={setStart}
          />
          {move.isError && (
            <p role="alert" className="mt-4 rounded-2xl bg-blush p-4 text-sm">
              {t(`errors.${errorKey(move.error)}`)}
            </p>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              className={buttonStyles("primary")}
              disabled={!start || move.isPending}
              onClick={() => start && move.mutate(start)}
            >
              {move.isPending ? t("moving") : t("confirmMove")}
            </button>
            <button
              type="button"
              className={buttonStyles("outline")}
              onClick={() => setMode("idle")}
            >
              {t("keep")}
            </button>
          </div>
        </>
      )}

      {mode === "cancel" && (
        <div
          role="alertdialog"
          aria-labelledby="cancel-question"
          className="mt-4 rounded-2xl bg-blush p-5"
        >
          <p id="cancel-question" className="font-semibold">
            {t("cancelQuestion")}
          </p>
          {cancel.isError && (
            <p role="alert" className="mt-2 text-sm">
              {t(`errors.${errorKey(cancel.error)}`)}
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              className={buttonStyles("primary")}
              disabled={cancel.isPending}
              onClick={() => cancel.mutate()}
            >
              {cancel.isPending ? t("cancelling") : t("yesCancel")}
            </button>
            <button
              type="button"
              className={buttonStyles("outline")}
              onClick={() => setMode("idle")}
            >
              {t("keep")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Manage({ apiUrl, token }: ManageProps) {
  const t = useTranslations("manage");
  const locale = useLocale() as Locale;
  const booking = useQuery({
    queryKey: ["managed", token, locale],
    queryFn: () => fetchManagedBooking(apiUrl, token, locale),
    retry: (count, error) =>
      !(error instanceof ApiError && error.status === 404) && count < 1,
  });

  if (booking.isPending) return <Loading />;
  if (booking.isError) {
    return booking.error instanceof ApiError && booking.error.status === 404 ? (
      <p role="alert" className="rounded-2xl bg-blush p-6">
        {t("notFound")}
      </p>
    ) : (
      <LoadError onRetry={() => booking.refetch()} />
    );
  }

  const data = booking.data;
  return (
    <>
      <h1 className="font-display text-4xl text-rose-deep">{t("title")}</h1>
      <p className="mt-2 mb-6 text-ink-soft">
        <bdi>{t("hello", { name: data.customerName })}</bdi>
      </p>
      <Details booking={data} />

      {data.status === "confirmed" && (
        <ChangeActions apiUrl={apiUrl} token={token} booking={data} />
      )}
      {data.status === "cancelled" && (
        <div className="mt-6">
          <p>{t("cancelled")}</p>
          <Link href="/book" className={buttonStyles("primary", "mt-4")}>
            {t("bookAgain")}
          </Link>
        </div>
      )}
      {(data.canReview || data.review) && (
        <ReviewForm apiUrl={apiUrl} token={token} review={data.review} />
      )}
    </>
  );
}

/** The customer's page for one booking: see, move, cancel and review it. */
export function ManageBooking(props: ManageProps) {
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: 1 } } }),
  );
  return (
    <QueryClientProvider client={client}>
      <Manage {...props} />
    </QueryClientProvider>
  );
}
