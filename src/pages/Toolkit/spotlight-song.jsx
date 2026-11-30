import { useEffect, useState } from "react";
import Button from "components/radr/Button";
import { artistNames, duration, safeArtwork, searchTracks, spotifyUrl } from "../campaigns/spotifyTrack";
import { ErrorBox } from "./spotlight-steps";
import "./spotlight-song.css";

// Same lookup the campaign flow uses: a song name, or a pasted Spotify track link.
const LINK_RE = /(?:open\.spotify\.com\/(?:intl-[a-z-]+\/)?track\/|spotify:track:)([A-Za-z0-9]{22})/;
const NO_RESULT = { query: "", tracks: [], failed: false };

function Art({ track }) {
  const src = safeArtwork(track);
  return src ? <img className="sp-art" src={src} alt="" /> : <span className="sp-art sp-art--empty" />;
}

function Chosen({ track, url, onChange }) {
  const link = track ? spotifyUrl(track) : null;
  const facts = track ? [track.album, track.release_date && `Released ${track.release_date}`, duration(track.duration_ms)] : [];
  return (
    <div className="sp-selected">
      <Art track={track} />
      <div className="sp-result-text">
        <div className="sp-selected-name">{track ? track.name : "Spotify link added"}</div>
        <div className="sp-result-hint">{track ? artistNames(track) : url}</div>
        {facts.some(Boolean) && <div className="sp-result-hint">{facts.filter(Boolean).join(" · ")}</div>}
        <div className="sp-selected-actions">
          {link && <a href={link} target="_blank" rel="noopener noreferrer">Open on Spotify</a>}
          <button type="button" className="sp-linkbtn" onClick={onChange}>Change song</button>
        </div>
      </div>
    </div>
  );
}

// Step 2: search Spotify or paste a link, then pick the song.
export default function SongStep({ form, onPick, onLink, onClear, error, onNext }) {
  const [text, setText] = useState("");
  const [result, setResult] = useState(NO_RESULT);
  const chosen = Boolean(form.track || form.featuredTrackUrl);
  const query = text.trim();
  const active = !chosen && query.length >= 2;

  useEffect(() => {
    if (!active) return undefined;
    let cancelled = false;
    // Wait for a pause in typing, and ignore answers to older searches.
    const timer = setTimeout(() => {
      searchTracks(query)
        .then((tracks) => !cancelled && setResult({ query, tracks, failed: false }))
        .catch(() => !cancelled && setResult({ query, tracks: [], failed: true }));
    }, 400);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [query, active]);

  const current = result.query === query;
  const pastedId = query.match(LINK_RE)?.[1];
  let message = "Tip: paste a Spotify link to find the exact track.";
  if (active && !current) message = "Searching Spotify…";
  else if (active && result.failed) message = "Spotify search isn't available right now.";
  else if (active && !result.tracks.length) message = "No match on Spotify. Check the spelling or paste the track link.";

  return (
    <div className="rs-stage">
      <h2 className="rs-h2">Choose your song</h2>
      <p className="rs-p">Search for the track you want featured, or paste its Spotify link.</p>

      {chosen ? (
        <Chosen track={form.track} url={form.featuredTrackUrl} onChange={() => { setText(""); setResult(NO_RESULT); onClear(); }} />
      ) : (
        <div className="rs-field">
          <label className="rs-label" htmlFor="sp-song">Song</label>
          <input
            id="sp-song"
            className="rs-input"
            type="search"
            autoComplete="off"
            placeholder="Search a song name or paste a Spotify link"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
            autoFocus
          />
          <span className="rs-hint" aria-live="polite">{message}</span>

          {active && current && result.failed && pastedId && (
            <button type="button" className="sp-linkbtn sp-linkbtn--block" onClick={() => onLink(pastedId)}>Use this link anyway</button>
          )}

          {active && current && result.tracks.length > 0 && (
            <ul className="sp-results">
              {result.tracks.map((track) => (
                <li key={track.spotify_id}>
                  <button type="button" className="sp-result" onClick={() => onPick(track)}>
                    <Art track={track} />
                    <span className="sp-result-text">
                      <span className="sp-result-name">{track.name}</span>
                      <span className="sp-result-hint">
                        {artistNames(track)}{track.release_date && ` · ${track.release_date.slice(0, 4)}`}
                      </span>
                    </span>
                    <span className="sp-result-pick">Select</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <ErrorBox error={error} />
      <Button onClick={onNext} disabled={!chosen}>Continue</Button>
    </div>
  );
}
