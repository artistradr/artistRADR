import StepsPanel from "components/radr/StepsPanel";
import { STEPS } from "./steps";

const MODE_TEXT = {
  "oauth-follow": "Follows performed automatically via OAuth",
  "honor":        "Self-confirmed — click link, check the box",
  "oauth-check":  "Subscribe manually, then verify via Google OAuth",
};

const PANEL_STEPS = STEPS.map((s) => ({
  label: s.label, text: MODE_TEXT[s.mode], Icon: s.Icon, color: s.color, colorDim: s.colorDim,
}));

export default function SidePanel({ currentStep, stepComplete, user }) {
  return (
    <StepsPanel
      sticky
      intro="Complete all 3 steps to unlock the form. Our A&R team reviews every track personally."
      steps={PANEL_STEPS}
      step={currentStep}
      isDone={stepComplete}
      user={user}
    >
      <div className="rs-mini">
        <div className="rs-mini-title">Review timeline</div>
        <p className="rs-mini-text">Our team reviews within <strong>5–7 business days</strong>. You'll hear back via email regardless of outcome.</p>
      </div>
      <div className="rs-mini">
        <div className="rs-mini-title">Privacy</div>
        <p className="rs-mini-text">
          Spotify OAuth follows on your behalf. YouTube OAuth only reads your subscription status. We never see passwords, store tokens, or post on your behalf.
        </p>
      </div>
    </StepsPanel>
  );
}
