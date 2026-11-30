import { useState } from "react";
import StepDots from "./StepDots";

// Small pieces used by the sign-in and create-account forms. Styles: radr-system.css and radr-auth.css.

// Top row: a back arrow (after the first stage) and the step dots.
export function StageBar({ step, total, onBack, disabled = false }) {
  return (
    <div className="rs-backbar">
      {step > 0 ? (
        <button type="button" className="rs-back" onClick={onBack} disabled={disabled} aria-label="Go back">←</button>
      ) : (
        <span className="rs-back rs-back--empty" aria-hidden="true" />
      )}
      <StepDots step={step} total={total} />
    </div>
  );
}

export function ErrorBox({ error }) {
  return <div aria-live="polite">{error && <div role="alert" className="rs-error">{error}</div>}</div>;
}

// The email the visitor already typed, with a Change link.
export function EmailChip({ email, onChange, disabled = false }) {
  return (
    <div className="rs-auth-chip">
      <span>{email}</span>
      <button type="button" className="rs-auth-link" onClick={onChange} disabled={disabled}>Change</button>
    </div>
  );
}

// Password input with a Show/Hide toggle and a Caps Lock warning.
//   aside: something to the right of the label (for example a Forgot link)
//   children: hints under the input
export function PasswordField({ id, label, value, onChange, inputRef, name, autoComplete, placeholder, aside, children }) {
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  const trackCaps = (e) => setCaps(Boolean(e.getModifierState?.("CapsLock")));
  return (
    <div className="rs-field">
      <div className="rs-auth-labelrow">
        <label htmlFor={id} className="rs-label">{label}</label>
        {aside}
      </div>
      <div className="rs-auth-inputwrap">
        <input
          id={id} ref={inputRef} name={name} type={show ? "text" : "password"} className="rs-input"
          value={value} onChange={onChange} onKeyUp={trackCaps} onKeyDown={trackCaps} onBlur={() => setCaps(false)}
          autoComplete={autoComplete} placeholder={placeholder}
        />
        <button type="button" className="rs-auth-toggle" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}>
          {show ? "Hide" : "Show"}
        </button>
      </div>
      {caps && <span className="rs-hint rs-hint--warn">Caps Lock is on.</span>}
      {children}
    </div>
  );
}
