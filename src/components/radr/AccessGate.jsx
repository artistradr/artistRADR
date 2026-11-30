import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Button from "./Button";
import "../../styles/radr-auth.css";
import "../../styles/radr-gate.css";

const DEFAULTS = {
  kicker: "Members only",
  title: "Account required",
  description: "You need a RADR account to use this page. It is free to create and takes less than a minute.",
  benefits: [],
};

// The RADR "account required" gate. It explains what the page is and why an account is
// needed, then sends the visitor to Create Account or Sign In (they return to this page
// afterwards), or lets them keep exploring the site. It never shows a form itself.
//
// Page gate: the visitor cannot use the page until they sign in.
//   <PageShell overlay={isGuest && <AccessGate config={GATE} />}> ... </PageShell>
//   Blur the page content behind it with a style like { filter: "blur(2px)", pointerEvents: "none" }.
//
// Pop-up: opened from a button, can be dismissed. Use requireAuth() from useAuthGate()
//   (context/AuthGateContext); it renders <AccessGate modal onClose=...> for you.
//
// Whole route: wrap it in <GatedRoute gate={GATE}> (components/radr/GatedRoute).
//
// config: { kicker?, title, description, benefits?: ["..."] }
export default function AccessGate({ config, modal = false, onClose }) {
  const navigate = useNavigate();
  const location = useLocation();
  const primary = useRef(null);
  const { kicker, title, description, benefits } = { ...DEFAULTS, ...config };

  // Stop the page behind from scrolling; Esc dismisses the pop-up.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => { if (modal && e.key === "Escape") onClose?.(); };
    document.addEventListener("keydown", onKey);
    primary.current?.focus();
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [modal, onClose]);

  // Sign In and Register send the visitor back to this page once they are in.
  const goAuth = (path) => {
    onClose?.();
    navigate(path, { state: { from: location } });
  };
  const explore = () => {
    if (onClose) onClose();
    else navigate("/");
  };

  return (
    <div className={`rs-gate${modal ? " rs-gate--modal" : ""}`} role="dialog" aria-modal="true" aria-labelledby="rs-access-title">
      <div className="rs-gate-bg" onClick={modal ? onClose : undefined} />
      <div className="rs-access">
        <div className="rs-access-icon" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        </div>
        <div className="rs-access-kicker"><span aria-hidden="true" />{kicker}</div>
        <h2 id="rs-access-title" className="rs-access-title">{title}</h2>
        <p className="rs-access-text">{description}</p>

        {benefits.length > 0 && (
          <ul className="rs-auth-points rs-access-points">
            {benefits.map((b) => <li key={b}>{b}</li>)}
          </ul>
        )}

        <div className="rs-access-actions">
          <button ref={primary} type="button" className="rs-btn" onClick={() => goAuth("/register")}>Create Free Account</button>
          <Button variant="ghost" onClick={() => goAuth("/sign-in")}>Sign In</Button>
        </div>
        <button type="button" className="rs-access-skip" onClick={explore}>Continue exploring</button>
      </div>
    </div>
  );
}
