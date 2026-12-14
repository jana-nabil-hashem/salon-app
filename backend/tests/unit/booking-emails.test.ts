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
      website: "https://salon.example",
    });
    expect(mail.text).toContain("Service: Haircut");
    expect(mail.html).toContain("Haircut");
    expect(mail.html).toContain('href="https://salon.example/en"');
    // Names typed by customers can never inject HTML.
    expect(mail.html).toContain("Rima &lt;b&gt;");
    expect(mail.html).not.toContain("Rima <b>");
  });

  it("writes Arabic emails right to left", () => {
    const mail = customerEmail(booking, { ...customer, locale: "ar" });
    expect(mail.subject).toContain("صالون جنى");
    expect(mail.html).toContain('dir="rtl"');
    expect(mail.html).not.toContain("<a href");
  });

  it("shows the owner the customer, answers and a calendar link", () => {
    const mail = ownerEmail(
      booking,
      customer,
      { dashboard: "https://admin.example" },
      [["Allergies", "None"]],
    );
    expect(mail.text).toContain("Allergies: None");
    expect(mail.html).toContain("+961 70 000 000");
    expect(mail.html).toContain("Allergies");
    expect(mail.html).toContain('href="https://admin.example/calendar"');
  });
});
