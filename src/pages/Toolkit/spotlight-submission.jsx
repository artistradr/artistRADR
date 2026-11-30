import { useState, useEffect, useRef } from "react";
import { supabase } from "../../supabaseClient";
import { useSupabaseAuth } from "context/SupabaseAuthContext";
import { useAuthGate } from "context/AuthGateContext";
import PageShell from "components/radr/PageShell";
import SpotlightMasthead from "./SpotlightMasthead";
import { SpotlightHowItWorks, SpotlightSidePanel, STEP_COUNT } from "./SpotlightInfo";
import { PlanStep, DetailsStep, PayStep } from "./spotlight-steps";
import SongStep from "./spotlight-song";
import { spotifyUrl } from "../campaigns/spotifyTrack";
import {
  EMPTY, validate, validateSong, hasProgress, loadDraft, saveDraft,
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

const NARROW = { maxWidth: "260px", margin: "0 auto" };
const LAST = STEP_COUNT - 1; // steps: 0 package, 1 song, 2 details, 3 pay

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

  // The chosen song: a Spotify track, or (if search is down) a pasted track link.
  const pickTrack = (track) => setForm((p) => ({ ...p, track, featuredTrackUrl: spotifyUrl(track) || "" }));
  const acceptLink = (id) => setForm((p) => ({ ...p, track: null, featuredTrackUrl: `https://open.spotify.com/track/${id}` }));
  const clearSong = () => setForm((p) => ({ ...p, track: null, featuredTrackUrl: "" }));

  // Load the saved draft once the artist is signed in.
  useEffect(() => {
    if (!user) return undefined;
    let live = true;
    loadDraft().then((d) => {
      if (!live) return;
      const email = user.email || "";
      if (d) {
        setPlan(d.package);
        // A draft with no package can only resume at the first step.
        setStep(d.package ? Math.min(Math.max(d.step, 0), LAST) : 0);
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

  const toDetails = () => {
    const problem = validateSong(form);
    if (problem) { setError(problem); return; }
    go(2);
  };

  const toPayment = () => {
    const problem = validate(form);
    if (problem) { setError(problem); return; }
    go(3);
  };

  const pay = async () => {
    // A restored draft can land on this step with a gap, so check again before charging.
    if (!plan) { setStep(0); setError("Please pick a package first."); return; }
    const songProblem = validateSong(form);
    if (songProblem) { setStep(1); setError(songProblem); return; }
    const problem = validate(form);
    if (problem) { setStep(2); setError(problem); return; }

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
    await saveDraft(user.id, { plan, step: LAST, form, submissionId: id });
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

  // The package step has no wrapper card: the package cards sit straight on the page.
  const bare = !isGuest && !result && ready && step === 0;

  let card;
  if (isGuest) {
    card = (
      <div className="rs-center">
        <h2 className="rs-h2">Members only</h2>
        <p className="rs-p">Create a free RADR account or sign in to pick a package. Your progress is saved as you go.</p>
        <div style={{ display: "flex", flexDirection: "column", gap: "10px", maxWidth: "320px", margin: "0 auto" }}>
          <button type="button" className="rs-btn" onClick={() => openAuth("register")}>Create Free Account</button>
          <button type="button" className="rs-btn rs-btn--ghost" onClick={() => openAuth("signin")}>Sign In</button>
        </div>
      </div>
    );
  } else if (result) {
    const [title, text] = RESULTS[result] || RESULTS.pending;
    card = (
      <div className="rs-center">
        <h2 className="rs-h2">{title}</h2>
        <p className="rs-p">{text}</p>
        {result === "paid" && <button type="button" className="rs-btn rs-btn--ghost" style={NARROW} onClick={startOver}>Submit another artist</button>}
        {result === "pending" && <button type="button" className="rs-btn rs-btn--ghost" style={NARROW} onClick={() => check(reference)}>Check again</button>}
        {result === "failed" && <button type="button" className="rs-btn" style={NARROW} onClick={() => setResult(null)}>Try again</button>}
      </div>
    );
  } else if (!ready) {
    card = <p className="rs-p" style={{ margin: 0 }}>Loading…</p>;
  } else {
    card = (
      <>
        <div className="rs-backbar">
          {step > 0 ? (
            <button type="button" className="rs-back" onClick={() => go(step - 1)} disabled={busy} aria-label="Back">←</button>
          ) : (
            <span className="rs-back rs-back--empty" aria-hidden="true" />
          )}
          <span className="rs-saved" aria-live="polite">{saved ? "Draft saved" : ""}</span>
        </div>
        {step === 0 && <PlanStep plan={plan} onPick={setPlan} onNext={() => go(1)} />}
        {step === 1 && <SongStep form={form} onPick={pickTrack} onLink={acceptLink} onClear={clearSong} error={error} onNext={toDetails} />}
        {step === 2 && <DetailsStep form={form} set={set} error={error} onNext={toPayment} />}
        {step === 3 && <PayStep plan={plan} form={form} busy={busy} error={error} onPay={pay} />}
      </>
    );
  }

  return (
    <PageShell navAction={{ type: "internal", route: "/submit-spotlight", label: "Get Featured" }}>
      <SpotlightMasthead step={step} total={STEP_COUNT} done={result === "paid"} />

      <div className="rs-wrap rs-body">
        <div>
          <SpotlightHowItWorks />
          <div className={bare ? undefined : "rs-card"}>{card}</div>
        </div>

        <div>
          <SpotlightSidePanel step={step} done={result === "paid"} user={user} />
          {user && mine.length > 0 && (
            <div className="rs-card rs-card--tight rs-card--stacked">
              <div className="rs-panel-title">Your submissions</div>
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
    </PageShell>
  );
}
