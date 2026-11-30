import InfoNote from "components/radr/InfoNote";

export default function HowItWorks() {
  return (
    <InfoNote>
      <strong>Spotify</strong> — one click follows everything automatically via OAuth.{" "}
      <strong>Instagram</strong> — follow manually, confirm with a checkbox.{" "}
      <strong>YouTube</strong> — subscribe on YouTube first, then verify via Google OAuth. Once all 3 are done, the submission form unlocks.
    </InfoNote>
  );
}
