// supabase/functions/notify-spotlight/index.ts
//
// Emails for the Spotlight form, in the Artist RADR email look.
//   event "new":    tells the RADR team a Spotlight submission arrived.
//   event "status": tells the artist their submission was approved or rejected.
// Called by the database triggers notify_new_spotlight() and notify_spotlight_status(),
// with an x-webhook-secret header.
//
// verify_jwt is OFF on purpose: the caller is a database trigger, not a signed-in user.
// Everything in a submission came from a public form, so it is treated as untrusted:
// all text is HTML-escaped, links only become links when they match a strict pattern,
// the photo is shown as a link and never loaded into the email, and nothing is sent to
// an artist unless the recipient is a valid email address. The staff review note is
// internal and is never put in an email.

import { button, detailTable, esc, heading, oneLine, pill, shell, STUDIO_URL } from "./email-shell.ts";

const EMAIL_RE = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]+$/;
const SPOTIFY_RE = /^https:\/\/open\.spotify\.com\/[A-Za-z0-9\/_\-?=&.%]*$/;
const HTTPS_RE = /^https:\/\/[^\s"'<>]+$/;

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

const nl2br = (v: string) => v.replace(/\r?\n/g, "<br>");
const dash = `<span style="color:#bbbbbb;">&mdash;</span>`;

function when(v: unknown): string {
  const d = new Date(String(v ?? ""));
  if (Number.isNaN(d.getTime())) return oneLine(v, 60);
  return d.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" }) + " WAT";
}

// A value that should be a link: shown as a link only when it matches `re`, otherwise as plain text.
function linkCell(value: unknown, label: string, re: RegExp, max = 300): string {
  const v = typeof value === "string" ? value.trim() : "";
  if (!v) return dash;
  if (v.length <= max && re.test(v)) {
    return `<a href="${esc(v, max)}" style="color:#111111;font-weight:700;">${esc(label, 40)} &rarr;</a>`;
  }
  return esc(v, max);
}

type StatusCopy = {
  subject: (artist: string) => string;
  preheader: string;
  inner: (artist: string) => string; // artist arrives HTML-escaped
  text: (artist: string) => string; // artist arrives as plain text
};

const STATUS_COPY: Record<string, StatusCopy> = {
  approved: {
    subject: (artist) => `You're in the Spotlight — ${artist}`,
    preheader: "Your Spotlight submission has been approved.",
    inner: (artist) => `
      ${pill("Accepted", "green")}
      ${heading("You're in the spotlight")}
      <p style="font-size:14px;color:#666;line-height:1.7;margin:0 0 8px;">Hey ${artist},</p>
      <p style="font-size:14px;color:#666;line-height:1.7;margin:0 0 24px;">Good news — your Spotlight submission has been <strong style="color:#333;">approved</strong>. We'll follow up separately with next steps.</p>
      <p style="font-size:13px;color:#999;line-height:1.6;margin:0;">Thanks for sharing your music with RADR — we're glad to have you.</p>
    `,
    text: (artist) =>
      `Hey ${artist},\n\nGood news — your Spotlight submission has been approved. We'll follow up separately with next steps.\n\nThanks for sharing your music with RADR — we're glad to have you.\n\nArtist RADR · artistradr.com`,
  },
  rejected: {
    subject: (artist) => `Update on your Spotlight submission — ${artist}`,
    preheader: "Thanks for sending over your Spotlight submission.",
    inner: (artist) => `
      ${pill("Reviewed", "grey")}
      ${heading("Thanks for applying")}
      <p style="font-size:14px;color:#666;line-height:1.7;margin:0 0 8px;">Hey ${artist},</p>
      <p style="font-size:14px;color:#666;line-height:1.7;margin:0 0 24px;">Thanks for sending over your Spotlight submission. It's not the right fit for us right now, but we'd love to hear from you again as you release new music.</p>
      <p style="font-size:13px;color:#999;line-height:1.6;margin:0;">Keep making music. We mean that.</p>
    `,
    text: (artist) =>
      `Hey ${artist},\n\nThanks for sending over your Spotlight submission. It's not the right fit for us right now, but we'd love to hear from you again as you release new music.\n\nKeep making music. We mean that.\n\nArtist RADR · artistradr.com`,
  },
};

async function sendEmail(message: Record<string, unknown>) {
  return await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(message),
  });
}

