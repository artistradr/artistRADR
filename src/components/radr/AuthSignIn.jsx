import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../../supabaseClient";
import GoogleButton from "pages/Auth/GoogleButton";
import Button from "./Button";
import { ErrorBox, EmailChip, PasswordField, StageBar } from "./AuthFields";
import { EMAIL_PATTERN, friendlyError, currentPath } from "./authShared";

// Sign in, in two stages: email, then password. The email is only checked for shape here:
// checking whether an account exists would let anyone test which emails are registered.
const STAGES = 2;

export default function AuthSignIn({ onSuccess, onClose }) {
  const [stage, setStage] = useState(0);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  // Move the cursor to the field for the current stage.
  useEffect(() => { (stage === 0 ? emailRef : passwordRef).current?.focus(); }, [stage]);

  const goTo = (n) => { setError(""); setStage(n); };

  const submit = async (e) => {
    e.preventDefault();
    if (loading) return;
    if (stage === 0) {
      const trimmed = email.trim();
      if (!EMAIL_PATTERN.test(trimmed)) { setError("Enter a valid email address."); return; }
      setEmail(trimmed);
      goTo(1);
      return;
    }
    if (!password) { setError("Enter your password."); return; }
    setError("");
    setLoading(true);
    const { error: err } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (err) {
      setError(friendlyError(err.message, "Sign in failed. Please try again."));
      setPassword("");
      passwordRef.current?.focus();
      return;
    }
    onSuccess?.();
  };

  return (
    <>
      <StageBar step={stage} total={STAGES} onBack={() => goTo(stage - 1)} disabled={loading} />

      <form onSubmit={submit} noValidate>
        {stage === 0 ? (
          <div key="email" className="rs-stage">
            <h2 className="rs-auth-title">Sign in</h2>
            <p className="rs-auth-text">Enter your email to continue.</p>
            <ErrorBox error={error} />
            <div className="rs-field">
              <label htmlFor="rs-si-email" className="rs-sr">Email</label>
              <input
                id="rs-si-email" ref={emailRef} type="email" className="rs-input" value={email}
                onChange={(e) => { setEmail(e.target.value); setError(""); }}
                autoComplete="username" inputMode="email" autoCapitalize="none" spellCheck={false} placeholder="you@example.com"
              />
            </div>
            <Button type="submit">Continue</Button>
          </div>
        ) : (
          <div key="password" className="rs-stage">
            {/* Kept in the form so password managers still see the username. */}
            <input type="email" value={email} readOnly tabIndex={-1} aria-hidden="true" autoComplete="username" className="rs-sr" />
            <h2 className="rs-auth-title">Welcome back</h2>
            <p className="rs-auth-text">Sign in to your RADR account.</p>
            <EmailChip email={email} onChange={() => goTo(0)} disabled={loading} />
            <ErrorBox error={error} />
            <PasswordField
              id="rs-si-password" label="Password" value={password} inputRef={passwordRef}
              onChange={(e) => { setPassword(e.target.value); setError(""); }}
              autoComplete="current-password" placeholder="••••••••"
              aside={<Link to="/forgot-password" className="rs-auth-link" onClick={onClose}>Forgot?</Link>}
            />
            <Button type="submit" disabled={loading}>{loading ? "Signing in…" : "Sign In"}</Button>
          </div>
        )}
      </form>

      {stage === 0 && (
        <>
          <div className="rs-auth-or"><span>or</span></div>
          <GoogleButton next={currentPath()} onError={setError} />
        </>
      )}
    </>
  );
}
