// src/studio/pages/Top10Generator.jsx
// Weekly Top 10 artwork. Design C is locked: header + track 1 from A, rows 2-10 + footer from B.
// Drawing code lives in top10Draw.js; layout and phone styles live in artwork.css.
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "../../supabaseClient";
import { W, H, f, blank, todayLabel, loadImg, bigCover, draw } from "./top10Draw";
import "@fontsource/montserrat/600.css";
import "@fontsource/montserrat/800.css";
import "@fontsource/montserrat/900.css";
import "./artwork.css";

const isPhone = () => typeof window !== "undefined" && window.matchMedia("(max-width: 900px)").matches;
const EXPORT_BLOCKED = "A cover image blocked the export. Upload that cover instead of using a URL.";

export default function Top10Generator() {
  const canvasRef = useRef(null);
  const lightRef = useRef(null);
  const previewRef = useRef(null);
  const [logo, setLogo] = useState(null);
  const [tracks, setTracks] = useState(blank);
  const [titleLine, setTitleLine] = useState("THIS WEEK");
  const [date, setDate] = useState(todayLabel());
  const [json, setJson] = useState("");
  const [msg, setMsg] = useState("");
  const [fontsReady, setFontsReady] = useState(false);
  const [playlists, setPlaylists] = useState([]);
  const [playlistId, setPlaylistId] = useState("");
  const [loading, setLoading] = useState(false);
  const [approved, setApproved] = useState(false);
  const [preset, setPreset] = useState("THIS WEEK");
  const [headerLabel, setHeaderLabel] = useState("ARTIST RADR");
  const [saving, setSaving] = useState(false);
  const [view, setView] = useState("dark"); // phones show one preview at a time
  const [tracksOpen, setTracksOpen] = useState(() => !isPhone());

  useEffect(() => {
    Promise.all([
      document.fonts.load(f(900, 40)),
      document.fonts.load(f(800, 20)),
      document.fonts.load(f(600, 20)),
    ]).catch(() => {}).then(() => setFontsReady(true));
  }, []);

  useEffect(() => {
    supabase
      .from("radr_playlists")
      .select("id, title")
      .eq("is_archived", false)
      .order("title")
      .then(({ data, error }) => {
        if (error) setMsg(`Could not load playlists: ${error.message}`);
        else setPlaylists(data ?? []);
      });
  }, []);

  // Redraw shortly after the last change, so typing on a phone is not held up by two 1080x1350 redraws per key.
  useEffect(() => {
    if (!fontsReady) return undefined;
    const t = setTimeout(() => {
      const dark = canvasRef.current, light = lightRef.current;
      if (dark) draw(dark.getContext("2d"), tracks, titleLine, date, false, logo, headerLabel);
      if (light) draw(light.getContext("2d"), tracks, titleLine, date, true, logo, headerLabel);
    }, 120);
    return () => clearTimeout(t);
  }, [tracks, titleLine, date, fontsReady, logo, headerLabel]);

  useEffect(() => { loadImg("/radr-logo.png").then(setLogo); }, []);

  const edit = (fn) => { setApproved(false); fn(); };
  const patch = (i, p) => edit(() => setTracks((t) => t.map((x, n) => (n === i ? { ...x, ...p } : x))));

  const setCoverUrl = async (i, url) => {
    const img = await loadImg(url);
    patch(i, { cover: url, img });
    setMsg(url && !img ? `Cover ${i + 1} could not load. Upload the image instead.` : "");
  };
  const setCoverFile = async (i, file) => {
    if (!file) return;
    patch(i, { cover: file.name, img: await loadImg(URL.createObjectURL(file)) });
  };

  const loadPlaylist = useCallback(async (id) => {
    if (!id) return;
    setLoading(true); setMsg("");
    const { data, error } = await supabase.functions.invoke("studio-spotify", {
      body: { action: "playlist_tracks", playlist_id: id },
    });
    if (error) {
      let m = error.message;
      try { m = (await error.context.json()).error || m; } catch { /* keep default */ }
      setMsg(`Could not load tracks: ${m}`);
      setLoading(false);
      return;
    }
    const list = (data?.tracks ?? []).slice(0, 10);
    const next = blank();
    await Promise.all(
      list.map(async (t, i) => {
        next[i] = {
          title: t.name || "",
          artist: (t.artists || []).join(", "),
          cover: bigCover(t.image) || "",
          img: await loadImg(bigCover(t.image)),
        };
      })
    );
    setApproved(false);
    setTracks(next);
    setLoading(false);
    if (list.length < 10) setMsg(`This playlist has only ${list.length} tracks. Add more or fill the rest by hand.`);
  }, []);

  // One click: clear everything, set the title line and today's date, load the playlist's top 10.
  const createTop10 = async () => {
    if (!playlistId) { setMsg("Pick a playlist first."); return; }
    setApproved(false);
    setTracks(blank());
    setTitleLine(preset);
    setDate(todayLabel());
    await loadPlaylist(playlistId);
    // On a phone the preview is far below the form, so take the person to it.
    if (isPhone()) previewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const pickPlaylist = (id) => {
    setPlaylistId(id);
    const name = playlists.find((p) => p.id === id)?.title || "";
    setHeaderLabel(name || "ARTIST RADR");
    if (name.toLowerCase().includes("spotlight")) setPreset("RADR SPOTLIGHT");
  };

  const clearAll = () => {
    setApproved(false); setTracks(blank()); setTitleLine("THIS WEEK"); setDate(todayLabel());
    setPlaylistId(""); setPreset("THIS WEEK"); setHeaderLabel("ARTIST RADR"); setJson(""); setMsg("");
  };

  const loadJson = async () => {
    try {
      const a = JSON.parse(json);
      const next = blank();
      for (let i = 0; i < 10 && i < a.length; i++) {
        next[i] = { title: a[i].title || "", artist: a[i].artist || "", cover: a[i].cover || "", img: await loadImg(a[i].cover) };
      }
      setApproved(false); setTracks(next); setMsg("");
    } catch { setMsg("That JSON could not be read."); }
  };

  const blobOf = (ref) => new Promise((res) => ref.current.toBlob(res, "image/png"));

  // Only runs after Approve. Stores both PNGs privately and logs one row.
  const saveToLibrary = async () => {
    if (!approved) return;
    setSaving(true); setMsg("");
    try {
      const [dark, light] = await Promise.all([blobOf(canvasRef), blobOf(lightRef)]);
      if (!dark || !light) throw new Error(EXPORT_BLOCKED);
      const { data: u } = await supabase.auth.getUser();
      const stamp = Date.now();
      const darkPath = `top10/${stamp}-dark.png`, lightPath = `top10/${stamp}-light.png`;
      const up1 = await supabase.storage.from("studio-artwork").upload(darkPath, dark, { contentType: "image/png" });
      if (up1.error) throw up1.error;
      const up2 = await supabase.storage.from("studio-artwork").upload(lightPath, light, { contentType: "image/png" });
      if (up2.error) throw up2.error;
      const { error } = await supabase.from("top10_artworks").insert({
        playlist_id: playlistId || null,
        header_label: headerLabel,
        title_line: titleLine,
        date_label: date,
        tracks: tracks.map(({ title, artist, cover }) => ({ title, artist, cover })),
        dark_path: darkPath,
        light_path: lightPath,
        approved_by: u?.user?.id ?? null,
      });
      if (error) throw error;
      setMsg("Saved to library.");
    } catch (e) {
      setMsg(`Could not save: ${e.message || e}`);
    }
    setSaving(false);
  };

  // On a phone this opens the share sheet (choose "Save Image" to put it in Photos).
  // Everywhere else, or if sharing is not available, it downloads the PNG.
  const download = (ref, suffix) => {
    try {
      ref.current.toBlob(async (b) => {
        if (!b) { setMsg(EXPORT_BLOCKED); return; }
        const name = `radr-top10-${suffix}-${Date.now()}.png`;
        const file = new File([b], name, { type: "image/png" });
        if (isPhone() && navigator.canShare?.({ files: [file] })) {
          try { await navigator.share({ files: [file] }); return; }
          catch (e) { if (e?.name === "AbortError") return; /* anything else: fall back to a download */ }
        }
        const a = document.createElement("a");
        a.href = URL.createObjectURL(b);
        a.download = name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      }, "image/png");
    } catch { setMsg(EXPORT_BLOCKED); }
  };

  return (
    <>
      <h1 className="rs-h1">Top 10 Generator</h1>
      <p className="rs-sub">Pick a playlist or fill the 10 tracks, check the preview, approve it, then download the 1080×1350 image. Nothing is posted automatically.</p>

      <div className="t10">
        <div className="t10-form">
          <div className="t10-grid2 t10-stack">
            <select className="t10-in" value={playlistId} onChange={(e) => pickPlaylist(e.target.value)} aria-label="Playlist">
              <option value="">Pick a playlist…</option>
              {playlists.map((p) => <option key={p.id} value={p.id} style={{ color: "#000" }}>{p.title}</option>)}
            </select>
            <select className="t10-in" value={preset} onChange={(e) => setPreset(e.target.value)} aria-label="Title line preset">
              {["THIS WEEK", "THIS MONTH", "RADR SPOTLIGHT", "RADR PICKS"].map((v) => (
                <option key={v} value={v} style={{ color: "#000" }}>{v}</option>
              ))}
            </select>
          </div>
          <div className="t10-actions">
            <button type="button" className="rs-signout t10-primary" onClick={createTop10} disabled={loading || !playlistId}>
              {loading ? "Creating…" : "Create Top 10"}
            </button>
            <button type="button" className="rs-signout" onClick={clearAll} disabled={loading}>Clear</button>
          </div>
          {msg && <p className="t10-msg" role="status">{msg}</p>}

          <input className="t10-in t10-block" value={headerLabel} onChange={(e) => edit(() => setHeaderLabel(e.target.value))} placeholder="Header tag (defaults to the playlist name)" aria-label="Header tag" />
          <div className="t10-grid2">
            <input className="t10-in" value={titleLine} onChange={(e) => edit(() => setTitleLine(e.target.value))} placeholder="Title line" aria-label="Title line" />
            <input className="t10-in" value={date} onChange={(e) => edit(() => setDate(e.target.value))} placeholder="Date" aria-label="Date" />
          </div>

          <details className="t10-tracks" open={tracksOpen} onToggle={(e) => setTracksOpen(e.currentTarget.open)}>
            <summary>Edit the 10 tracks</summary>
            {tracks.map((t, i) => (
              <div key={`${i}-${t.cover}`} className="t10-row">
                <b className="t10-n">{i + 1}</b>
                <input className="t10-in t10-title" value={t.title} onChange={(e) => patch(i, { title: e.target.value })} placeholder="Title" aria-label={`Track ${i + 1} title`} autoCapitalize="words" />
                <input className="t10-in t10-artist" value={t.artist} onChange={(e) => patch(i, { artist: e.target.value })} placeholder="Artist" aria-label={`Track ${i + 1} artist`} autoCapitalize="words" />
                <input className="t10-in t10-cover" defaultValue={t.cover} onBlur={(e) => e.target.value !== t.cover && setCoverUrl(i, e.target.value)} placeholder="Cover URL" aria-label={`Track ${i + 1} cover URL`} inputMode="url" autoCapitalize="off" autoCorrect="off" />
                <label className="t10-in t10-file">
                  Cover
                  <input type="file" accept="image/*" hidden onChange={(e) => setCoverFile(i, e.target.files[0])} />
                </label>
              </div>
            ))}
          </details>

          <details className="t10-tracks">
            <summary>Or paste JSON</summary>
            <textarea className="t10-in t10-json" value={json} onChange={(e) => setJson(e.target.value)}
              placeholder='[{"title":"","artist":"","cover":"https://..."}]' aria-label="Tracks as JSON" />
            <button type="button" className="rs-signout" onClick={loadJson}>Load JSON</button>
          </details>
        </div>

        <div className="t10-preview" ref={previewRef}>
          <div className="t10-tabs" role="group" aria-label="Preview">
            <button type="button" className={`rs-signout${view === "dark" ? " on" : ""}`} onClick={() => setView("dark")} aria-pressed={view === "dark"}>Dark</button>
            <button type="button" className={`rs-signout${view === "light" ? " on" : ""}`} onClick={() => setView("light")} aria-pressed={view === "light"}>Light</button>
          </div>
          <div className={`t10-pane${view === "light" ? " t10-pane--off" : ""}`}>
            <p className="t10-label">Dark</p>
            <canvas ref={canvasRef} width={W} height={H} className="t10-canvas" />
          </div>
          <div className={`t10-pane${view === "dark" ? " t10-pane--off" : ""}`}>
            <p className="t10-label">Light</p>
            <canvas ref={lightRef} width={W} height={H} className="t10-canvas" />
          </div>

          <div className="t10-bar">
            <button type="button" className="rs-signout t10-primary" onClick={() => setApproved(true)} disabled={approved}>
              {approved ? "Approved ✓" : "Approve"}
            </button>
            <button type="button" className="rs-signout" onClick={() => download(canvasRef, "dark")} disabled={!approved}>Download Dark</button>
            <button type="button" className="rs-signout" onClick={() => download(lightRef, "light")} disabled={!approved}>Download Light</button>
            <button type="button" className="rs-signout" onClick={saveToLibrary} disabled={!approved || saving}>
              {saving ? "Saving…" : "Save to library"}
            </button>
          </div>
          {!approved && <p className="t10-hint">Approve the preview to enable download. Any edit resets approval.</p>}
          <p className="t10-hint t10-hint--phone">On a phone, Download opens the share sheet. Choose Save Image to put it in Photos.</p>
        </div>
      </div>
    </>
  );
}
