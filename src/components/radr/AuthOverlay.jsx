import { useEffect } from "react";
import AuthPanel from "./AuthPanel";

// The one RADR sign-in / create-account layer. Same look everywhere.
//
// Page gate (visitors cannot use the page until they sign in; no close button):
//   <PageShell overlay={isGuest && <AuthOverlay config={GATE} />}> … </PageShell>
//   Other pages can render it anywhere: {!loading && !user && <AuthOverlay config={GATE} />}
//
// Pop-up (opened from a button; the visitor can close it): call requireAuth from
//   useAuthGate() in context/AuthGateContext. It uses <AuthOverlay modal> for you.
//
// config: { title, description, benefits: […], kicker?, defaultMode?: "register" | "signin" }
export default function AuthOverlay({ config, modal = false, onClose, onSuccess }) {
  // Stop the page behind from scrolling; Esc closes the pop-up.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => { if (modal && e.key === "Escape") onClose?.(); };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [modal, onClose]);

  return (
    <div className={`rs-gate${modal ? " rs-gate--modal" : ""}`} role={modal ? "dialog" : undefined} aria-modal={modal ? "true" : undefined} aria-label={config?.title}>
      <div className="rs-gate-bg" onClick={modal ? onClose : undefined} />
      <AuthPanel config={config} onSuccess={onSuccess} onClose={modal ? onClose : undefined} />
    </div>
  );
}
