// src/studio/pages/top10Draw.js
// Canvas drawing for the weekly Top 10 artwork (design C: header + track 1 from A, rows 2-10 + footer from B).
// Kept apart from Top10Generator.jsx so the page file stays small.

export const W = 1080;
export const H = 1350;
const O = "#FF5A1F";
const K = "#0B0B0B";

export const f = (w, s, extra = "") => `${extra}${w} ${s}px Montserrat, sans-serif`;

export const blank = () =>
  Array.from({ length: 10 }, (_, i) => ({ title: `Track title ${i + 1}`, artist: "Artist name", cover: "", img: null }));

export function todayLabel() {
  const d = new Date();
  return `${d.getDate()} ${d.toLocaleString("en", { month: "long" })} ${String(d.getFullYear()).slice(2)}`.toUpperCase();
}

export function loadImg(src) {
  return new Promise((res) => {
    if (!src) return res(null);
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = () => res(i);
    i.onerror = () => res(null);
    i.src = src;
  });
}

// Spotify cover URLs end in a size code: 4851 = 64px, 1e02 = 300px, b273 = 640px. Use 640.
export function bigCover(url) {
  return url ? url.replace(/ab67616d0000(4851|1e02)/, "ab67616d0000b273") : url;
}

export function draw(ctx, T, titleLine, date, invert = false, logo = null, headerLabel = "") {
  const bg = invert ? "#FFFFFF" : K, fg = invert ? "#0B0B0B" : "#fff";
  const rowBg = invert ? "#F0F0F0" : "#181818", sub = invert ? "#666666" : "#A8A8A8";
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  const ls = (px) => { if ("letterSpacing" in ctx) ctx.letterSpacing = px + "px"; };
  const fit = (t, w, s, min, maxW) => {
    while (s > min) { ctx.font = f(w, s); if (ctx.measureText(t).width <= maxW) break; s -= 1; }
    return s;
  };
  const txt = (t, x, y, w, s, col, align = "left", maxW, min = 14) => {
    ls(0); ctx.fillStyle = col; ctx.textAlign = align; ctx.textBaseline = "alphabetic";
    ctx.font = f(w, maxW ? fit(t, w, s, min, maxW) : s);
    ctx.fillText(t, x, y);
  };
  const cover = (img, x, y, s, label) => {
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, s, s); ctx.clip();
    if (img) {
      const r = Math.max(s / img.width, s / img.height), w = img.width * r, h = img.height * r;
      ctx.drawImage(img, x + (s - w) / 2, y + (s - h) / 2, w, h);
    } else {
      ctx.fillStyle = "#C9C9C9"; ctx.fillRect(x, y, s, s);
      if (label) txt(label, x + s / 2, y + s / 2 + 6, 800, 18, "#555", "center");
    }
    ctx.restore();
  };

  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  // header
  const label = (headerLabel || "ARTIST RADR").toUpperCase();
  const lsz = fit(label, 900, 24, 12, 500);
  ctx.font = f(900, lsz);
  const bw = Math.max(200, ctx.measureText(label).width + 48);
  ctx.fillStyle = O; ctx.fillRect(56, 44, bw, 48);
  txt(label, 56 + bw / 2, 78, 900, lsz, "#fff", "center");
  ls(-2); ctx.font = f(900, 118); ctx.fillStyle = fg; ctx.textAlign = "left"; ctx.fillText("TOP 10", 50, 206);
  txt(titleLine.toUpperCase(), W - 56, 150, 800, 26, O, "right", 380, 16);
  txt(date.toUpperCase(), W - 56, 190, 800, 26, fg, "right", 380, 16);
  // track 1
  const y1 = 252;
  cover(T[0].img, 56, y1, 230, "COVER #1");
  ctx.fillStyle = O; ctx.fillRect(306, y1, W - 56 - 306, 230);
  // "01" and the title share one line; the artist sits underneath.
  txt("01", 334, y1 + 124, 900, 76, "#fff");
  ctx.font = f(900, 76);
  const numW = ctx.measureText("01").width;
  const tx = 334 + numW + 22;
  txt(T[0].title.toUpperCase(), tx, y1 + 124, 900, 60, "#fff", "left", W - 56 - tx - 24, 22);
  txt(T[0].artist, 334, y1 + 176, 600, 32, "#fff", "left", W - 56 - 334 - 28, 16);
  // rows 2-10
  let y = y1 + 230 + 28;
  for (let i = 1; i < 10; i++) {
    ctx.fillStyle = rowBg; ctx.fillRect(56, y, W - 112, 72);
    txt(String(i + 1).padStart(2, "0"), 95, y + 49, 900, 36, O, "center");
    cover(T[i].img, 154, y, 72, "");
    txt(T[i].title, 246, y + 34, 800, 28, fg, "left", W - 56 - 246 - 20, 16);
    txt(T[i].artist, 246, y + 60, 600, 20, sub, "left", W - 56 - 246 - 20, 13);
    y += 80;
  }
  // footer
  const fy = H - 84;
  ctx.fillStyle = O; ctx.fillRect(0, fy, W, 84);
  // RADR logo, bottom left, no box: transparent PNG with a thin white outline so it stands out on orange
  if (logo) {
    const lh = 44, lw = lh * (logo.width / logo.height), lx = 56, ly = fy + (84 - lh) / 2;
    const sil = document.createElement("canvas");
    sil.width = logo.width; sil.height = logo.height;
    const sc = sil.getContext("2d");
    sc.drawImage(logo, 0, 0);
    sc.globalCompositeOperation = "source-in";
    sc.fillStyle = "#fff"; sc.fillRect(0, 0, sil.width, sil.height);
    const o = 3;
    for (const [dx, dy] of [[-o, 0], [o, 0], [0, -o], [0, o], [-o, -o], [o, -o], [-o, o], [o, o]]) {
      ctx.drawImage(sil, lx + dx, ly + dy, lw, lh);
    }
    ctx.drawImage(logo, lx, ly, lw, lh);
  }
  txt("#RADRTOP10", W - 56, fy + 51, 800, 22, "#fff", "right");
}
