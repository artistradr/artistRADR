import { useEffect, useState } from "react";
import { PACKAGES, getPackage } from "./spotlight-packages";
import { getRate } from "../campaigns/payments";
import "./spotlight-steps.css";

function Field({ id, label, hint, children }) {
  return (
    <div className="auth-field">
      <label className="auth-label" htmlFor={id}>{label}</label>
      {children}
      {hint && <div className="auth-hint">{hint}</div>}
    </div>
  );
}

function ErrorBox({ error }) {
  return error ? <div className="auth-error" role="alert">{error}</div> : null;
}

// Step 1: pick a package.
export function PlanStep({ plan, onPick, onNext }) {
  return (
    <div className="auth-stage">
      <h1 className="auth-modal-title">Pick your package</h1>
      <p className="auth-modal-text">Every package includes a RADR Curated Playlist placement.</p>
      <div className="sp-pkgs" role="radiogroup" aria-label="Spotlight package">
        {PACKAGES.map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={plan === p.id}
            className={`sp-pkg${plan === p.id ? " sp-pkg--on" : ""}`}
            onClick={() => onPick(p.id)}
          >
            {p.tag && <span className="sp-pkg-tag">{p.tag}</span>}
            <span className="sp-pkg-head">
              <span className="sp-pkg-name">{p.name}</span>
              <span className="sp-pkg-price">${p.price}</span>
            </span>
            <ul className="sp-pkg-list">
              {p.offers.map((o) => <li key={o}>{o}</li>)}
            </ul>
          </button>
        ))}
      </div>
      <button type="button" className="auth-btn" onClick={onNext} disabled={!plan}>Continue</button>
    </div>
  );
}

// Step 2: artist details.
export function DetailsStep({ form, set, error, onNext }) {
  return (
    <div className="auth-stage">
      <h1 className="auth-modal-title">Your details</h1>
      <p className="auth-modal-text">Tell us about you and the track you want featured.</p>
      <ErrorBox error={error} />
      <Field id="sp-name" label="Artist name">
        <input id="sp-name" className="auth-input" value={form.artistName} onChange={set("artistName")} maxLength={120} placeholder="Your artist name" />
      </Field>
      <Field id="sp-email" label="Email">
        <input id="sp-email" className="auth-input" type="email" value={form.email} onChange={set("email")} placeholder="your@email.com" />
      </Field>
      <Field id="sp-track" label="Spotify track link" hint="The track you want us to feature.">
        <input id="sp-track" className="auth-input" type="url" value={form.featuredTrackUrl} onChange={set("featuredTrackUrl")} placeholder="https://open.spotify.com/track/..." />
      </Field>
      <Field id="sp-bio" label="About you" hint={`${form.bio.length}/1500`}>
        <textarea id="sp-bio" className="auth-input sp-area" rows={5} value={form.bio} onChange={set("bio")} maxLength={1500} placeholder="Who you are, your sound, and what you're working on…" />
      </Field>
      <Field id="sp-ig" label="Instagram link (optional)">
        <input id="sp-ig" className="auth-input" type="url" value={form.instagramUrl} onChange={set("instagramUrl")} placeholder="https://instagram.com/yourname" />
      </Field>
      <Field id="sp-photo" label="Press photo link (optional)" hint="A link to a photo we can use, for example Google Drive or Dropbox.">
        <input id="sp-photo" className="auth-input" type="url" value={form.photoUrl} onChange={set("photoUrl")} placeholder="https://…" />
      </Field>
      <Field id="sp-links" label="Other links (optional)">
        <textarea id="sp-links" className="auth-input sp-area" rows={2} value={form.otherLinks} onChange={set("otherLinks")} maxLength={1000} placeholder="YouTube, press, interviews…" />
      </Field>
      <Field id="sp-notes" label="Anything else? (optional)">
        <textarea id="sp-notes" className="auth-input sp-area" rows={2} value={form.notes} onChange={set("notes")} maxLength={1000} />
      </Field>
      <button type="button" className="auth-btn" onClick={onNext}>Continue to payment</button>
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
      <h1 className="auth-modal-title">Review &amp; pay</h1>
      <p className="auth-modal-text">Check everything, then pay securely with Paystack.</p>
      <ErrorBox error={error} />
      <div className="sp-sum">
        <div className="sp-sum-row"><span>Package</span><span>{pkg.name}</span></div>
        <div className="sp-sum-row"><span>Artist</span><span>{form.artistName}</span></div>
        <div className="sp-sum-row"><span>Track</span><span>{form.featuredTrackUrl}</span></div>
        <div className="sp-sum-row sp-sum-total"><span>Total</span><span>${pkg.price}</span></div>
      </div>
      {rate && (
        <p className="auth-hint" style={{ marginTop: "-10px", marginBottom: "18px" }}>
          About ₦{Math.round(pkg.price * rate).toLocaleString()} at today's rate. You are charged in Naira at checkout.
        </p>
      )}
      <button type="button" className="auth-btn" onClick={onPay} disabled={busy}>
        {busy ? "Taking you to Paystack…" : `Pay $${pkg.price}`}
      </button>
      <p className="auth-fine">Your Spotlight goes to our team for review once payment is confirmed.</p>
    </div>
  );
}
