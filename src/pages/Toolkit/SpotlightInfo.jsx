import InfoNote from "components/radr/InfoNote";
import StepsPanel from "components/radr/StepsPanel";
import { PACKAGES } from "./spotlight-packages";

const low = PACKAGES[0].price;
const high = PACKAGES[PACKAGES.length - 1].price;

export const STEP_INFO = [
  { label: "Pick your package", text: `Blip, Sweep or Beacon, from $${low} to $${high}` },
  { label: "Your details", text: "Your artist info and the Spotify track to feature" },
  { label: "Review & pay", text: "Pay securely with Paystack" },
];

export function SpotlightHowItWorks() {
  return (
    <InfoNote>
      <strong>Pick</strong> — choose the package that fits.{" "}
      <strong>Details</strong> — tell us about you and your track. Your progress saves as you go.{" "}
      <strong>Pay</strong> — check out securely with Paystack. Once payment is confirmed, our team reviews your submission.
    </InfoNote>
  );
}

export function SpotlightSidePanel({ step, done, user }) {
  return (
    <StepsPanel
      intro="Complete all 3 steps to submit. Once payment is confirmed, our team reviews your Spotlight."
      steps={STEP_INFO}
      step={step}
      done={done}
      user={user}
    >
      <div className="rs-mini">
        <div className="rs-mini-title">Every package includes</div>
        <p className="rs-mini-text">A <strong>RADR Curated Playlist</strong> placement, plus the web, Instagram and YouTube features listed on each package.</p>
      </div>
      <div className="rs-mini">
        <div className="rs-mini-title">Payment</div>
        <p className="rs-mini-text">Paid through Paystack. Prices are in USD and charged in Naira at today's rate. We never see or store your card details.</p>
      </div>
    </StepsPanel>
  );
}
