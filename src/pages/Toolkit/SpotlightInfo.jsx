import StepsPanel from "components/radr/StepsPanel";
import { PACKAGES } from "./spotlight-packages";

const low = PACKAGES[0].price;
const high = PACKAGES[PACKAGES.length - 1].price;

export const STEP_INFO = [
  { label: "Choose your package", text: `Blip, Spark or Headline, from $${low} to $${high}` },
  { label: "Choose your song", text: "Search Spotify or paste the track link" },
  { label: "Your details", text: "Your artist info and a short bio" },
  { label: "Review & pay", text: "Pay securely with Paystack" },
];

export const STEP_COUNT = STEP_INFO.length;

// The text for the "How it works" pop-up. SpotlightMasthead hands it to PageMasthead.
export function SpotlightHowItWorks() {
  return (
    <>
      <strong>Package</strong> — choose the one that fits.{" "}
      <strong>Song</strong> — search Spotify or paste your track link.{" "}
      <strong>Details</strong> — tell us about you. Your progress saves as you go.{" "}
      <strong>Pay</strong> — check out securely with Paystack. Once payment is confirmed, our team reviews your submission.
    </>
  );
}

export function SpotlightSidePanel({ step, done, user }) {
  return (
    <StepsPanel
      intro={`Complete all ${STEP_COUNT} steps to submit. Once payment is confirmed, our team reviews your Spotlight.`}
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
        <p className="rs-mini-text">Paid through Paystack. Prices are in USD and charged in Naira at today&apos;s rate. We never see or store your card details.</p>
      </div>
    </StepsPanel>
  );
}
