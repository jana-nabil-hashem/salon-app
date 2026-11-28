import Link from "next/link";
import { supabase } from "@/app/lib/supabase";

export const dynamic = "force-dynamic";

const SALON_NAME = "Salon Jana";
const TZ = "Asia/Beirut";

const TABS = [
  ["About", "#about"],
  ["Services", "#services"],
  ["Team", "#team"],
  ["Hours", "#hours"],
];

const HOURS = [
  ["Monday", "09:00 - 17:00"],
  ["Tuesday", "09:00 - 17:00"],
  ["Wednesday", "09:00 - 17:00"],
  ["Thursday", "09:00 - 17:00"],
  ["Friday", "09:00 - 17:00"],
  ["Saturday", "Closed"],
  ["Sunday", "Closed"],
];

const BADGES = ["Instant confirmation", "Walk-ins welcome", "Parking nearby"];

function openStatus() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    weekday: "short",
    hour: "numeric",
    minute: "numeric",
    hour12: false,
  }).formatToParts(new Date());
  const get = (type) => parts.find((p) => p.type === type).value;
  const minutes = (Number(get("hour")) % 24) * 60 + Number(get("minute"));
  const weekday = ["Mon", "Tue", "Wed", "Thu", "Fri"].includes(get("weekday"));
  return weekday && minutes >= 540 && minutes < 1020;
}

export default async function Home({ searchParams }) {
  const { cat } = await searchParams;

  const [servicesRes, staffRes] = await Promise.all([
    supabase
      .from("services")
      .select("id, name, duration_minutes, price, category")
      .order("id"),
    supabase
      .from("staff")
      .select("id, name, role")
      .eq("active", true)
      .order("id"),
  ]);

  const error = servicesRes.error || staffRes.error;
  if (error) {
    return <main className="p-10">Error: {error.message}</main>;
  }

  const services = servicesRes.data;
  const team = staffRes.data;

  const categories = [
    "All",
    ...new Set(services.map((s) => s.category).filter(Boolean)),
  ];
  const activeCat = categories.includes(cat) ? cat : "All";
  const visible =
    activeCat === "All"
      ? services
      : services.filter((s) => s.category === activeCat);

  const isOpen = openStatus();

  return (
    <div className="pb-24">
      {/* Sticky tab bar */}
      <header className="sticky top-0 z-10 border-b border-sand bg-cream/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3">
          <span className="font-display text-xl text-rose-dark">
            {SALON_NAME}
          </span>
          <nav className="hidden items-center gap-6 text-sm md:flex">
            {TABS.map(([label, href]) => (
              <a key={href} href={href} className="hover:text-rose">
                {label}
              </a>
            ))}
          </nav>
          <Link
            href="/book"
            className="rounded-full bg-rose px-5 py-2 text-sm text-white hover:bg-rose-dark"
          >
            Book now
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6">
        {/* Intro */}
        <section className="pt-12">
          <p className="text-sm uppercase tracking-widest text-rose-dark">
            Hair, nails and beauty
          </p>
          <h1 className="font-display mt-3 text-4xl text-ink md:text-5xl">
            {SALON_NAME}
          </h1>
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink/70">
            <span className="flex items-center gap-2">
              <span
                className={`inline-block h-2 w-2 rounded-full ${
                  isOpen ? "bg-green-600" : "bg-ink/40"
                }`}
              />
              {isOpen ? "Open until 5:00 PM" : "Closed now"}
            </span>
            <span>Tripoli, Lebanon</span>
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            {BADGES.map((b) => (
              <span
                key={b}
                className="rounded-full bg-sand px-4 py-1 text-xs text-ink/70"
              >
                {b}
              </span>
            ))}
          </div>
        </section>

        {/* About */}
        <section id="about" className="scroll-mt-20 pt-16">
          <h2 className="font-display text-3xl text-rose-dark">About us</h2>
          <p className="mt-4 max-w-2xl text-ink/80">
            A calm, welcoming space for hair, nails and skin care. Pick your
            service, choose your stylist and book a time that suits you, all in
            under a minute.
          </p>
        </section>

        {/* Services */}
        <section id="services" className="scroll-mt-20 pt-16">
          <h2 className="font-display text-3xl text-rose-dark">Services</h2>
          <div className="mt-5 flex flex-wrap gap-2">
            {categories.map((c) => (
              <Link
                key={c}
                href={c === "All" ? "/#services" : `/?cat=${c}#services`}
                className={`rounded-full border-2 px-4 py-1 text-sm ${
                  activeCat === c
                    ? "border-rose bg-blush"
                    : "border-transparent bg-sand hover:border-blush"
                }`}
              >
                {c}
              </Link>
            ))}
          </div>
          <div className="mt-6 grid gap-3 md:grid-cols-2">
            {visible.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between gap-4 rounded-2xl bg-sand p-5"
              >
                <div>
                  <p className="font-semibold">{s.name}</p>
                  <p className="text-sm text-ink/60">
                    {s.duration_minutes} min | ${s.price}
                  </p>
                </div>
                <Link
                  href={`/book?service=${s.id}`}
                  className="rounded-full border-2 border-rose px-5 py-1 text-sm text-rose-dark hover:bg-rose hover:text-white"
                >
                  Book
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* Team */}
        <section id="team" className="scroll-mt-20 pt-16">
          <h2 className="font-display text-3xl text-rose-dark">Our team</h2>
          <div className="mt-6 flex flex-wrap gap-4">
            {team.map((m) => (
              <div
                key={m.id}
                className="flex w-56 items-center gap-4 rounded-2xl bg-sand p-4"
              >
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-blush font-display text-2xl text-rose-dark">
                  {m.name[0]}
                </div>
                <div>
                  <p className="font-semibold">{m.name}</p>
                  <p className="text-sm text-ink/60">{m.role}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Hours */}
        <section id="hours" className="scroll-mt-20 pt-16">
          <h2 className="font-display text-3xl text-rose-dark">Opening hours</h2>
          <div className="mt-6 max-w-md rounded-2xl bg-sand p-6">
            {HOURS.map(([day, time]) => (
              <div
                key={day}
                className="flex justify-between py-1 text-sm"
              >
                <span>{day}</span>
                <span className="text-ink/70">{time}</span>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="mt-16 px-6 py-8 text-center text-sm text-ink/60">
        {SALON_NAME} | Tripoli, Lebanon
      </footer>

      {/* Sticky book bar */}
      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-sand bg-cream/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3">
          <span className="font-display text-lg text-rose-dark">
            {SALON_NAME}
          </span>
          <Link
            href="/book"
            className="rounded-full bg-rose px-8 py-2 text-white hover:bg-rose-dark"
          >
            Book now
          </Link>
        </div>
      </div>
    </div>
  );
}