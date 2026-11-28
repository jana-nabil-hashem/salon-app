import nodemailer from "nodemailer";
import type { Env } from "../config/env";
import { logger } from "../utils/logger";
import type { EmailContent } from "./booking-emails";

export interface Mail extends EmailContent {
  readonly to: string;
}

/** Sends one email. It rejects if the email could not be sent. */
export type Mailer = (mail: Mail) => Promise<void>;

/** Returns a Gmail mailer, or null when email settings are missing. */
export function createMailer(env: Env): Mailer | null {
  const { GMAIL_USER: user, GMAIL_APP_PASSWORD: pass } = env;
  if (!user || !pass) {
    logger.warn("Email is off: GMAIL_USER or GMAIL_APP_PASSWORD is not set");
    return null;
  }
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
    connectionTimeout: 10_000,
    socketTimeout: 20_000,
  });
  return async (mail) => {
    await transporter.sendMail({ from: `Salon Jana <${user}>`, ...mail });
  };
}
