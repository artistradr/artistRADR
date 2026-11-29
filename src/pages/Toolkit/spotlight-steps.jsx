import { useEffect, useState } from "react";
import { PACKAGES, getPackage } from "./spotlight-packages";
import { getRate } from "../campaigns/payments";
import "./spotlight-steps.css";

function Field({ label, hint, children }) {
  return (
    <label className="sp-field">
      <span className="sp-label">{label}</span>
      {children}
      {hint && <span className="sp-hint">{hint}</span>}
    </label>
  );
}

function ErrorBox({ error }) {
  return error ? <div className="sp-error" role="alert">{error}</div> : null;
}

// Step 1: pick a package.
export function PlanStep({ plan, onPick, onNext }) {
  return (
    <div className="auth-stage">
      <h2 className="sp-step-title">Pick your package</h2>
      <p className="sp-step-text">Every package includes a RADR Curated Playlist placement.</p>
      <div className="sp-pkgs" role="radiogroup" aria-label="Spotlight package">
        {PACKAGES.map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={plan === p.id}
            className={`sp-pkg${plan === p.id ? " active" : ""}`}
            onClick={() => onPick(p.id)}
          >
            {p.tag && <span className="sp-pkg-tag">{p.tag}</span>}
            <span className="sp-pkg-name">{p.name}</span>
            <span className="sp-pkg-price">${p.price}</span>
            <ul className="sp-pkg-list">
              {p.offers.map((o) => <li key={o}>{o}</li>)}
            </ul>
          </button>
        ))}
      </div>
      <button type="button" className="sp-btn" onClick={onNext} disabled={!plan}>Continue</button>
    </div>
  );
}

// Step 2: artist details.
export function DetailsStep({ form, set, error, onNext }) {
  return (
    <div className="auth-stage">
      <h2 className="sp-step-title">Your details</h2>
      <p className="sp-step-text">Tell us about you and the track you want featured.</p>
      <Field label="Artist name *">
        <input className="sp-input" value={form.artistName} onChange={set("artistName")} maxLength={120} placeholder="Your artist name" />
      </Field>
      <Field label="Email *">
        <input className="sp-input" type="email" value={form.email} onChange={set("email")} placeholder="your@email.com" />
      </Field>
      <Field label="Spotify track link *" hint="The track you want us to feature.">
        <input className="sp-input" type="url" value={form.featuredTrackUrl} onChange={set("featuredTrackUrl")} placeholder="https://open.spotify.com/track/..." />
      </Field>
      <Field label="About you *" hint={`${form.bio.length}/1500`}>
        <textarea className="sp-input sp-area" rows={5} value={form.bio} onChange={set("bio")} maxLength={1500} placeholder="Who you are, your sound, and what you're working on…" />
      </Field>
      <Field label="Instagram link (optional)">
        <input className="sp-input" type="url" value={form.instagramUrl} onChange={set("instagramUrl")} placeholder="https://instagram.com/yourname" />
      </Field>
      <Field label="Press photo link (optional)" hint="A link to a photo we can use, for example Google Drive or Dropbox.">
        <input className="sp-input" type="url" value={form.photoUrl} onChange={set("photoUrl")} placeholder="https://…" />
      </Field>
      <Field label="Other links (optional)">
        <textarea className="sp-input sp-area" rows={2} value={form.otherLinks} onChange={set("otherLinks")} maxLength={1000} placeholder="YouTube, press, interviews…" />
      </Field>
      <Field label="Anything else? (optional)">
        <textarea className="sp-input sp-area" rows={2} value={form.notes} onChange={set("notes")} maxLength={1000} />
      </Field>
      <ErrorBox error={error} />
      <button type="button" className="sp-btn" onClick={onNext}>Continue to payment</button>
    </div>
  );
}

// Step 3: review and pay.
export function PayStep({ plan, form, busy, error, onPay }) {
  const pkg = getPackage(plan);
  const [rate, setRate] = useState(null);

  // Display only. The real charge is priced on the server.
  useEffect(() => {
    let live = true;
    getRate().then((r) => live && setRate(r)).catch(() => {});
    return () => { live = false; };
  }, []);

  return (
    <div className="auth-stage">
      <h2 className="sp-step-title">Review &amp; pay</h2>
      <p className="sp-step-text">Check everything, then pay securely with Paystack.</p>
      <div className="sp-sum">
        <div className="sp-sum-row"><span>Package</span><span>{pkg.name}</span></div>
        <div className="sp-sum-row"><span>Artist</span><span>{form.artistName}</span></div>
        <div className="sp-sum-row"><span>Track</span><span>{form.featuredTrackUrl}</span></div>
        <div className="sp-sum-row sp-sum-total"><span>Total</span><span>${pkg.price}</span></div>
      </div>
      {rate && (
        <p className="sp-hint" style={{ marginTop: "-6px", marginBottom: "16px" }}>
          About ₦{Math.round(pkg.price * rate).toLocaleString()} at today's rate. You are charged in Naira at checkout.
        </p>
      )}
      <ErrorBox error={error} />
      <button type="button" className="sp-btn" onClick={onPay} disabled={busy}>
        {busy ? "Taking you to Paystack…" : `Pay $${pkg.price} →`}
      </button>
    </div>
  );
}
