import { vi } from "vitest";

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

/** A start time two days from now, so it is always in the future. */
export const SLOT = new Date(Date.now() + 2 * 86_400_000).toISOString();

export interface FakeOptions {
  readonly slots?: readonly string[];
  readonly createError?: string;
}

/** Replaces fetch with a small fake of the Supabase REST API and records writes. */
export function stubDatabase(options: FakeOptions = {}) {
  const created: unknown[] = [];
  vi.stubGlobal("fetch", async (url: URL, init?: RequestInit) => {
    const path = url.pathname.replace("/rest/v1/", "");
    if (path === "services") {
      return reply([
        { id: 1, name: "Cut", duration_minutes: 30, price: 15, category: null },
      ]);
    }
    if (path === "staff") return reply([{ id: 2, name: "Sam", role: null }]);
    if (path === "staff_services") {
      return reply([{ staff: { id: 2, name: "Sam", role: null } }]);
    }
    if (path === "rpc/get_available_slots") {
      return reply((options.slots ?? [SLOT]).map((s) => ({ slot_start: s })));
    }
    if (path === "rpc/create_booking") {
      if (options.createError) {
        return reply({ message: options.createError }, 400);
      }
      created.push(JSON.parse(String(init?.body)));
      return reply(null);
    }
    return reply({ message: "unknown" }, 404);
  });
  return { created };
}
