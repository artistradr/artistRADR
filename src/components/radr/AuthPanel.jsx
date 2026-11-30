import { useState } from "react";
import { Link } from "react-router-dom";
import AuthSignIn from "./AuthSignIn";
import AuthRegister from "./AuthRegister";
import "../../styles/radr-auth.css";

const DEFAULTS = {
  kicker: "Members only",
  title: "Join Artist RADR",
  description: "Create a free RADR account or sign in to continue.",
  benefits: ["Submit tracks to RADR playlists", "Start campaigns and get featured", "Pay in US dollars or Naira with Paystack"],
};

// The RADR sign-in / create-account panel: form on the left, brand copy on the right.
// You normally use it through <AuthOverlay>.
//   config: { title, description, benefits, kicker?, defaultMode? }  defaultMode: "register" (default) or "signin"
//   onSuccess: called once the visitor is signed in
//   onClose: when given, a close button shows (the pop-up). Leave it out for a page gate.
export default function AuthPanel({ config = {}, onSuccess, onClose }) {
  const [mode, setMode] = useState(config.defaultMode === "signin" ? "signin" : "register");
  const kicker = config.kicker || DEFAULTS.kicker;
  const title = config.title || DEFAULTS.title;
  const description = config.description || DEFAULTS.description;
  const benefits = config.benefits?.length ? config.benefits : DEFAULTS.benefits;
  const signin = mode === "signin";

  return (
    <div className="rs-auth">
      {onClose && <button type="button" className="rs-auth-close" onClick={onClose} aria-label="Close">{"\u00d7"}</button>}

      <div className={`rs-auth-form${onClose ? " rs-auth-form--closable" : ""}`}>
        {signin
          ? <AuthSignIn key="signin" onSuccess={onSuccess} onClose={onClose} />
          : <AuthRegister key="register" onSuccess={onSuccess} onSignIn={() => setMode("signin")} />}

        <p className="rs-auth-foot">
          {signin ? "New to RADR? " : "Already have an account? "}
          <button type="button" className="rs-auth-link" onClick={() => setMode(signin ? "register" : "signin")}>
            {signin ? "Create an account" : "Sign in"}
          </button>
        </p>
        {!signin && (
          <p className="rs-auth-fine">
            By continuing you agree to our <Link to="/terms" onClick={onClose}>Terms</Link> &amp; <Link to="/privacy" onClick={onClose}>Privacy Policy</Link>
          </p>
        )}
      </div>

      <aside className="rs-auth-aside" aria-label="About this page">
        <div className="rs-eyebrow">{kicker}</div>
        <h2 className="rs-auth-heading">{title}</h2>
        <p className="rs-auth-lede">{description}</p>
        <ul className="rs-auth-points">
          {benefits.map((b) => <li key={b}>{b}</li>)}
        </ul>
      </aside>
    </div>
  );
}
