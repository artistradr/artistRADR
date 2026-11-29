import { useState, useEffect, useRef } from "react";
import { supabase } from "../../supabaseClient";
import { useSupabaseAuth } from "context/SupabaseAuthContext";
import { useAuthGate } from "context/AuthGateContext";
import Navbar from "layouts/Navbar";
import Footer from "layouts/Footer";
import routes from "routes";
import StageHeader from "pages/Auth/StageHeader";
import "pages/Auth/AuthLayout.css";
import { PlanStep, DetailsStep, PayStep } from "./spotlight-steps";
import {
  EMPTY, validate, hasProgress, loadDraft, saveDraft,
  saveSubmission, startSpotlightCheckout, verifyPayment,
} from "./spotlight-form";

const STATUS = {
  open: ["In review", "#b45309"],
  approved: ["Approved", "#15803d"],
  rejected: ["Not selected", "#b91c1c"],
  resolved: ["Closed", "#555"],
};

const RESULTS = {
  checking: ["Checking your payment…", "One moment while we confirm it with Paystack."],
  paid: ["Payment received", "Your Spotlight submission is in. Our team will review it and email you."],
  pending: ["Still confirming", "Your payment hasn't been confirmed yet. This can take a minute."],
  failed: ["Payment didn't go through", "You have not been charged for this attempt. Your details are saved, so you can try again."],
};

export default function SpotlightSubmissionPage() {
  const { user, loading: authLoading } = useSupabaseAuth();
  const { requireAuth } = useAuthGate();
  const [step, setStep] = useState(0);
  const [plan, setPlan] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [submissionId, setSubmissionId] = useState(null);
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); // null = show the steps
  const [reference, setReference] = useState(null);
  const [mine, setMine] = useState([]);
  const checkedReturn = useRef(false);

  const isGuest = !authLoading && !user;
  const set = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));

  // Load the saved draft once the artist is signed in.
  useEffect(() => {
    if (!user) return undefined;
    let live = true;
    loadDraft().then((d) => {
      if (!live) return;
      const email = user.email || "";
      if (d) {
        setPlan(d.package);
        setStep(d.step);
        setForm({ ...EMPTY, email, ...(d.data?.form || {}) });
        setSubmissionId(d.data?.submissionId || null);
      } else {
        setForm((p) => ({ ...p, email }));
      }
      setReady(true);
    });
    return () => { live = false; };
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Back from Paystack: the URL carries ?reference=… so confirm the payment.
  const check = (ref) => {
    setResult("checking");
    verifyPayment(ref).then(setResult).catch(() => setResult("pending"));
  };
  useEffect(() => {
    if (!user || checkedReturn.current) return;
    const ref = new URLSearchParams(window.location.search).get("reference");
    if (!ref) return;
    checkedReturn.current = true;
    setReference(ref);
    window.history.replaceState({}, "", window.location.pathname);
    check(ref);
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Save the draft shortly after each change.
  useEffect(() => {
    if (!ready || !user || result || !hasProgress(plan, form)) return undefined;
    setSaved(false);
    const t = setTimeout(() => {
      saveDraft(user.id, { plan, step, form, submissionId }).then(setSaved);
    }, 800);
    return () => clearTimeout(t);
  }, [ready, plan, step, form, submissionId]); // eslint-disable-line react-hooks/exhaustive-deps

  // The Back button can restore this page still "busy".
  useEffect(() => {
    const reset = (e) => { if (e.persisted) setBusy(false); };
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("spotlight_submissions")
      .select("id, artist_name, status, submitted_at")
      .neq("status", "awaiting_payment")
      .order("submitted_at", { ascending: false })
      .limit(5)
      .then(({ data }) => setMine(data || []));
  }, [user?.id, result]); // eslint-disable-line react-hooks/exhaustive-deps

  const openAuth = (mode) =>
    requireAuth(null, {
      title: "Spotlight",
      description: "Create a free RADR account or sign in to get your RADR Spotlight.",
      benefits: [
        "Get featured with the RADR Spotlight",
        "Your progress is saved as you go",
        "Free account — pay only for the package you choose",
      ],
      defaultMode: mode,
    });

  const go = (n) => { setError(null); setStep(n); };

  const toPayment = () => {
    const problem = validate(form);
    if (problem) { setError(problem); return; }
    go(2);
  };

  const pay = async () => {
    setBusy(true);
    setError(null);
    let id;
    try {
      id = await saveSubmission(user.id, plan, form, submissionId);
    } catch (err) {
      console.error(err);
      setBusy(false);
      setError("We couldn't save your submission. Please check the fields and try again.");
      return;
    }
    setSubmissionId(id);
    await saveDraft(user.id, { plan, step: 2, form, submissionId: id });
    try {
      await startSpotlightCheckout(id);
    } catch (err) {
      setBusy(false);
      setError(err.message);
    }
  };

  const startOver = () => {
    setResult(null); setStep(0); setPlan(null); setSubmissionId(null);
    setForm({ ...EMPTY, email: user?.email || "" });
  };

  let body;
  if (isGuest) {
    body = (
      <div className="auth-stage">
        <h1 className="auth-modal-title">Get your Spotlight</h1>
        <p className="auth-modal-text">Create a free RADR account or sign in to pick a package. Your progress is saved as you go.</p>
        <button className="auth-btn" onClick={() => openAuth("register")}>Create Free Account</button>
        <div className="auth-divider"><span>or</span></div>
        <button className="auth-btn" style={{ background: "#fff", color: "#111", border: "1px solid rgba(0,0,0,0.18)" }} onClick={() => openAuth("signin")}>Sign In</button>
      </div>
    );
  } else if (result) {
    const [title, text] = RESULTS[result] || RESULTS.pending;
    body = (
      <div className="auth-stage">
        <h1 className="auth-modal-title">{title}</h1>
        <p className="auth-modal-text">{text}</p>
        {result === "paid" && <button className="auth-btn" onClick={startOver}>Submit another artist</button>}
        {result === "pending" && <button className="auth-btn" onClick={() => check(reference)}>Check again</button>}
        {result === "failed" && <button className="auth-btn" onClick={() => setResult(null)}>Try again</button>}
      </div>
    );
  } else if (!ready) {
    body = <p className="auth-modal-text">Loading…</p>;
  } else {
    body = (
      <>
        <StageHeader step={step} total={3} onBack={() => go(step - 1)} disabled={busy} />
        <div className="sp-saved" aria-live="polite">{saved ? "Draft saved" : ""}</div>
        {step === 0 && <PlanStep plan={plan} onPick={setPlan} onNext={() => go(1)} />}
        {step === 1 && <DetailsStep form={form} set={set} error={error} onNext={toPayment} />}
        {step === 2 && <PayStep plan={plan} form={form} busy={busy} error={error} onPay={pay} />}
      </>
    );
  }

  return (
    <div className="auth-page">
      <Navbar routes={routes} action={{ type: "internal", route: "/submit-spotlight", label: "Get Featured" }} />
      <main className="auth-main" style={{ justifyContent: "flex-start" }}>
        <div className="sp-flow">
          {body}
          {user && !result && mine.length > 0 && (
            <div className="sp-recent">
              <div className="sp-recent-title">Your submissions</div>
              {mine.map((s) => {
                const [label, color] = STATUS[s.status] || [s.status, "#555"];
                return (
                  <div key={s.id} className="sp-recent-row">
                    <span style={{ fontWeight: 600, color: "#111" }}>{s.artist_name}</span>
                    <span style={{ color, fontWeight: 700 }}>{label}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