Deno.serve(async (req: Request) => {
  const expected = Deno.env.get("WEBHOOK_SECRET");
  if (!expected) return new Response("Not configured", { status: 500 });
  if (!safeEqual(req.headers.get("x-webhook-secret") ?? "", expected)) {
    return new Response("Unauthorized", { status: 401 });
  }

  // deno-lint-ignore no-explicit-any
  let body: any;
  try {
    body = await req.json();
  } catch {
    return new Response("Bad body", { status: 400 });
  }
  const { event, status, payload, submitted_at } = body ?? {};
  if (!payload || typeof payload !== "object") return new Response("Bad body", { status: 400 });

  const email =
    typeof payload.email === "string" && payload.email.trim().length <= 254 && EMAIL_RE.test(payload.email.trim())
      ? payload.email.trim()
      : null;
  const artist = oneLine(payload.artist_name, 120);

  // ---- Artist: approved / rejected ---------------------------------------
  if (event === "status") {
    const copy = typeof status === "string" ? STATUS_COPY[status] : undefined;
    if (!copy) return new Response("Unhandled status", { status: 400 });
    if (!email) return new Response("No valid recipient", { status: 400 });

    const res = await sendEmail({
      from: "Artist RADR <hello@artistradr.com>",
      to: [email],
      subject: copy.subject(artist),
      html: shell(copy.inner(esc(artist, 120)), { preheader: copy.preheader }),
      text: copy.text(artist),
    });
    if (!res.ok) return new Response(await res.text(), { status: 500 });
    return new Response("ok", { status: 200 });
  }

  // ---- Team: new submission ----------------------------------------------
  if (event === "new") {
    const bio = String(payload.bio ?? "").slice(0, 1500);
    const otherLinks = String(payload.other_links ?? "").slice(0, 1000);
    const notes = String(payload.notes ?? "").slice(0, 1000);
    const track = typeof payload.featured_track_url === "string" ? payload.featured_track_url.trim() : "";
    const emailCell = email
      ? `<a href="mailto:${esc(email, 254)}" style="color:#111111;">${esc(email, 254)}</a>`
      : payload.email
        ? esc(payload.email, 254)
        : dash;

    const inner = `
      ${pill("New spotlight request", "dark")}
      ${heading("Spotlight submission")}
      <p style="font-size:14px;color:#666666;line-height:1.7;margin:0 0 24px;"><strong style="color:#333333;">${esc(artist, 120)}</strong> has applied for a Spotlight and is waiting for review.</p>
      ${detailTable([
        ["Artist", esc(artist, 120) || dash],
        ["Bio", bio ? nl2br(esc(bio, 1500)) : dash],
        ["Featured track", linkCell(track, "Open in Spotify", SPOTIFY_RE)],
        ["Instagram", linkCell(payload.instagram_url, "Open Instagram", HTTPS_RE)],
        ["Photo", linkCell(payload.photo_url, "View photo", HTTPS_RE, 500)],
        ["Other links", otherLinks ? nl2br(esc(otherLinks, 1000)) : dash],
        ["Submitter email", emailCell],
        ["Notes", notes ? nl2br(esc(notes, 1000)) : dash],
      ])}
      <div style="margin:28px 0 20px;">${button(STUDIO_URL, "Review in Studio")}</div>
      <p style="font-size:12px;color:#999999;line-height:1.6;margin:0;">${email ? "Reply to this email to reach the artist. " : ""}Submitted ${esc(when(submitted_at), 60)}</p>
    `;

    const text = [
      "New Spotlight submission",
      "",
      `Artist: ${artist}`,
      `Bio: ${bio || "-"}`,
      `Featured track: ${oneLine(payload.featured_track_url, 300) || "-"}`,
      `Instagram: ${oneLine(payload.instagram_url, 300) || "-"}`,
      `Photo: ${oneLine(payload.photo_url, 500) || "-"}`,
      `Other links: ${otherLinks || "-"}`,
      `Submitter email: ${oneLine(payload.email, 254) || "-"}`,
      `Notes: ${notes || "-"}`,
      "",
      `Submitted ${when(submitted_at)}`,
      `Review in Studio: ${STUDIO_URL}`,
    ].join("\n");

    const res = await sendEmail({
      from: "RADR Submissions <submissions@artistradr.com>",
      to: ["support@artistradr.com"],
      ...(email ? { reply_to: email } : {}),
      subject: `New Spotlight submission: ${oneLine(payload.artist_name, 80)}`,
      html: shell(inner, { width: 520, preheader: `${artist} applied for a Spotlight.` }),
      text,
    });
    if (!res.ok) return new Response(await res.text(), { status: 500 });
    return new Response("ok", { status: 200 });
  }

  return new Response("Unhandled event", { status: 400 });
});
