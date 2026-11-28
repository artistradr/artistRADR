// supabase/functions/notify-playlist-submission/index.ts
//
// Emails the RADR team when a new playlist submission arrives, in the Artist RADR email look.
// Called by the database trigger notify_new_submission() with an x-webhook-secret header.
//
// verify_jwt is OFF on purpose: the caller is a database trigger, not a signed-in user.
// Everything in the submission came from a public form, so it is treated as untrusted:
// all text is HTML-escaped, the reply-to must be a real email address, and the Spotify
// link is only shown as a link when it points at open.spotify.com.

import { button, detailTable, esc, heading, oneLine, pill, shell, STUDIO_URL } from "./email-shell.ts";

const EMAIL_RE = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]+$/;
const SPOTIFY_RE = /^https:\/\/open\.spotify\.com\/[A-Za-z0-9\/_\-?=&.%]*$/;

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

const nl2br = (v: string) => v.replace(/\r?\n/g, "<br>");

function when(v: unknown): string {
  const d = new Date(String(v ?? ""));
  if (Number.isNaN(d.getTime())) return oneLine(v, 60);
  return d.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" }) + " WAT";
}

const badge = (label: string, ok: boolean) =>
  `<span style="display:inline-block;margin:0 6px 6px 0;background:${ok ? "#e6f6ec" : "#efeeea"};color:${ok ? "#16a34a" : "#999999"};font-size:11px;font-weight:700;padding:5px 12px;border-radius:100px;">${ok ? "&#10003;" : "&#10007;"} ${label}</span>`;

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
  const { payload, spotify_verified, instagram_verified, youtube_verified, submitted_at } = body ?? {};
  if (!payload || typeof payload !== "object") return new Response("Bad body", { status: 400 });

  const email =
    typeof payload.email === "string" && payload.email.length <= 254 && EMAIL_RE.test(payload.email.trim())
      ? payload.email.trim()
      : null;
  const link =
    typeof payload.spotifyLink === "string" && payload.spotifyLink.length <= 300 && SPOTIFY_RE.test(payload.spotifyLink)
      ? payload.spotifyLink
      : null;

  const artist = oneLine(payload.artistName, 120);
  const track = oneLine(payload.trackName, 120);
  const genre = oneLine(payload.genre, 80);
  const notes = String(payload.notes ?? "").slice(0, 1000);
  const dash = `<span style="color:#bbbbbb;">&mdash;</span>`;

  const spotifyCell = link
    ? `<a href="${esc(link, 300)}" style="color:#111111;font-weight:700;">Open in Spotify &rarr;</a>`
    : payload.spotifyLink
      ? esc(payload.spotifyLink, 300)
      : dash;
  const emailCell = email
    ? `<a href="mailto:${esc(email, 254)}" style="color:#111111;">${esc(email, 254)}</a>`
    : payload.email
      ? esc(payload.email, 254)
      : dash;

  const inner = `
    ${pill("New submission", "dark")}
    ${heading("Playlist submission")}
    <p style="font-size:14px;color:#666666;line-height:1.7;margin:0 0 24px;"><strong style="color:#333333;">${esc(track, 120)}</strong> by <strong style="color:#333333;">${esc(artist, 120)}</strong> is waiting for review.</p>
    ${detailTable([
      ["Artist", esc(artist, 120) || dash],
      ["Track", esc(track, 120) || dash],
      ["Genre", genre ? esc(genre, 80) : dash],
      ["Spotify", spotifyCell],
      ["Submitter email", emailCell],
      ["Notes", notes ? nl2br(esc(notes, 1000)) : dash],
    ])}
    <div style="margin:20px 0 0;padding-top:20px;border-top:1px solid #eeeeee;">
      <div style="font-size:10px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#999999;margin:0 0 10px;">Verified</div>
      ${badge("Spotify", !!spotify_verified)}${badge("Instagram", !!instagram_verified)}${badge("YouTube", !!youtube_verified)}
    </div>
    <div style="margin:28px 0 20px;">${button(STUDIO_URL, "Review in Studio")}</div>
    <p style="font-size:12px;color:#999999;line-height:1.6;margin:0;">${email ? "Reply to this email to reach the artist. " : ""}Submitted ${esc(when(submitted_at), 60)}</p>
  `;

  const text = [
    "New playlist submission",
    "",
    `Artist: ${artist}`,
    `Track: ${track}`,
    `Genre: ${genre || "-"}`,
    `Spotify: ${link ?? oneLine(payload.spotifyLink, 300) ?? "-"}`,
    `Submitter email: ${oneLine(payload.email, 254) || "-"}`,
    `Notes: ${notes || "-"}`,
    "",
    `Verified: Spotify ${spotify_verified ? "yes" : "no"}, Instagram ${instagram_verified ? "yes" : "no"}, YouTube ${youtube_verified ? "yes" : "no"}`,
    `Submitted ${when(submitted_at)}`,
    "",
    `Review in Studio: ${STUDIO_URL}`,
  ].join("\n");

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: "RADR Submissions <submissions@artistradr.com>",
      to: ["support@artistradr.com"],
      ...(email ? { reply_to: email } : {}),
      subject: `New submission: ${oneLine(payload.artistName, 80)} — ${oneLine(payload.trackName, 80)}`,
      html: shell(inner, { width: 520, preheader: `${track} by ${artist}${genre ? ` · ${genre}` : ""}` }),
      text,
    }),
  });

  if (!res.ok) return new Response(await res.text(), { status: 500 });
  return new Response("ok", { status: 200 });
});
