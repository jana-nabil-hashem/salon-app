import { describe, expect, it } from "vitest";
import { faqReply } from "../../src/chat/faq-bot";
import type { SalonData } from "../../src/chat/salon-data";

const data: SalonData = {
  name: "Salon Jana",
  address: "Tripoli",
  contact: [{ label: "Phone", value: "+961 1 000 000" }],
  hours: [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ].map((day, index) => ({ day, hours: index === 0 ? null : "09:00 - 19:00" })),
  openingHours: [1, 2, 3, 4, 5, 6].map((day) => ({
    day,
    opens: "09:00",
    closes: "19:00",
  })),
  holidays: ["2026-12-25"],
  services: [
    {
      id: "s1",
      names: ["Manicure", "مانيكير"],
      name: "Manicure",
      category: "Nails",
      categoryNames: ["Nails", "أظافر"],
      price: 15,
      minutes: 40,
    },
    {
      id: "s2",
      names: ["Haircut"],
      name: "Haircut",
      category: "Hair",
      categoryNames: ["Hair", "شعر"],
      price: 20,
      minutes: 45,
    },
  ],
  team: [{ name: "Lina", role: "Nail artist" }],
  faqs: [],
};

// Friday 11 December 2026, 12:00 in Beirut (UTC+2).
const friNoon = new Date("2026-12-11T10:00:00Z");

describe("faqReply", () => {
  it("lists only the services of a category", () => {
    const reply = faqReply("shu 3andkon la dawafer?", "en", data);
    expect(reply).toContain("Manicure");
    expect(reply).not.toContain("Haircut");
  });

  it("answers whether the salon is open now", () => {
    expect(faqReply("are you open now?", "en", data, friNoon)).toBe(
      "Today (Friday) we're open 09:00 - 19:00. We're open right now 💕",
    );
  });

  it("says when the salon already closed today", () => {
    const evening = new Date("2026-12-11T18:30:00Z");
    expect(faqReply("fet7in lyom?", "en", data, evening)).toContain(
      "already closed",
    );
  });

  it("answers about tomorrow, including closed days", () => {
    const saturday = new Date("2026-12-12T10:00:00Z");
    expect(faqReply("bukra fet7in?", "en", data, saturday)).toBe(
      "Tomorrow (Sunday) we're closed.",
    );
  });

  it("treats a holiday as closed", () => {
    const christmasEve = new Date("2026-12-24T10:00:00Z");
    expect(faqReply("open tomorrow?", "en", data, christmasEve)).toContain(
      "closed",
    );
  });

  it("answers several questions in one message", () => {
    const reply = faqReply("prices and location please", "en", data);
    expect(reply).toContain("Our services:");
    expect(reply).toContain("Tripoli");
  });

  it("links straight to booking a named service", () => {
    expect(faqReply("bade 7jez manicure", "en", data)).toContain(
      "/book?service=s1",
    );
  });

  it("forgives one missing letter in longer words", () => {
    expect(faqReply("what is your adress", "en", data)).toContain("Tripoli");
  });

  it("does not mistake short words for each other", () => {
    expect(faqReply("how are yours", "en", data)).not.toContain(
      "Opening hours",
    );
  });

  it("drops the greeting when a real question follows", () => {
    const reply = faqReply("hi! who is on the team?", "en", data);
    expect(reply).toContain("Lina");
    expect(reply).not.toContain("Welcome");
  });

  it("says goodbye", () => {
    expect(faqReply("yalla bye", "ar", data)).toContain("منشوفك");
  });
});
