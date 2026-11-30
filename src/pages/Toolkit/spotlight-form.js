// Spotlight flow helpers: form rules, saved draft, the submission row, and checkout.
// Prices are never sent from here. The server reads the package and sets the price.
import { supabase } from "../../supabaseClient";
export { verifyPayment } from "../campaigns/payments";

const CHECKOUT_PREFIX = "https://checkout.paystack.com/";

// track: the Spotify track the artist picked (or null). featuredTrackUrl is what gets saved.
export const EMPTY = {
  track: null, featuredTrackUrl: "",
  artistName: "", email: "", bio: "",
  instagramUrl: "", photoUrl: "", otherLinks: "", notes: "",
};

const isHttps = (v) => !v || v.startsWith("https://");

// Step 2: the song.
export function validateSong(f) {
  if (!f.featuredTrackUrl.startsWith("https://open.spotify.com/")) {
    return "Please choose the song you want featured.";
  }
  return null;
}

// Step 3: the artist details.
export function validate(f) {
  if (!f.artistName.trim()) return "Please add your artist name.";
  if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) return "Please add a valid email address.";
  if (!f.bio.trim()) return "Please tell us a little about yourself.";
  if (f.bio.length > 1500) return "Your bio is over 1,500 characters. Please shorten it.";
  if (!isHttps(f.instagramUrl.trim()) || !isHttps(f.photoUrl.trim())) {
    return "Instagram and photo links should start with https://";
  }
  return null;
}

// True once the artist has chosen a package or typed anything worth keeping.
export const hasProgress = (plan, form) =>
  Boolean(plan) || Object.entries(form).some(([k, v]) => k !== "email" && v);

// ---- Draft: one per artist, kept in spotlight_drafts ----
export async function loadDraft() {
  const { data } = await supabase.from("spotlight_drafts").select("package, step, data").maybeSingle();
  return data || null;
}

export async function saveDraft(userId, { plan, step, form, submissionId }) {
  const { error } = await supabase.from("spotlight_drafts").upsert(
    {
      user_id: userId,
      package: plan,
      step,
      data: { form, submissionId: submissionId || null },
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (error) console.error("draft save failed:", error.message);
  return !error;
}

// ---- Submission row: created (or updated) when the artist reaches Pay ----
export async function saveSubmission(userId, plan, form, submissionId) {
  const clean = (v) => (v.trim() ? v.trim() : null);
  const row = {
    artist_name: form.artistName.trim(),
    email: form.email.trim(),
    bio: form.bio.trim(),
    featured_track_url: form.featuredTrackUrl.trim(),
    instagram_url: clean(form.instagramUrl),
    photo_url: clean(form.photoUrl),
    other_links: clean(form.otherLinks),
    notes: clean(form.notes),
    package: plan,
  };
  if (submissionId) {
    const { data } = await supabase
      .from("spotlight_submissions").update(row).eq("id", submissionId).select("id").maybeSingle();
    if (data) return data.id;
  }
  const { data, error } = await supabase
    .from("spotlight_submissions")
    .insert({ user_id: userId, status: "awaiting_payment", ...row })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

// ---- Checkout: sends the browser to Paystack ----
export async function startSpotlightCheckout(spotlightId) {
  const { data, error } = await supabase.functions.invoke("paystack-spotlight", {
    body: { spotlight_id: spotlightId },
  });
  if (error) {
    const details = await error.context?.json?.().catch(() => null);
    throw new Error(details?.error || "Couldn't reach the payment service. Please try again.");
  }
  const url = data?.authorization_url;
  if (!url?.startsWith(CHECKOUT_PREFIX)) throw new Error("Paystack didn't return a checkout link.");
  window.location.assign(url);
}
