"use client";

import { useTranslations } from "next-intl";
import { type ReactNode, useEffect, useRef } from "react";
import { buttonStyles } from "@/components/ui/button-styles";
import { cn } from "@/lib/utils";

interface StepProps {
  readonly title: string;
  readonly children: ReactNode;
  /** Scrolls this step into view when it appears, after an earlier choice. */
  readonly scrollOnShow?: boolean;
}

/** Scrolls the element into view once, when it first appears. */
function useScrollOnShow<T extends HTMLElement>(enabled: boolean) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (!enabled) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    ref.current?.scrollIntoView({
      behavior: calm ? "auto" : "smooth",
      block: "start",
    });
  }, [enabled]);
  return ref;
}

/** Wraps a later step that is not a Step, so it scrolls into view too. */
export function InView({ children }: { readonly children: ReactNode }) {
  const ref = useScrollOnShow<HTMLDivElement>(true);
  return (
    <div ref={ref} className="scroll-mt-24">
      {children}
    </div>
  );
}

export function Step({ title, children, scrollOnShow = false }: StepProps) {
  const ref = useScrollOnShow<HTMLElement>(scrollOnShow);

  return (
    <section ref={ref} className="animate-rise mt-10 scroll-mt-24">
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
