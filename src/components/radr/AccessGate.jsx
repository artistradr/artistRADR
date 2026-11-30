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

// The RADR "account required" gate, laid out like the Sign In and Register pages:
// the message and buttons on the left, the brand copy and benefits on the right
// (phones show the left side only). It never shows a form itself: Create Free Account
// and Sign In take the visitor to those pages and bring them back here afterwards,
// and Continue exploring takes them back to the page they came from.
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
//   title, description and benefits fill the right-hand side. kicker is the small label above the title.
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

  // Continue exploring: the pop-up just closes (the visitor is still where they were). A page
  // gate goes back one step in the browser history, to the exact page they came from. If they
  // opened this page directly (nothing to go back to in this tab), it goes to the home page.
  const explore = () => {
    if (onClose) { onClose(); return; }
    if ((window.history.state?.idx ?? 0) > 0) navigate(-1);
    else navigate("/", { replace: true });
  };

  return (
    <div className={`rs-gate rs-gate--access${modal ? " rs-gate--modal" : ""}`} role="dialog" aria-modal="true" aria-labelledby="rs-access-title">
      <div className="rs-gate-bg" onClick={modal ? onClose : undefined} />

      <div className={`rs-access${modal ? " rs-access--card" : ""}`}>
        <main className="rs-access-main">
          <div className="rs-access-box">
            <div className="rs-access-icon" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            </div>
            <h2 id="rs-access-title" className="rs-access-title">Account required</h2>
            <p className="rs-access-text">Create a free RADR account or sign in to continue to {title}.</p>

            <div className="rs-access-actions">
              <button ref={primary} type="button" className="rs-btn" onClick={() => goAuth("/register")}>Create Free Account</button>
              <Button variant="ghost" onClick={() => goAuth("/sign-in")}>Sign In</Button>
            </div>

            <p className="rs-access-foot">
              Just looking around?{" "}
              <button type="button" className="rs-auth-link" onClick={explore}>Continue exploring</button>
            </p>
          </div>
        </main>

        <aside className="rs-access-aside" aria-label="About this page">
          <div className="rs-access-kicker">{kicker}</div>
          <h2 className="rs-access-heading">{title}</h2>
          <p className="rs-access-lede">{description}</p>
          {benefits.length > 0 && (
            <ul className="rs-access-points">
              {benefits.map((b) => <li key={b}>{b}</li>)}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}
