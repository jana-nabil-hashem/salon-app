"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { buttonStyles } from "@/components/ui/button-styles";
import { cn } from "@/lib/utils";

interface StepProps {
  readonly title: string;
  readonly children: ReactNode;
}

export function Step({ title, children }: StepProps) {
  return (
    <section className="animate-rise mt-10">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

interface ChoiceProps {
  readonly selected: boolean;
  readonly onSelect: () => void;
  readonly className?: string;
  readonly children: ReactNode;
}

export function Choice(props: ChoiceProps) {
  return (
    <button
      type="button"
      aria-pressed={props.selected}
      onClick={props.onSelect}
      className={cn(
        "min-h-11 rounded-2xl border-2 px-4 py-2 transition duration-200 ease-out",
        props.selected
          ? "border-rose-dark bg-blush"
          : "border-transparent bg-sand hover:border-rose",
        props.className,
      )}
    >
      {props.children}
    </button>
  );
}

export function Loading() {
  const t = useTranslations("booking");
  return (
    <output className="block animate-pulse rounded-2xl bg-sand p-6">
      {t("loading")}
    </output>
  );
}

export function LoadError({ onRetry }: { readonly onRetry: () => void }) {
  const t = useTranslations("booking");
  return (
    <div role="alert" className="rounded-2xl bg-blush p-6">
      <p>{t("loadError")}</p>
      <button
        type="button"
        onClick={onRetry}
        className={buttonStyles("primary", "mt-4")}
      >
        {t("retry")}
      </button>
    </div>
  );
}
