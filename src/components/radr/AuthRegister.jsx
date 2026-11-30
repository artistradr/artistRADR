import { useEffect, useRef, useState } from "react";
import { supabase } from "../../supabaseClient";
import GoogleButton from "pages/Auth/GoogleButton";
import Button from "./Button";
import { ErrorBox, EmailChip, PasswordField, StageBar } from "./AuthFields";
import { EMAIL_PATTERN, MIN_PASSWORD, friendlyError, currentPath } from "./authShared";

// Create an account, in three stages with one question each: name, email, password.
const STAGES = 3;

export default function AuthRegister({ onSuccess, onSignIn }) {
  const [stage, setStage] = useState(0);
  const [form, setForm] = useState({ fullName: "", email: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);
  const [resend, setResend] = useState("idle"); // idle | sending | sent | error
  const refs = [useRef(null), useRef(null), useRef(null)];

  // Move the cursor to the field for the current stage.
  useEffect(() => {
    if (!checkEmail) refs[stage].current?.focus();
  }, [stage, checkEmail]); // eslint-disable-line react-hooks/exhaustive-deps

  const handle = (e) => {
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
    setError("");
  };
  const goTo = (n) => { setError(""); setStage(n); };

  async function createAccount() {
    if (form.password.length < MIN_PASSWORD) { setError(`Password must be at least ${MIN_PASSWORD} characters.`); refs[2].current?.focus(); return; }
    if (form.password !== form.confirm) { setError("Passwords do not match."); return; }
    setError("");
    setLoading(true);

    const { data, error: err } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      // The handle_new_user trigger reads full_name to fill in the profile.
      options: { data: { full_name: form.fullName } },
    });

    if (err) {
      setError(friendlyError(err.message, "Registration failed. Please try again."));
      setLoading(false);
      return;
    }

    // With email confirmation on, Supabase hides that an email is taken: it returns a user
    // with no identities instead of an error. Tell the visitor and let them fix the email.
    if (Array.isArray(data.user?.identities) && data.user.identities.length === 0) {
      setForm((p) => ({ ...p, password: "", confirm: "" }));
      setLoading(false);
      goTo(1);
      setError("An account with this email already exists. Try signing in.");
      return;
    }

    setLoading(false);
    // With email confirmation on there is no session yet: the link in the email finishes it.
    if (data.session) onSuccess?.();
    else setCheckEmail(true);
  }

  const submit = (e) => {
    e.preventDefault();
    if (loading) return;
    if (stage === 0) {
      const name = form.fullName.trim();
      if (!name) { setError("Enter your name."); return; }
      setForm((p) => ({ ...p, fullName: name }));
      goTo(1);
    } else if (stage === 1) {
      const email = form.email.trim();
      if (!EMAIL_PATTERN.test(email)) { setError("Enter a valid email address."); return; }
      setForm((p) => ({ ...p, email }));
      goTo(2);
    } else {
      createAccount();
    }
  };

  async function resendEmail() {
    if (resend === "sending") return;
    setResend("sending");
    const { error: err } = await supabase.auth.resend({ type: "signup", email: form.email });
    setResend(err ? "error" : "sent");
  }

  if (checkEmail) {
    return (
      <div role="status" className="rs-stage">
        <h2 className="rs-auth-title">Check your email</h2>
        <p className="rs-auth-text">
          We sent a confirmation link to <strong>{form.email}</strong>. Click it to activate your account, then sign in.
        </p>
        <p className="rs-auth-text" style={{ fontSize: "13px" }}>
          {resend === "sent" ? "Sent again. Check your inbox and spam folder." : (
            <>
              Didn&apos;t get it?{" "}
              <button type="button" className="rs-auth-link" onClick={resendEmail} disabled={resend === "sending"}>
                {resend === "sending" ? "Sending…" : "Send it again"}
              </button>
            </>
          )}
          {resend === "error" && <span className="rs-hint rs-hint--warn">Couldn&apos;t send it. Try again in a minute.</span>}
        </p>
        <Button onClick={onSignIn}>Go to Sign In</Button>
      </div>
    );
  }

  const longEnough = form.password.length >= MIN_PASSWORD;
  const matches = form.confirm.length > 0 && form.password === form.confirm;

  return (
    <>
      <StageBar step={stage} total={STAGES} onBack={() => goTo(stage - 1)} disabled={loading} />

      <form onSubmit={submit} noValidate>
        {stage === 0 && (
          <div key="name" className="rs-stage">
            <h2 className="rs-auth-title">Create account</h2>
            <p className="rs-auth-text">First, what should we call you?</p>
            <ErrorBox error={error} />
            <div className="rs-field">
              <label htmlFor="rs-reg-name" className="rs-sr">Full name</label>
              <input id="rs-reg-name" ref={refs[0]} type="text" name="fullName" className="rs-input" value={form.fullName} onChange={handle} autoComplete="name" placeholder="Your name" />
            </div>
            <Button type="submit">Continue</Button>
          </div>
        )}

        {stage === 1 && (
          <div key="email" className="rs-stage">
            <h2 className="rs-auth-title">Your email</h2>
            <p className="rs-auth-text">Hi {form.fullName}. Where should we send your updates?</p>
            <ErrorBox error={error} />
            <div className="rs-field">
              <label htmlFor="rs-reg-email" className="rs-sr">Email</label>
              <input id="rs-reg-email" ref={refs[1]} type="email" name="email" className="rs-input" value={form.email} onChange={handle} autoComplete="username" inputMode="email" autoCapitalize="none" spellCheck={false} placeholder="you@example.com" />
            </div>
            <Button type="submit">Continue</Button>
          </div>
        )}

        {stage === 2 && (
          <div key="password" className="rs-stage">
            {/* Kept in the form so password managers save the right username. */}
            <input type="email" value={form.email} readOnly tabIndex={-1} aria-hidden="true" autoComplete="username" className="rs-sr" />
            <h2 className="rs-auth-title">Create a password</h2>
            <p className="rs-auth-text">Almost there.</p>
            <EmailChip email={form.email} onChange={() => goTo(1)} disabled={loading} />
            <ErrorBox error={error} />
            <PasswordField
              id="rs-reg-password" name="password" label="Password" value={form.password} inputRef={refs[2]}
              onChange={handle} autoComplete="new-password" placeholder={`Min. ${MIN_PASSWORD} characters`}
            >
              <span className={`rs-hint${longEnough ? " rs-hint--ok" : ""}`}>{longEnough ? "✓" : "○"} At least {MIN_PASSWORD} characters</span>
            </PasswordField>
            <PasswordField
              id="rs-reg-confirm" name="confirm" label="Confirm password" value={form.confirm}
              onChange={handle} autoComplete="new-password" placeholder="Repeat password"
            >
              <span className={`rs-hint${matches ? " rs-hint--ok" : ""}`}>{matches ? "✓" : "○"} Passwords match</span>
            </PasswordField>
            <Button type="submit" disabled={loading}>{loading ? "Creating account…" : "Create Account"}</Button>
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
