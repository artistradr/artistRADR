// The "How it works" note that sits above the main card. Put **bold** lead words in <strong>.
export default function InfoNote({ title = "How it works", children }) {
  return (
    <div className="rs-note">
      <div className="rs-note-icon">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
      </div>
      <div>
        <div className="rs-note-title">{title}</div>
        <p className="rs-note-text">{children}</p>
      </div>
    </div>
  );
}
