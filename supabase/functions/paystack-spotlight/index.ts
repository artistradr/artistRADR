// supabase/functions/paystack-spotlight/index.ts
//
// Starts a Paystack checkout for a Spotlight package.
//
//   POST { spotlight_id }  -> { authorization_url, reference }   (signed-in artist)
//
// Only starts the payment. Confirming it (webhook and verify) is done by the existing
// `paystack` function, which works on any payments row. When that marks the row paid,
// a database trigger moves the submission from awaiting_payment to open.
//
// The browser never sends a price. The package is read from the submission row and the
// USD price comes from PRICES_USD below, then is converted to the charge currency
// (NGN by default) the same way the campaign payments are. Keep PRICES_USD in step with
// src/pages/Toolkit/spotlight-packages.js.
//
// Secrets: same as the paystack function. PAYSTACK_SECRET_KEY (required), PAYSTACK_CURRENCY,
// USD_<CURRENCY>_RATE, FX_MARGIN_PERCENT, STUDIO_SECRET_KEY.

import { createClient } from "npm:@supabase/supabase-js@2";

const PAYSTACK = "https://api.paystack.co";
const FX_URL = "https://open.er-api.com/v6/latest/USD";

const PRICES_USD: Record<string, number> = { blip: 50, sweep: 200, beacon: 500 };

const ALLOWED_ORIGINS = [
  "https://artistradr.com",
  "https://www.artistradr.com",
  "http://127.0.0.1:5173",
  "http://localhost:5173",
];

function corsHeaders(origin: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    Vary: "Origin",
  };
  if (origin && ALLOWED_ORIGINS.includes(origin)) headers["Access-Control-Allow-Origin"] = origin;
  return headers;
}

function json(body: unknown, status: number, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, "Content-Type": "application/json" },
  });
}

async function usdRate(currency: string): Promise<number> {
  if (currency === "USD") return 1;
  try {
    const res = await fetch(FX_URL, { signal: AbortSignal.timeout(5000) });
    const body = await res.json().catch(() => null);
    const rate = Number(body?.rates?.[currency]);
    if (res.ok && body?.result === "success" && Number.isFinite(rate) && rate > 0) return rate;
    console.error("FX lookup gave no usable rate:", res.status, body?.result);
  } catch (err) {
    console.error("FX lookup failed:", err);
  }
  const fallback = Number(Deno.env.get(`USD_${currency}_RATE`));
  if (Number.isFinite(fallback) && fallback > 0) return fallback;
  throw new Error("fx_unavailable");
}

Deno.serve(async (req: Request) => {
  const headers = corsHeaders(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405, headers);

  const secret = Deno.env.get("PAYSTACK_SECRET_KEY");
  if (!secret) return json({ error: "Payments are not configured yet" }, 500, headers);

  const origin = req.headers.get("origin");
  if (!origin || !ALLOWED_ORIGINS.includes(origin)) return json({ error: "Origin not allowed" }, 403, headers);

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    (Deno.env.get("STUDIO_SECRET_KEY") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"))!,
    { auth: { persistSession: false } },
  );
  const session = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!session) return json({ error: "Not signed in" }, 401, headers);
  const { data: userData, error: userErr } = await admin.auth.getUser(session);
  if (userErr || !userData?.user) return json({ error: "Invalid session" }, 401, headers);
  const user = userData.user;
  if (!user.email) return json({ error: "Your account has no email address" }, 400, headers);

  const body = await req.json().catch(() => null);
  const spotlightId = typeof body?.spotlight_id === "string" ? body.spotlight_id : "";
  if (!/^[0-9a-f-]{36}$/i.test(spotlightId)) return json({ error: "Missing submission" }, 400, headers);

  try {
    const { data: sub } = await admin
      .from("spotlight_submissions")
      .select("id, user_id, package, status, artist_name")
      .eq("id", spotlightId)
      .maybeSingle();
    if (!sub || sub.user_id !== user.id) return json({ error: "Submission not found" }, 404, headers);
    if (sub.status !== "awaiting_payment") return json({ error: "This submission is already paid" }, 409, headers);

    const priceUsd = PRICES_USD[sub.package as string];
    if (!priceUsd) return json({ error: "This submission has no package" }, 400, headers);

    const { data: alreadyPaid } = await admin
      .from("payments").select("id").eq("spotlight_id", sub.id).eq("status", "paid").limit(1);
    if (alreadyPaid && alreadyPaid.length > 0) return json({ error: "This submission is already paid" }, 409, headers);

    const currency = (Deno.env.get("PAYSTACK_CURRENCY") ?? "NGN").toUpperCase();
    let rate: number;
    try {
      rate = await usdRate(currency);
    } catch {
      return json({ error: "Couldn't get today's exchange rate. Please try again in a few minutes." }, 503, headers);
    }
    const marginPercent = Number(Deno.env.get("FX_MARGIN_PERCENT") ?? "0");
    const margin = Number.isFinite(marginPercent) && marginPercent > 0 && marginPercent <= 20 ? marginPercent : 0;
    const minor = Math.round(priceUsd * rate * (1 + margin / 100) * 100);
    if (!Number.isSafeInteger(minor) || minor <= 0) return json({ error: "Could not work out the price" }, 500, headers);

    const reference = `radr_sp_${sub.id.slice(0, 8)}_${Date.now()}_${crypto.randomUUID().slice(0, 6)}`;

    // Close earlier unfinished attempts for this submission so only one is open.
    await admin.from("payments").update({ status: "failed" }).eq("spotlight_id", sub.id).eq("status", "pending");

    const { error: insErr } = await admin.from("payments").insert({
      user_id: user.id,
      spotlight_id: sub.id,
      amount: minor / 100,
      currency,
      price_usd: priceUsd,
      fx_rate: rate,
      status: "pending",
      reference,
    });
    if (insErr) {
      console.error("payments insert failed:", insErr.message);
      return json({ error: "Could not start the payment" }, 500, headers);
    }

    const res = await fetch(`${PAYSTACK}/transaction/initialize`, {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        email: user.email,
        amount: minor,
        currency,
        reference,
        callback_url: `${origin}/submit-spotlight`,
        metadata: { spotlight_id: sub.id, user_id: user.id, package: sub.package, price_usd: priceUsd, fx_rate: rate },
      }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.status || !data?.data?.authorization_url) {
      console.error("Paystack initialize failed:", res.status, data?.message);
      await admin.from("payments").update({ status: "failed" }).eq("reference", reference);
      return json({ error: data?.message ?? "Paystack could not start the payment" }, 502, headers);
    }
    return json({ authorization_url: data.data.authorization_url, reference }, 200, headers);
  } catch (err) {
    console.error("paystack-spotlight error:", err);
    return json({ error: "Payment request failed" }, 502, headers);
  }
});
