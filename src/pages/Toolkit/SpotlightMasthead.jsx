import { PACKAGES } from "./spotlight-packages";

// Page header for the Spotlight page. Same layout as the playlist submission masthead:
// title on the left, short description and step progress on the right.
export default function SpotlightMasthead({ step, total, done }) {
  const pct = done ? 100 : Math.round((step / total) * 100);
  const low = PACKAGES[0].price;
  const high = PACKAGES[PACKAGES.length - 1].price;

  return (
    <div style={{ maxWidth: "1180px", margin: "0 auto", padding: "110px 1.5rem 0" }}>
      <div style={{ borderBottom: "0.5px solid rgba(0,0,0,0.1)", paddingBottom: "28px", marginBottom: "40px" }}>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", flexWrap: "wrap", gap: "20px" }}>
          <div>
            <div style={{ fontSize: "10px", fontWeight: 600, letterSpacing: "3px", textTransform: "uppercase", color: "#D94F2B", marginBottom: "8px" }}>
              Artist RADR · Spotlight
            </div>
            <h1 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(2.2rem,6vw,4.2rem)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "2px", lineHeight: 1, color: "#111", margin: 0 }}>
              Get Your<br />RADR Spotlight
            </h1>
          </div>
          <div style={{ maxWidth: "320px" }}>
            <p style={{ fontSize: "14px", color: "#888", fontWeight: 300, lineHeight: 1.7, margin: "0 0 16px" }}>
              Packages from ${low} to ${high}, each with a RADR Curated Playlist placement. Complete {total} steps to submit.
            </p>
            <div style={{ maxWidth: "280px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                <span style={{ fontSize: "11px", fontWeight: 600, color: "#aaa" }}>
                  {done ? "Payment received — submission sent" : `Step ${Math.min(step + 1, total)} of ${total}`}
                </span>
                <span style={{ fontSize: "12px", fontWeight: 800, color: done ? "#22c55e" : "#D94F2B" }}>{pct}%</span>
              </div>
              <div className="sp-prog-track"><div className="sp-prog-fill" style={{ width: `${pct}%` }} /></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
