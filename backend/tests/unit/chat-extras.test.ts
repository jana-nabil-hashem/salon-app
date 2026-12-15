import { describe, expect, it, vi } from "vitest";
import {
  asksAvailability,
  asksOffers,
  availabilityAnswer,
  cardsFor,
  offersAnswer,
  whatsappLink,
} from "../../src/chat/chat-extras";
import type { SalonData } from "../../src/chat/salon-data";

const data: SalonData = {
  name: "Salon Jana",
  address: "Tripoli",
  contact: [{ label: "WhatsApp", value: "+961 70 123 456" }],
  hours: [],
  openingHours: [],
  holidays: [],
  services: [
    {
      id: "s1",
      names: ["Manicure"],
      name: "Manicure",
      category: "Nails",
      categoryNames: ["Nails"],
      price: 15,
      minutes: 40,
    },
    {
      id: "s2",
      names: ["Blow dry"],
      name: "Blow dry",
      category: "Hair",
      categoryNames: ["Hair"],
      price: 10,
      originalPrice: 12,
      minutes: 30,
    },
  ],
  team: [],
  faqs: [],
};

// Friday 11 December 2026, 12:00 in Beirut.
const friNoon = new Date("2026-12-11T10:00:00Z");

describe("chat extras", () => {
  it("recognizes questions about free times and offers", () => {
    expect(asksAvailability("fi maw3ad bokra la blow dry?")).toBe(true);
    expect(asksAvailability("في موعد فاضي اليوم؟")).toBe(true);
    expect(asksAvailability("addesh el manicure?")).toBe(false);
    expect(asksOffers("fi 3orod?")).toBe(true);
    expect(asksOffers("any discounts")).toBe(true);
  });

  it("gives the free times of the asked day for the named service", async () => {
    const load = vi.fn(async () => ["2026-12-12T08:00:00.000Z"]);

    const answer = await availabilityAnswer(
      "free time tomorrow for blow dry?",
      "en",
      data,
      load,
      friNoon,
    );

    expect(load).toHaveBeenCalledWith("s2", "2026-12-12");
    expect(answer.reply).toContain("Blow dry tomorrow");
    expect(answer.slots).toEqual({
      serviceId: "s2",
      serviceName: "Blow dry",
      date: "2026-12-12",
      starts: ["2026-12-12T08:00:00.000Z"],
    });
  });

  it("looks at the next days when the asked day is full", async () => {
    const load = vi.fn(async (_id: string, date: string) =>
      date === "2026-12-14" ? ["2026-12-14T07:00:00.000Z"] : [],
    );

    const answer = await availabilityAnswer(
      "fi maw3ad lyom la manicure",
      "en",
      data,
      load,
      friNoon,
    );

    expect(answer.reply).toMatch(/^Sorry, nothing is free today\./);
    expect(answer.slots?.date).toBe("2026-12-14");
  });

  it("asks which service, and offers WhatsApp when a week is full", async () => {
    const none = vi.fn(async () => []);

    const which = await availabilityAnswer("any free slot?", "en", data, none);
    expect(which.reply).toContain("Which service");
    expect(none).not.toHaveBeenCalled();

    const full = await availabilityAnswer(
      "free slot for manicure",
      "en",
      data,
      none,
      friNoon,
    );
    expect(none).toHaveBeenCalledTimes(7);
    expect(full.whatsapp).toBe("https://wa.me/96170123456");
  });

  it("shows offers and service cards", () => {
    expect(offersAnswer("en", data).cards).toEqual([
      {
        id: "s2",
        name: "Blow dry",
        price: 10,
        originalPrice: 12,
        minutes: 30,
      },
    ]);
    expect(cardsFor("shu 3andkon nails", data)?.map((c) => c.id)).toEqual([
      "s1",
    ]);
    expect(cardsFor("hello", data)).toBeUndefined();
    expect(whatsappLink({ ...data, contact: [] })).toBeUndefined();
  });
});
