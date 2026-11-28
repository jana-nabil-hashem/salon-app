"use client";

import { useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/button-styles";
import { Link, usePathname } from "@/i18n/navigation";

export function MobileBookBar() {
  const t = useTranslations("common");
  // The booking page has its own buttons.
  if (usePathname() === "/book") return null;

  return (
    // Sticky, not fixed: it takes its own space and never covers content.
    <div className="sticky bottom-0 z-10 border-t border-sand bg-cream/95 p-3 backdrop-blur sm:hidden">
      <Link href="/book" className={buttonStyles("primary", "w-full")}>
        {t("bookNow")}
      </Link>
    </div>
  );
}
