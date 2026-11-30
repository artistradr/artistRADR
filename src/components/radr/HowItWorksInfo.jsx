import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";

// The reusable "How it works" help: a small info icon that opens a pop-up.
//   Mouse: opens on hover. Touch: tap. Keyboard: Enter or Space. Esc or an outside click closes it.
// Pages do not use this directly. Give PageMasthead a howItWorks prop and the icon appears
// beside the percentage. Put **bold** lead words in <strong>.
export default function HowItWorksInfo({ title = "How it works", children }) {
  const [hover, setHover] = useState(false);
  const [pinned, setPinned] = useState(false);
  const root = useRef(null);
  const pop = useRef(null);
  const id = useId();
  const open = hover || pinned;

  useEffect(() => {
    if (!open) return undefined;
    const close = () => { setHover(false); setPinned(false); };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    const onDown = (e) => { if (root.current && !root.current.contains(e.target)) close(); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  // Keep the pop-up on screen on narrow phones: nudge it sideways if it would be cut off.
  useLayoutEffect(() => {
    const el = pop.current;
    if (!open || !el) return;
    el.style.transform = "";
    const r = el.getBoundingClientRect();
    const pad = 12;
    let dx = 0;
    if (r.left < pad) dx = pad - r.left;
    else if (r.right > window.innerWidth - pad) dx = window.innerWidth - pad - r.right;
    if (dx) el.style.transform = `translateX(${dx}px)`;
  }, [open]);

  const onMouse = (value) => (e) => { if (e.pointerType === "mouse") setHover(value); };

  const toggle = () => {
    if (pinned) { setPinned(false); setHover(false); } else { setPinned(true); }
  };

  return (
    <span className="rs-hiw" ref={root} onPointerEnter={onMouse(true)} onPointerLeave={onMouse(false)}>
      <button
        type="button"
        className="rs-hiw-btn"
        aria-label={title}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={toggle}
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10" /><line x1="12" y1="11" x2="12" y2="16.5" /><line x1="12" y1="7.5" x2="12.01" y2="7.5" />
        </svg>
      </button>
      {open && (
        <div className="rs-hiw-pop" id={id} role="region" aria-label={title} ref={pop}>
          <div className="rs-hiw-card">
            <div className="rs-hiw-title">{title}</div>
            <p className="rs-hiw-text">{children}</p>
          </div>
        </div>
      )}
    </span>
  );
}
