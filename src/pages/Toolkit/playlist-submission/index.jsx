import { useSupabaseAuth } from "context/SupabaseAuthContext";
import PageShell from "components/radr/PageShell";
import AuthOverlay from "components/radr/AuthOverlay";
import usePlaylistSubmission from "./usePlaylistSubmission";
import { STEPS } from "./steps";
import { PAGE_CSS } from "./styles";
import Masthead from "./Masthead";
import UnlockedCard from "./UnlockedCard";
import StepCard from "./StepCard";
import OptionalFollows from "./OptionalFollows";
import SidePanel from "./SidePanel";

// Shown over the page while the visitor is signed out (same panel as every other RADR gate).
const GATE = {
  title: "Playlist Submission",
  description: "Create a free RADR account or sign in to submit your track for playlist consideration.",
  benefits: [
    "Submit tracks to RADR curated playlists",
    "Follow our playlists and tick them off as you go",
    "YouTube subscription verified with Google",
    "Free, no credit card needed",
  ],
};

export default function PlaylistSubmissionPage() {
  const { user, loading: authLoading } = useSupabaseAuth();
  const flow = usePlaylistSubmission(user);

  const isLocked = !authLoading && !user;
  const lockStyle = {
    filter: isLocked ? "blur(2px)" : "none",
    pointerEvents: isLocked ? "none" : "auto",
    userSelect: isLocked ? "none" : "auto",
    transition: "filter 300ms",
  };

  return (
    <>
      <style>{PAGE_CSS}</style>
      <PageShell
        navAction={{ type: "internal", route: "/submit-track", label: "Submit Track" }}
        overlay={isLocked && <AuthOverlay config={GATE} />}
      >
        <Masthead lockStyle={lockStyle} allUnlocked={flow.allUnlocked} currentStep={flow.currentStep} progressPct={flow.progressPct} />

        <div className="rs-wrap rs-body" style={lockStyle}>
          <div>
            {flow.allUnlocked && (
              <UnlockedCard onSubmit={flow.handleSubmit} submitting={flow.submitting} submitted={flow.submitted} />
            )}
            {!flow.allUnlocked && STEPS.map((step, idx) => (
              <StepCard key={step.id} step={step} idx={idx} flow={flow} />
            ))}
            <OptionalFollows optChecked={flow.optChecked} setOptChecked={flow.setOptChecked} />
          </div>
          <SidePanel currentStep={flow.currentStep} stepComplete={flow.stepComplete} user={user} />
        </div>
      </PageShell>
    </>
  );
}
