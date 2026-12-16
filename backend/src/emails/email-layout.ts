import type { Locale } from "../shared/constants";
import { themeFor } from "../shared/themes";

// Email apps ignore <style> tags and CSS variables, so every style is
// written inline, in the salon's theme colors, and the layout uses tables.
const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "'Segoe UI', Helvetica, Arial, sans-serif";

const ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** Makes text typed by a customer safe to put inside HTML. */
export const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (char) => ENTITIES[char] ?? char);

export interface EmailLayout {
  readonly locale: Locale;
  readonly salon: string;
  /** The salon's color preset; the default when missing. */
  readonly theme?: string;
  /** Short text that inboxes show next to the subject. */
  readonly preview: string;
  readonly heading: string;
  readonly intro: string;
  readonly rows: readonly (readonly [string, string])[];
  readonly button?: { readonly label: string; readonly url: string };
  readonly footer: string;
}

/** A branded email: a header with the salon's initial, a details card and an optional button. */
export function renderEmail(email: EmailLayout): string {
  const rtl = email.locale === "ar";
  const dir = rtl ? "rtl" : "ltr";
  const start = rtl ? "right" : "left";
  const end = rtl ? "left" : "right";
  const {
    cream: CREAM,
    sand: SAND,
    blush: BLUSH,
    rose: ROSE,
    "rose-dark": ROSE_DARK,
    ink: INK,
    "ink-soft": INK_SOFT,
  } = themeFor(email.theme).colors;
  const initial = escapeHtml([...email.salon.trim()][0]?.toUpperCase() ?? "");

  const rows = email.rows
    .map(
      ([label, value], index) => `
          <tr>
            <td style="padding:12px 0;${index ? `border-top:1px solid ${SAND};` : ""}color:${INK_SOFT};font-size:14px;text-align:${start};">${escapeHtml(label)}</td>
            <td style="padding:12px 0;${index ? `border-top:1px solid ${SAND};` : ""}color:${INK};font-size:15px;font-weight:bold;text-align:${end};">${escapeHtml(value)}</td>
          </tr>`,
    )
    .join("");

  const button = email.button
    ? `
        <tr>
          <td align="center" style="padding:8px 32px 32px;">
            <a href="${escapeHtml(email.button.url)}" style="display:inline-block;background:${ROSE_DARK};color:#ffffff;text-decoration:none;font-family:${SANS};font-size:15px;font-weight:bold;padding:14px 32px;border-radius:999px;">${escapeHtml(email.button.label)}</a>
          </td>
        </tr>`
    : "";

  return `<!DOCTYPE html>
<html lang="${email.locale}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapeHtml(email.heading)}</title>
</head>
<body style="margin:0;padding:0;background:${CREAM};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(email.preview)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${CREAM};">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" dir="${dir}" style="max-width:560px;background:#ffffff;border-radius:24px;overflow:hidden;font-family:${SANS};color:${INK};">
          <tr>
            <td align="center" style="background:${BLUSH};padding:32px 24px 28px;">
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" width="56" height="56" style="width:56px;height:56px;background:${ROSE};border-radius:14px;color:#ffffff;font-family:${SERIF};font-size:34px;font-weight:bold;line-height:56px;">${initial}</td>
                </tr>
              </table>
              <p style="margin:12px 0 0;font-family:${SERIF};font-size:20px;font-weight:bold;color:${ROSE_DARK};letter-spacing:1px;">${escapeHtml(email.salon)}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 32px 8px;text-align:${start};">
              <h1 style="margin:0 0 12px;font-family:${SERIF};font-size:26px;line-height:1.3;color:${INK};">${escapeHtml(email.heading)}</h1>
              <p style="margin:0;font-size:16px;line-height:1.6;color:${INK_SOFT};">${escapeHtml(email.intro)}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 32px 24px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${CREAM};border:1px solid ${SAND};border-radius:16px;">
                <tr>
                  <td style="padding:8px 20px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>${button}
          <tr>
            <td style="padding:20px 32px 28px;border-top:1px solid ${SAND};text-align:center;font-size:13px;line-height:1.6;color:${INK_SOFT};">${escapeHtml(email.footer)}</td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
