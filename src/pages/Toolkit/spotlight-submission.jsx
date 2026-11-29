import { useState, useEffect, useRef } from "react";
import { supabase } from "../../supabaseClient";
import { useSupabaseAuth } from "context/SupabaseAuthContext";
import { useAuthGate } from "context/AuthGateContext";
import Navbar from "layouts/Navbar";
import Footer from "layouts/Footer";
import routes from "routes";
import StageHeader from "pages/Auth/StageHeader";
import "pages/Auth/AuthLayout.css"; // step dots and back arrow (the sign-up step style)
import { PACKAGES } from "./spotlight-packages";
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

  let card;
  if (isGuest) {
    card = (
      <div className="sp-center">
        <div className="sp-step-title">Members only</div>
        <p className="sp-step-text">Create a free RADR account or sign in to pick a package. Your progress is saved as you go.</p>
        <div style={{ display: "flex", flexDirection: "column", gap: "10px", maxWidth: "320px", margin: "0 auto" }}>
          <button className="sp-btn" onClick={() => openAuth("register")}>Create Free Account</button>
          <button className="sp-btn ghost" onClick={() => openAuth("signin")}>Sign In</button>
        </div>
      </div>
    );
  } else if (result) {
    const [title, text] = RESULTS[result] || RESULTS.pending;
    card = (
      <div className="sp-center">
        <div className="sp-step-title">{title}</div>
        <p className="sp-step-text">{text}</p>
        {result === "paid" && <button className="sp-btn ghost" style={{ maxWidth: "260px" }} onClick={startOver}>Submit another artist</button>}
        {result === "pending" && <button className="sp-btn ghost" style={{ maxWidth: "260px" }} onClick={() => check(reference)}>Check again</button>}
        {result === "failed" && <button className="sp-btn" style={{ maxWidth: "260px" }} onClick={() => setResult(null)}>Try again</button>}
      </div>
    );
  } else if (!ready) {
    card = <p className="sp-step-text" style={{ margin: 0 }}>Loading…</p>;
  } else {
    card = (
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
    <div className="sp-page">
      <Navbar routes={routes} action={{ type: "internal", route: "/submit-spotlight", label: "Get Featured" }} />

      <div className="sp-wrap" style={{ paddingTop: "110px" }}>
        <div style={{ borderBottom: "0.5px solid rgba(0,0,0,0.1)", paddingBottom: "28px", marginBottom: "40px" }}>
          <div style={{ fontSize: "10px", fontWeight: 600, letterSpacing: "3px", textTransform: "uppercase", color: "#D94F2B", marginBottom: "8px" }}>
            Artist RADR · Spotlight
          </div>
          <h1 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(2.2rem,6vw,4.2rem)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "2px", lineHeight: 1, color: "#111", margin: "0 0 14px" }}>
            Get Your<br />RADR Spotlight
          </h1>
          <p style={{ fontSize: "14px", color: "#888", fontWeight: 300, lineHeight: 1.7, margin: 0, maxWidth: "560px" }}>
            Pick a package, from a ${PACKAGES[0].price} Blip to the full ${PACKAGES[PACKAGES.length - 1].price} Beacon. Every package includes a RADR Curated Playlist placement.
          </p>
        </div>
      </div>

      <div className="sp-wrap sp-body">
        <div className="sp-card">{card}</div>

        <div>
          <div className="sp-card" style={{ padding: "24px", marginBottom: "16px" }}>
            <div className="sp-side-title">What happens next</div>
            <p className="sp-side-text">Pick a package, add your details and pay securely. Your progress is saved as you go. Once payment is confirmed, our team reviews your submission and replies by email.</p>
          </div>
          {user && mine.length > 0 && (
            <div className="sp-card" style={{ padding: "24px" }}>
              <div className="sp-side-title">Your submissions</div>
              {mine.map((s) => {
                const [label, color] = STATUS[s.status] || [s.status, "#555"];
                return (
                  <div key={s.id} style={{ display: "flex", justifyContent: "space-between", gap: "12px", padding: "10px 0", borderTop: "0.5px solid rgba(0,0,0,0.06)", fontSize: "13px" }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ color: "#111", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.artist_name}</div>
                      <div style={{ color: "#aaa", fontSize: "11px" }}>{new Date(s.submitted_at).toLocaleDateString()}</div>
                    </div>
                    <span style={{ color, fontSize: "11px", fontWeight: 700, whiteSpace: "nowrap" }}>{label}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <Footer />
    </div>
  );
}
