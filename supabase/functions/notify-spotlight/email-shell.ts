// supabase/functions/notify-spotlight/email-shell.ts
//
// The Artist RADR email look, shared by every email the site sends: black logo header,
// warm off-white page, white card, small grey footer. Identical copies live in
// notify-playlist-submission/ and notify-submission-status/ so each function deploys on its own.
//
// Everything here is table + inline-style HTML so it holds up in Gmail, Apple Mail and Outlook.
// Any text that came from a public form must go through esc() before it reaches a template.

export const LOGO_URL = "https://rjivkemajotafjvtalol.supabase.co/storage/v1/object/public/post-covers/radr-logo.png";
export const SITE_URL = "https://artistradr.com";
export const STUDIO_URL = "https://studio.artistradr.com";

export const esc = (v: unknown, max = 200) =>
  String(v ?? "")
    .slice(0, max)
    .replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export const oneLine = (v: unknown, max = 120) => String(v ?? "").replace(/[\r\n]+/g, " ").slice(0, max);

const FONT = "Helvetica,Arial,sans-serif";

export type Tone = "dark" | "green" | "grey";
const TONES: Record<Tone, { bg: string; fg: string }> = {
  dark: { bg: "#0E0E0E", fg: "#ffffff" },
  green: { bg: "#e6f6ec", fg: "#16a34a" },
  grey: { bg: "#efeeea", fg: "#888888" },
};

/** Small rounded label above a heading, e.g. "New submission" or "Accepted". */
export function pill(text: string, tone: Tone = "grey") {
  const t = TONES[tone];
  return `<div style="margin:0 0 18px;"><span style="display:inline-block;background:${t.bg};color:${t.fg};font-size:10px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;padding:5px 14px;border-radius:100px;">${esc(text, 40)}</span></div>`;
}

/** Page heading in the brand's heavy uppercase style. */
export function heading(text: string) {
  return `<h1 style="font-size:20px;font-weight:800;text-transform:uppercase;letter-spacing:0.5px;color:#111;margin:0 0 12px;">${esc(text, 120)}</h1>`;
}

/** Black pill button. `href` must be a constant or a validated URL, never raw form input. */
export function button(href: string, label: string) {
  return `<a href="${esc(href, 400)}" style="display:inline-block;background:#0E0E0E;color:#ffffff;font-family:${FONT};font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;text-decoration:none;padding:13px 28px;border-radius:100px;">${esc(label, 40)}</a>`;
}

/** Stacked label/value rows. Values are HTML and must already be escaped. */
export function detailTable(rows: Array<[string, string]>) {
  const body = rows
    .map(
      ([label, value], i) => `
      <tr>
        <td style="padding:12px 0;border-top:${i === 0 ? "0" : "1px solid #eeeeee"};">
          <div style="font-size:10px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#999999;margin:0 0 4px;">${esc(label, 40)}</div>
          <div style="font-size:14px;color:#111111;line-height:1.5;word-break:break-word;">${value}</div>
        </td>
      </tr>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">${body}</table>`;
}

/** The full branded email: logo header, card body, footer. `inner` is the card's HTML. */
export function shell(inner: string, opts: { preheader?: string; width?: number } = {}) {
  const width = opts.width ?? 480;
  const preheader = opts.preheader
    ? `<div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">${esc(opts.preheader, 150)}</div>`
    : "";
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="color-scheme" content="light">
  <meta name="supported-color-schemes" content="light">
  <title>Artist RADR</title>
</head>
<body style="margin:0;padding:0;background:#f7f6f3;">
  ${preheader}
  <div style="background:#f7f6f3;padding:32px 16px;font-family:${FONT};">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:${width}px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #eeeeee;">
      <tr>
        <td style="background:#0E0E0E;padding:24px 32px;text-align:center;">
          <img src="${LOGO_URL}" alt="Artist RADR" width="64" style="display:block;margin:0 auto;border:0;" />
        </td>
      </tr>
      <tr>
        <td style="padding:36px 32px;">
          ${inner}
        </td>
      </tr>
      <tr>
        <td style="background:#f7f6f3;padding:20px 32px;text-align:center;border-top:1px solid #eeeeee;">
          <p style="font-size:11px;color:#aaaaaa;margin:0;">Artist RADR &middot; <a href="${SITE_URL}" style="color:#aaaaaa;text-decoration:none;">artistradr.com</a></p>
        </td>
      </tr>
    </table>
  </div>
</body>
</html>`;
}
