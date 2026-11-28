import { describe, expect, it } from "vitest";
import { customerSchema } from "../../src/shared";

const valid = {
  name: " Test User ",
  phone: "+961 70 000 000",
  email: "test@example.com",
};

describe("customerSchema", () => {
  it("should trim input and default the language to English", () => {
    expect(customerSchema.parse(valid)).toMatchObject({
      name: "Test User",
      locale: "en",
    });
  });

  it("should accept Arabic digits in a phone number", () => {
    const result = customerSchema.parse({ ...valid, phone: "٧٠٠٠٠٠٠٠" });
    expect(result.phone).toBe("70000000");
  });

  it.each([
    ["name", "a"],
    ["phone", "------"],
    ["phone", "call me"],
    ["email", "a@example.com,b@example.com"],
    ["email", "not-an-email"],
    ["locale", "fr"],
  ])("should reject an invalid %s: %s", (field, value) => {
    expect(customerSchema.safeParse({ ...valid, [field]: value }).success).toBe(
      false,
    );
  });
});
