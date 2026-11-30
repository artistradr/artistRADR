import PageMasthead from "components/radr/PageMasthead";
import { PACKAGES } from "./spotlight-packages";
import { SpotlightHowItWorks } from "./SpotlightInfo";

export default function SpotlightMasthead({ step, total, done }) {
  const pct = done ? 100 : Math.round((step / total) * 100);
  const low = PACKAGES[0].price;
  const high = PACKAGES[PACKAGES.length - 1].price;

  return (
    <PageMasthead
      eyebrow="Artist RADR · Spotlight"
      title={<>Get Your<br />RADR Spotlight</>}
      description={`Packages from $${low} to $${high}, each with a RADR Curated Playlist placement. Complete ${total} steps to submit.`}
      step={step}
      total={total}
      done={done}
      pct={pct}
      howItWorks={<SpotlightHowItWorks />}
    />
  );
}
