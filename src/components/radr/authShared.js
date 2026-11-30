// Small helpers shared by the sign-in and create-account forms in the RADR pop-up.

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD = 6;

// Supabase returns error.message strings, not codes. Match on part of the text,
// because the exact wording can shift between versions.
export function friendlyError(message = "", fallback = "Something went wrong. Please try again.") {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "Invalid email or password.";
  if (m.includes("email not confirmed")) return "Please confirm your email before signing in.";
  if (m.includes("already registered") || m.includes("already exists")) return "An account with this email already exists. Try signing in.";
  if (m.includes("unable to validate email") || m.includes("invalid email")) return "Please enter a valid email address.";
  if (m.includes("password") && m.includes("6")) return "Password must be at least 6 characters.";
  if (m.includes("rate limit") || m.includes("too many")) return "Too many attempts. Try again later.";
  if (m.includes("failed to fetch") || m.includes("network")) return "Couldn't reach the server. Check your connection and try again.";
  return message || fallback;
}

// The page the visitor is on now, so Google sign-in can bring them back to it.
export const currentPath = () => `${window.location.pathname}${window.location.search}`;
