// supabase/functions/notify-submission-status/index.ts
//
// Emails an artist when staff approve or reject their playlist submission.
// Called by the database trigger notify_submission_status() with an x-webhook-secret header.
//
// verify_jwt is OFF on purpose: the caller is a database trigger, not a signed-in user.
// The artist name, track name and email were typed into a public form, so they are untrusted:
// all text is HTML-escaped, and nothing is sent unless the recipient is a valid email address.

import { esc, oneLine, shell } from "./email-shell.ts";

const EMAIL_RE = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]+$/;

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

type Copy = {
  subject: (artist: string) => string;
  preheader: (artist: string, track: string) => string;
  body: (artist: string, track: string) => string; // artist and track arrive HTML-escaped
  text: (artist: string, track: string) => string; // artist and track arrive as plain text
};

const COPY: Record<string, Copy> = {
  approved: {
    subject: (artist) => `You're in — ${artist} has been added to a RADR playlist`,
    preheader: (_artist, track) => `${track} has been selected for one of our curated playlists.`,
    body: (artist, track) => shell(`
      <div style="display:inline-block;background:#e6f6ec;color:#16a34a;font-size:10px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;padding:5px 14px;border-radius:100px;margin-bottom:18px;">Accepted</div>
      <h1 style="font-size:20px;font-weight:800;text-transform:uppercase;letter-spacing:0.5px;color:#111;margin:0 0 12px;">You're on the playlist</h1>
      <p style="font-size:14px;color:#666;line-height:1.7;margin:0 0 8px;">Hey ${artist},</p>
      <p style="font-size:14px;color:#666;line-height:1.7;margin:0 0 24px;">Good news — <strong style="color:#333;">${track}</strong> has been selected for one of our curated playlists. We'll follow up separately with placement details.</p>
      <p style="font-size:13px;color:#999;line-height:1.6;margin:0;">Thanks for submitting to RADR — we're glad to have you.</p>
    `, { preheader: `${track} has been selected for one of our curated playlists.` }),
    text: (artist, track) =>
      `Hey ${artist},\n\nGood news — ${track} has been selected for one of our curated playlists. We'll follow up separately with placement details.\n\nThanks for submitting to RADR — we're glad to have you.\n\nArtist RADR · artistradr.com`,
  },
  rejected: {
    subject: (artist) => `Update on your RADR submission — ${artist}`,
    preheader: (_artist, track) => `Thanks for sending over ${track}.`,
    body: (artist, track) => shell(`
      <div style="display:inline-block;background:#efeeea;color:#888;font-size:10px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;padding:5px 14px;border-radius:100px;margin-bottom:18px;">Reviewed</div>
      <h1 style="font-size:20px;font-weight:800;text-transform:uppercase;letter-spacing:0.5px;color:#111;margin:0 0 12px;">Thanks for submitting</h1>
      <p style="font-size:14px;color:#666;line-height:1.7;margin:0 0 8px;">Hey ${artist},</p>
      <p style="font-size:14px;color:#666;line-height:1.7;margin:0 0 24px;">Thanks for sending over <strong style="color:#333;">${track}</strong>. It's not the right fit for our current playlists, but we'd love to hear future releases — our lineup rotates regularly.</p>
      <p style="font-size:13px;color:#999;line-height:1.6;margin:0;">Keep making music. We mean that.</p>
    `, { preheader: `Thanks for sending over ${track}.` }),
    text: (artist, track) =>
      `Hey ${artist},\n\nThanks for sending over ${track}. It's not the right fit for our current playlists, but we'd love to hear future releases — our lineup rotates regularly.\n\nKeep making music. We mean that.\n\nArtist RADR · artistradr.com`,
  },
};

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
  const { status, payload } = body ?? {};
  const template = typeof status === "string" ? COPY[status] : undefined;
  if (!template) return new Response("Unhandled status", { status: 400 });
  if (!payload || typeof payload !== "object") return new Response("Bad body", { status: 400 });

  const email = typeof payload.email === "string" ? payload.email.trim() : "";
  if (email.length > 254 || !EMAIL_RE.test(email)) {
    return new Response("No valid recipient", { status: 400 });
  }

  const artistText = oneLine(payload.artistName);
  const trackText = oneLine(payload.trackName);

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: "Artist RADR <hello@artistradr.com>",
      to: [email],
      subject: template.subject(artistText),
      html: template.body(esc(payload.artistName, 120), esc(payload.trackName, 120)),
      text: template.text(artistText, trackText),
    }),
  });

  if (!res.ok) return new Response(await res.text(), { status: 500 });
  return new Response("ok", { status: 200 });
});
