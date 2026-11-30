// Spotlight pricing (USD). Edit here only — the page reads everything from this file.
// Keep the prices in step with PRICES_USD in supabase/functions/paystack-spotlight/index.ts
// and with the price list in the supabase/migrations spotlight_payments trigger.
// Every package includes a RADR Curated Playlist placement.
// The ids are internal (database and payment function), so they stay the same when a name changes.
export const PACKAGES = [
  {
    id: "blip",
    name: "RADR Starter",
    price: 50,
    tag: null,
    blurb: "Get on the radar with a web feature and a playlist placement.",
    offers: ["Web post", "1 Instagram post", "RADR Curated Playlist"],
  },
  {
    id: "sweep",
    name: "RADR Spark",
    price: 200,
    tag: null,
    blurb: "Wider reach across the web, Instagram and YouTube.",
    offers: ["Web post", "3 Instagram posts", "YouTube Short", "RADR Curated Playlist"],
  },
  {
    id: "beacon",
    name: "RADR Headline",
    price: 500,
    tag: "Best value",
    blurb: "The full RADR treatment, including a feature interview.",
    offers: [
      "Web post & feature interview",
      "5 Instagram posts",
      "YouTube post",
      "YouTube Shorts",
      "RADR Performance",
      "RADR Curated Playlist",
    ],
  },
];

export const DEFAULT_PACKAGE_ID = PACKAGES[0].id;

export const getPackage = (id) => PACKAGES.find((p) => p.id === id) || PACKAGES[0];
