import PageMasthead from "components/radr/PageMasthead";
import { STEPS } from "./steps";
import HowItWorks from "./HowItWorks";

export default function Masthead({ lockStyle, allUnlocked, currentStep, progressPct }) {
  return (
    <PageMasthead
      style={lockStyle}
      eyebrow="Artist RADR · Playlist Submission"
      title={<>Get Your Music<br />On RADR Playlists</>}
      description="RADR curates playlists for emerging and independent artists. Complete 3 steps to unlock the submission form."
      step={Math.min(currentStep, STEPS.length - 1)}
      total={STEPS.length}
      done={allUnlocked}
      pct={progressPct}
      howItWorks={<HowItWorks />}
    />
  );
}
