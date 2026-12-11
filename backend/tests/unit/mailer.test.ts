import { afterEach, describe, expect, it, vi } from "vitest";
import { createMailer } from "../../src/emails/mailer";
import { testEnv } from "../factories/env";

const mail = { to: "client@example.com", subject: "Booked", text: "See you" };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("createMailer", () => {
  it("is off without any email settings", () => {
    expect(createMailer(testEnv())).toBeNull();
  });

  it("is off when Brevo has no sender", () => {
    expect(createMailer(testEnv({ BREVO_API_KEY: "key" }))).toBeNull();
  });

  it("sends through Brevo when BREVO_API_KEY is set", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response("{}", { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);
    const send = createMailer(
      testEnv({ BREVO_API_KEY: "key", MAIL_FROM: "salon@example.com" }),
    );

    await send?.(mail);

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("https://api.brevo.com/v3/smtp/email");
    expect(init.headers["api-key"]).toBe("key");
    expect(JSON.parse(init.body)).toEqual({
      sender: { name: "Salon Jana", email: "salon@example.com" },
      to: [{ email: "client@example.com" }],
      subject: "Booked",
      textContent: "See you",
    });
  });

  it("rejects when Brevo refuses the email", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(new Response("sender not valid", { status: 400 })),
    );
    const send = createMailer(
      testEnv({ BREVO_API_KEY: "key", MAIL_FROM: "salon@example.com" }),
    );

    await expect(send?.(mail)).rejects.toThrow("400 sender not valid");
  });
});
