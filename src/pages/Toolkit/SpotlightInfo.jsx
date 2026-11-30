import { PACKAGES } from "./spotlight-packages";

// Info blocks for the Spotlight page, in the same style as the playlist submission page:
// a "How it works" card above the form and a "What happens next" step list in the side column.

const ACCENT = "#D94F2B";
const CARD = { marginTop: "16px", padding: "16px", background: "#f7f6f3", borderRadius: "12px", border: "0.5px solid rgba(0,0,0,0.06)" };
const CARD_TITLE = { fontFamily: "var(--font-display)", fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.8px", color: "#111", marginBottom: "8px" };
const CARD_TEXT = { fontSize: "12px", color: "#888", fontWeight: 300, lineHeight: 1.65, margin: 0 };
const BOLD = { fontWeight: 600, color: "#555" };

const low = PACKAGES[0].price;
const high = PACKAGES[PACKAGES.length - 1].price;

export const STEP_INFO = [
  { label: "Pick your package", text: `Blip, Sweep or Beacon, from $${low} to $${high}` },
  { label: "Your details", text: "Your artist info and the Spotify track to feature" },
  { label: "Review & pay", text: "Pay securely with Paystack" },
];

export function SpotlightHowItWorks() {
  return (
    <div style={{ background: "white", border: "0.5px solid rgba(0,0,0,0.07)", borderRadius: "14px", padding: "18px 22px", marginBottom: "24px", display: "flex", gap: "14px", alignItems: "flex-start" }}>
      <div style={{ width: "34px", height: "34px", borderRadius: "10px", background: "#111", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>
      </div>
      <div>
        <div style={CARD_TITLE}>How it works</div>
        <p style={{ fontSize: "13px", color: "#777", lineHeight: 1.65, fontWeight: 300, margin: 0 }}>
          <strong style={BOLD}>Pick</strong> — choose the package that fits.{" "}
          <strong style={BOLD}>Details</strong> — tell us about you and your track. Your progress saves as you go.{" "}
          <strong style={BOLD}>Pay</strong> — check out securely with Paystack. Once payment is confirmed, our team reviews your submission.
        </p>
      </div>
    </div>
  );
}

export function SpotlightSidePanel({ step, done, user }) {
  return (
    <div className="sp-right">
      <div className="sp-card">
        <div className="sp-side-title" style={{ marginBottom: "6px" }}>What happens next</div>
        <p style={{ fontSize: "13px", color: "#888", fontWeight: 300, lineHeight: 1.65, margin: "0 0 24px" }}>
          Complete all 3 steps to submit. Once payment is confirmed, our team reviews your Spotlight.
        </p>
        {STEP_INFO.map((s, idx) => {
          const complete = done || idx < step;
          const active = !done && idx === step;
          return (
            <div key={s.label} style={{ display: "flex", alignItems: "flex-start", gap: "14px", padding: "14px 0", borderBottom: idx === STEP_INFO.length - 1 ? "none" : "0.5px solid rgba(0,0,0,0.06)" }}>
              <div style={{ width: "8px", height: "8px", borderRadius: "50%", flexShrink: 0, marginTop: "6px", background: complete ? "#22c55e" : active ? ACCENT : "#ddd" }} />
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "3px" }}>
                  <span style={{ fontFamily: "var(--font-display)", fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.6px", color: complete ? "#15803d" : active ? "#111" : "#bbb" }}>{s.label}</span>
                  {complete && <span style={{ marginLeft: "auto", fontSize: "10px", fontWeight: 700, color: "#22c55e" }}>✓ Done</span>}
                  {active && <span style={{ marginLeft: "auto", fontSize: "10px", fontWeight: 600, color: ACCENT, background: "rgba(217,79,43,0.1)", padding: "2px 8px", borderRadius: "100px" }}>Active</span>}
                </div>
                <div style={{ fontSize: "12px", color: "#aaa", fontWeight: 300 }}>{s.text}</div>
              </div>
            </div>
          );
        })}
        <div style={{ ...CARD, marginTop: "24px" }}>
          <div style={CARD_TITLE}>Every package includes</div>
          <p style={CARD_TEXT}>A <strong style={BOLD}>RADR Curated Playlist</strong> placement, plus the web, Instagram and YouTube features listed on each package.</p>
        </div>
        <div style={CARD}>
          <div style={CARD_TITLE}>Payment</div>
          <p style={CARD_TEXT}>Paid through Paystack. Prices are in USD and charged in Naira at today's rate. We never see or store your card details.</p>
        </div>
        {user && (
          <div style={{ marginTop: "16px", padding: "12px 16px", background: "rgba(34,197,94,0.06)", borderRadius: "12px", border: "0.5px solid rgba(34,197,94,0.2)", display: "flex", alignItems: "center", gap: "10px" }}>
            <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#22c55e", flexShrink: 0 }} />
            <span style={{ fontSize: "12px", color: "#15803d", fontWeight: 500, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              Signed in as {user.user_metadata?.full_name || user.email}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
