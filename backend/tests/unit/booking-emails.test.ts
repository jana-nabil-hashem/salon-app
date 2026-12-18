import { describe, expect, it } from "vitest";
import { customerEmail, ownerEmail } from "../../src/emails/booking-emails";

const booking = {
  serviceName: "Haircut",
  staffName: "Lea",
  start: "2026-12-20T10:00:00.000Z",
  durationMinutes: 45,
  price: 25,
};
const customer = {
  name: "Rima <b>",
  phone: "+961 70 000 000",
  email: "rima@example.com",
  locale: "en" as const,
};

describe("booking emails", () => {
  it("gives the customer a designed email with the details and a link", () => {
    const mail = customerEmail(booking, customer, {
      manage: "https://salon.example/en/booking/abc",
    });
    expect(mail.text).toContain("Service: Haircut");
    expect(mail.html).toContain("Haircut");
    expect(mail.html).toContain("up to 3 hours before");
    // Names typed by customers can never inject HTML.
    expect(mail.html).toContain("Rima &lt;b&gt;");
    expect(mail.html).not.toContain("Rima <b>");
  });

  it("links the customer to her manage page, or to booking again", () => {
    const manage = "https://salon.example/en/booking/abc";
    const confirmed = customerEmail(booking, customer, { manage });
    expect(confirmed.html).toContain(`href="${manage}"`);
    expect(confirmed.html).toContain("Manage my booking");
    const review = customerEmail(booking, customer, { manage }, "review");
    expect(review.html).toContain("Leave a review");
    const cancelled = customerEmail(
      booking,
      customer,
      { website: "https://salon.example", manage },
      "cancelled",
    );
    expect(cancelled.html).toContain('href="https://salon.example/en/book"');
  });

  it("writes Arabic emails right to left", () => {
    const mail = customerEmail(booking, { ...customer, locale: "ar" });
    expect(mail.subject).toContain("صالون جنى");
    expect(mail.html).toContain('dir="rtl"');
    expect(mail.html).not.toContain("<a href");
  });

  it("shows the owner the customer, answers and a calendar link", () => {
    const mail = ownerEmail(booking, customer, {
      links: { dashboard: "https://admin.example" },
      answers: [["Allergies", "None"]],
    });
    expect(mail.text).toContain("Allergies: None");
    expect(mail.html).toContain("+961 70 000 000");
    expect(mail.html).toContain("Allergies");
    expect(mail.html).toContain('href="https://admin.example/calendar"');
  });

  it("uses the salon's own name and colors", () => {
    const brand = {
      name: { en: "Glow Studio", ar: "غلو ستوديو" },
      theme: "emerald",
    };
    const mail = customerEmail(booking, customer, {}, "confirmed", brand);
    expect(mail.subject).toContain("Glow Studio");
    expect(mail.html).toContain("#2f6b4f");
    expect(mail.html).not.toContain("Salon Jana");
    expect(mail.html).toContain(">G</td>");
    const owner = ownerEmail(booking, customer, { brand });
    expect(owner.html).toContain("Sent by your Glow Studio website.");
  });

  it("tells a customer she missed her visit, in Arabic too", () => {
    const bookAgain = "https://salon.example/ar/book?service=abc";
    const mail = customerEmail(
      booking,
      { ...customer, locale: "ar" },
      { bookAgain },
      "missed",
    );
    expect(mail.subject).toContain("فاتك موعدك");
    expect(mail.html).toContain(`href="${bookAgain}"`);
  });

  it("reminds the customer, with the cancel rules", () => {
    const mail = customerEmail(booking, customer, {}, "reminder");
    expect(mail.subject).toContain("Reminder");
    expect(mail.html).toContain("up to 3 hours before");
  });
});
