"use client";

import { useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/button-styles";

export default function ErrorPage({ reset }: { readonly reset: () => void }) {
  const t = useTranslations("error");

  return (
    <div role="alert" className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="font-display text-4xl text-rose-deep">{t("title")}</h1>
      <button
        type="button"
        onClick={reset}
        className={buttonStyles("primary", "mt-8")}
      >
        {t("retry")}
      </button>
    </div>
  );
}
