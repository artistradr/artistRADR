// Spotlight pricing (USD). Edit here only — the page reads everything from this file.
export const PACKAGES = [
  {
    id: "submit",
    name: "Spotlight Submission",
    price: 100,
    tag: null,
    offers: ["Reviewed by the RADR team for a Spotlight feature"],
  },
  {
    id: "platinum",
    name: "Platinum",
    price: 250,
    tag: null,
    offers: ["Web post", "3 Instagram posts", "YouTube Short"],
  },
  {
    id: "diamond",
    name: "Diamond",
    price: 600,
    tag: "Best value",
    offers: [
      "Web post & feature interview",
      "5 Instagram posts",
      "YouTube post",
      "YouTube Shorts",
    ],
  },
];

export const getPackage = (id) => PACKAGES.find((p) => p.id === id) || PACKAGES[0];
