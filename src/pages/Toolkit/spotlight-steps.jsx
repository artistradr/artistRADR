import { useEffect, useState } from "react";
import Button from "components/radr/Button";
import { PACKAGES, getPackage } from "./spotlight-packages";
import { artistNames } from "../campaigns/spotifyTrack";
import { getRate } from "../campaigns/payments";
import useSwipeCards from "./useSwipeCards";
import "./spotlight-steps.css";

function Field({ label, hint, children }) {
  return (
    <label className="rs-field">
      <span className="rs-label">{label}</span>
      {children}
      {hint && <span className="rs-hint">{hint}</span>}
    </label>
  );
}

export function ErrorBox({ error }) {
  return error ? <div className="rs-error" role="alert">{error}</div> : null;
}

// Step 1: pick a package. The cards show name and price only; what's included
// appears in one panel under the cards and switches when a different card is picked.
export function PlanStep({ plan, onPick, onNext }) {
  const chosen = PACKAGES.find((p) => p.id === plan) || null;
  const swipe = useSwipeCards(PACKAGES.map((p) => p.id), plan, onPick);

  // Radio group keyboard rules: arrows move and select, and Tab reaches only one card.
  const onKeyDown = (e) => {
    const move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!move) return;
    e.preventDefault();
    const cards = Array.from(e.currentTarget.querySelectorAll('[role="radio"]'));
    const from = cards.indexOf(e.target);
    if (from < 0) return;
    const to = (from + move + cards.length) % cards.length;
    onPick(PACKAGES[to].id);
    cards[to].focus();
  };

  return (
    <div className="rs-stage">
      <h2 className="rs-h2">Choose your package</h2>
      <p className="rs-p">Pick a package to see what&apos;s included. Every package includes a RADR Curated Playlist placement.</p>

      <div className="sp-pkgs" role="radiogroup" aria-label="Spotlight package" onKeyDown={onKeyDown} {...swipe}>
        {PACKAGES.map((p, i) => {
          const picked = plan === p.id;
          return (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={picked}
              tabIndex={picked || (!chosen && i === 0) ? 0 : -1}
              className={`sp-pkg${p.tag ? " sp-pkg--featured" : ""}${picked ? " sp-pkg--picked" : ""}`}
              onClick={() => onPick(p.id)}
            >
              {p.tag && <span className="sp-pkg-tag">{p.tag}</span>}
              <span className="sp-pkg-radio" aria-hidden="true" />
              <span className="sp-pkg-name">{p.name}</span>
              <span className="sp-pkg-blurb">{p.blurb}</span>
              <span className="sp-pkg-price">
                <span className="sp-pkg-cur">$</span>{p.price}
                <span className="sp-pkg-unit">USD · one-time</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="sp-swipe" aria-hidden="true">
        <span className="rs-dots">
          {PACKAGES.map((p) => <span key={p.id} className={`rs-dot${plan === p.id ? " rs-dot--on" : ""}`} />)}
        </span>
        <span className="rs-hint">Swipe to compare packages</span>
      </div>

      <div className="sp-incl" aria-live="polite">
        {chosen ? (
          <div key={chosen.id} className="sp-incl-body">
            <div className="sp-incl-head">
              <h3 className="sp-incl-title">What&apos;s included in {chosen.name}</h3>
              <span className="sp-incl-price">${chosen.price}</span>
            </div>
            <ul className="sp-pkg-list">
              {chosen.offers.map((o) => <li key={o}>{o}</li>)}
            </ul>
          </div>
        ) : (
          <p className="sp-incl-empty">Select a package above to see what&apos;s included.</p>
        )}
        <Button onClick={onNext} disabled={!chosen}>Continue to choose song</Button>
      </div>

      <p className="rs-hint">Prices are in USD and charged in Naira at today&apos;s rate. Secure payment with Paystack.</p>
    </div>
  );
}

// Step 3: artist details.
export function DetailsStep({ form, set, error, onNext }) {
  return (
    <div className="rs-stage">
      <h2 className="rs-h2">Your details</h2>
      <p className="rs-p">Tell us about you so we can feature you properly.</p>
      <Field label="Artist name *">
        <input className="rs-input" value={form.artistName} onChange={set("artistName")} maxLength={120} placeholder="Your artist name" />
      </Field>
      <Field label="Email *">
        <input className="rs-input" type="email" value={form.email} onChange={set("email")} placeholder="your@email.com" />
      </Field>
      <Field label="About you *" hint={`${form.bio.length}/1500`}>
        <textarea className="rs-input sp-area" rows={5} value={form.bio} onChange={set("bio")} maxLength={1500} placeholder="Who you are, your sound, and what you're working on…" />
      </Field>
      <Field label="Instagram link (optional)">
        <input className="rs-input" type="url" value={form.instagramUrl} onChange={set("instagramUrl")} placeholder="https://instagram.com/yourname" />
      </Field>
      <Field label="Press photo link (optional)" hint="A link to a photo we can use, for example Google Drive or Dropbox.">
        <input className="rs-input" type="url" value={form.photoUrl} onChange={set("photoUrl")} placeholder="https://…" />
      </Field>
      <Field label="Other links (optional)">
        <textarea className="rs-input sp-area" rows={2} value={form.otherLinks} onChange={set("otherLinks")} maxLength={1000} placeholder="YouTube, press, interviews…" />
      </Field>
      <Field label="Anything else? (optional)">
        <textarea className="rs-input sp-area" rows={2} value={form.notes} onChange={set("notes")} maxLength={1000} />
      </Field>
      <ErrorBox error={error} />
      <Button onClick={onNext}>Continue to payment</Button>
    </div>
  );
}

// Step 4: review and pay.
export function PayStep({ plan, form, busy, error, onPay }) {
  const pkg = getPackage(plan);
  const [rate, setRate] = useState(null);
  const song = form.track ? `${form.track.name} · ${artistNames(form.track)}` : form.featuredTrackUrl;

  // Display only. The real charge is priced on the server.
  useEffect(() => {
    let live = true;
    getRate().then((r) => live && setRate(r)).catch(() => {});
    return () => { live = false; };
  }, []);

  return (
    <div className="rs-stage">
      <h2 className="rs-h2">Review &amp; pay</h2>
      <p className="rs-p">Check everything, then pay securely with Paystack.</p>
      <div className="sp-sum">
        <div className="sp-sum-row"><span>Package</span><span>{pkg.name}</span></div>
        <div className="sp-sum-row"><span>Artist</span><span>{form.artistName}</span></div>
        <div className="sp-sum-row"><span>Song</span><span>{song}</span></div>
        <div className="sp-sum-row sp-sum-total"><span>Total</span><span>${pkg.price}</span></div>
      </div>
      {rate && (
        <p className="rs-hint" style={{ marginTop: "-6px", marginBottom: "16px" }}>
          About ₦{Math.round(pkg.price * rate).toLocaleString()} at today&apos;s rate. You are charged in Naira at checkout.
        </p>
      )}
      <ErrorBox error={error} />
      <Button onClick={onPay} disabled={busy}>
        {busy ? "Taking you to Paystack…" : `Pay $${pkg.price} →`}
      </Button>
    </div>
  );
}
