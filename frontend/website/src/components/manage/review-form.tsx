"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { buttonStyles } from "@/components/ui/button-styles";
import { cn } from "@/lib/utils";
import { reviewManagedBooking } from "@/services/booking-api";
import { errorKey } from "./errors";

interface ReviewFormProps {
  readonly apiUrl: string;
  readonly token: string;
  readonly review: { rating: number; comment: string } | null;
}

/** Five stars, read-only or as radio buttons. */
export function Stars({
  value,
  onChange,
}: {
  readonly value: number;
  readonly onChange?: (value: number) => void;
}) {
  const t = useTranslations("manage");
  if (!onChange) {
    return (
      <span
        role="img"
        aria-label={t("stars", { count: value })}
        className="text-xl text-rose"
      >
        {"★".repeat(value)}
        <span className="text-sand">{"★".repeat(5 - value)}</span>
      </span>
    );
  }
  return (
    <fieldset className="flex gap-1">
      <legend className="sr-only">{t("reviewTitle")}</legend>
      {[1, 2, 3, 4, 5].map((star) => (
        <label
          key={star}
          className={cn(
            "cursor-pointer text-4xl leading-none transition hover:scale-110 has-focus-visible:outline-2 has-focus-visible:outline-rose-dark",
            star <= value ? "text-rose" : "text-sand",
          )}
        >
          <input
            type="radio"
            name="rating"
            value={star}
            checked={value === star}
            onChange={() => onChange(star)}
            className="sr-only"
          />
          <span aria-hidden="true">★</span>
          <span className="sr-only">{t("stars", { count: star })}</span>
        </label>
      ))}
    </fieldset>
  );
}

/** Asks for stars and a few words, or shows the review already sent. */
export function ReviewForm({ apiUrl, token, review }: ReviewFormProps) {
  const t = useTranslations("manage");
  const client = useQueryClient();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const send = useMutation({
    mutationFn: () => reviewManagedBooking(apiUrl, token, { rating, comment }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["managed"] }),
  });

  if (review) {
    return (
      <section className="mt-8 rounded-3xl bg-blush/50 p-6">
        <h2 className="font-semibold">{t("thanks")}</h2>
        <p className="mt-3 text-sm text-ink-soft">{t("yourReview")}</p>
        <Stars value={review.rating} />
        <p className="mt-2">
          <bdi>{review.comment}</bdi>
        </p>
      </section>
    );
  }

  return (
    <section className="mt-8 rounded-3xl bg-white p-6 shadow-sm">
      <h2 className="font-display text-2xl text-rose-deep">
        {t("reviewTitle")}
      </h2>
      <p className="mt-1 text-sm text-ink-soft">{t("reviewIntro")}</p>
      <form
        className="mt-5 grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          send.mutate();
        }}
      >
        <Stars value={rating} onChange={setRating} />
        <label className="grid gap-2 text-sm font-semibold">
          {t("comment")}
          <textarea
            required
            minLength={3}
            maxLength={1000}
            rows={4}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="rounded-2xl border-2 border-sand bg-cream p-3 font-normal focus:border-rose-dark focus:outline-none"
          />
        </label>
        {send.isError && (
          <p role="alert" className="rounded-2xl bg-blush p-4 text-sm">
            {t(`errors.${errorKey(send.error)}`)}
          </p>
        )}
        <button
          type="submit"
          className={buttonStyles("primary", "justify-self-start")}
          disabled={send.isPending}
        >
          {send.isPending ? t("sending") : t("sendReview")}
        </button>
      </form>
    </section>
  );
}
