// Pages and options the navbar search can open. Titles, descriptions and visibility for
// menu pages come from routes.jsx. This file adds the other words people might type,
// plus the pages that aren't in the menu.
const KEYWORDS = {
  "/blog": "blog news articles stories magazine editorial artists new music releases interviews spotlights",
  "/promotion": "promote marketing campaign advertise boost streams audience growth pricing",
  "/pages/toolkit/freebies": "free tools resources downloads",
  "/pages/toolkit/premium-tools": "premium paid subscriber subscription tools",
  "/pages/toolkit/knowledge-center": "learn guides help how to tutorials tips education",
  "/campaigns": "campaign dashboard promotion budget results my campaigns start",
  "/submit-track": "submit song music playlist curators pitch upload track",
  "/submit-spotlight": "spotlight feature featured packages interview instagram youtube submit song pay",
  "/support": "support help ticket problem issue complaint question",
  "/contact-us": "contact email message help team reach us",
};

const EXTRA_PAGES = [
  { title: "Home", description: "Artist RADR front page", route: "/", keywords: "home start main" },
  { title: "Profile", description: "Your account details and settings", route: "/profile", userOnly: true,
    keywords: "profile account settings my details name edit artist logout sign out" },
  { title: "Billing", description: "Payments and payment history", route: "/campaigns/billing", userOnly: true,
    keywords: "billing payment payments history invoice receipt paystack money charges settings" },
  { title: "Reset password", description: "Get a link to set a new password", route: "/forgot-password",
    keywords: "reset forgot change password login settings account" },
  { title: "Sign In", description: "Access your RADR account", route: "/sign-in", guestOnly: true,
    keywords: "sign in login log in account" },
  { title: "Register", description: "Create a free RADR account", route: "/register", guestOnly: true,
    keywords: "register sign up signup join create account" },
  { title: "Privacy Policy", description: "How your data is handled", route: "/privacy-policy",
    keywords: "privacy policy data cookies legal" },
  { title: "Terms & Conditions", description: "The rules for using Artist RADR", route: "/terms-and-conditions",
    keywords: "terms conditions rules legal agreement" },
];

// menuRoutes is already filtered to what this visitor may see.
export function buildPages(menuRoutes, user) {
  const menu = menuRoutes
    .flatMap((r) => r.collapse || [r])
    .filter((r) => r.route)
    .map((r) => ({ title: r.name, description: r.description || "", route: r.route, keywords: KEYWORDS[r.route] || "" }));
  const extra = EXTRA_PAGES.filter((p) => !(p.userOnly && !user) && !(p.guestOnly && user));
  return [...menu, ...extra];
}
