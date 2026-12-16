import nodemailer from "nodemailer";
import type { Env } from "../config/env";
import { logger } from "../utils/logger";
import type { EmailContent } from "./booking-emails";

export interface Mail extends EmailContent {
  readonly to: string;
  /** Shown as the sender; the default when missing. */
  readonly fromName?: string;
}

/** Sends one email. It rejects if the email could not be sent. */
export type Mailer = (mail: Mail) => Promise<void>;

const SENDER_NAME = "Salon Jana";

/** The sender name, without characters that would break the From header. */
const senderName = (mail: Mail): string =>
  mail.fromName?.replace(/["<>\r\n]/g, "").trim() || SENDER_NAME;
const BREVO_URL = "https://api.brevo.com/v3/smtp/email";

/**
 * Returns a Brevo mailer when BREVO_API_KEY is set, otherwise a Gmail mailer,
 * or null when email settings are missing.
 */
export function createMailer(env: Env): Mailer | null {
  if (env.BREVO_API_KEY) {
    const from = env.MAIL_FROM ?? env.GMAIL_USER;
    if (!from) {
      logger.warn("Email is off: BREVO_API_KEY is set but MAIL_FROM is not");
      return null;
    }
    return brevoMailer(env.BREVO_API_KEY, from);
  }
  const { GMAIL_USER: user, GMAIL_APP_PASSWORD: pass } = env;
  if (!user || !pass) {
    logger.warn(
      "Email is off: set BREVO_API_KEY, or GMAIL_USER and GMAIL_APP_PASSWORD",
    );
    return null;
  }
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
    connectionTimeout: 10_000,
    socketTimeout: 20_000,
  });
  return async (mail) => {
    const { fromName: _, ...content } = mail;
    await transporter.sendMail({
      from: `"${senderName(mail)}" <${user}>`,
      ...content,
    });
  };
}

/** Sends through Brevo's HTTPS API (port 443, open on every host). */
function brevoMailer(apiKey: string, from: string): Mailer {
  return async (mail) => {
    const res = await fetch(BREVO_URL, {
      method: "POST",
      headers: { "api-key": apiKey, "content-type": "application/json" },
      body: JSON.stringify({
        sender: { name: senderName(mail), email: from },
        to: [{ email: mail.to }],
        subject: mail.subject,
        textContent: mail.text,
        ...(mail.html && { htmlContent: mail.html }),
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) {
      // Brevo's error body names the problem (e.g. unverified sender), never the key.
      throw new Error(
        `Brevo refused the email: ${res.status} ${await res.text()}`,
      );
    }
  };
}
