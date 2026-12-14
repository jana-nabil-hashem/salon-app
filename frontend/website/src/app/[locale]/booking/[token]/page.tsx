import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ManageBooking } from "@/components/manage/manage-booking";
import { config } from "@/lib/config";
import { resolveLocale } from "@/lib/locale";

interface ManagePageProps {
  readonly params: Promise<{ locale: string; token: string }>;
}

export async function generateMetadata({
  params,
}: ManagePageProps): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale });
  // A private page: never indexed, and the secret link never leaks.
  return {
    title: `${t("manage.title")} | ${t("common.brand")}`,
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}

export default async function ManagePage({ params }: ManagePageProps) {
  await resolveLocale(params);
  const { token } = await params;
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6 md:py-16">
      <ManageBooking apiUrl={config.apiUrl} token={token} />
    </div>
  );
}
