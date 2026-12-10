import { type LocaleParams, resolveLocale } from "@/lib/locale";

export default async function JanaPage({ params }: LocaleParams) {
  await resolveLocale(params);

  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <h1 className="font-display text-4xl text-rose-deep">Test Jana</h1>
    </section>
  );
}
