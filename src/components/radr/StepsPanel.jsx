// The "What happens next" step list in the side column.
//   steps: [{ label, text, Icon?, color?, colorDim? }]
//   step: current step index. done: every step finished. isDone(i): extra per-step completion.
//   children: extra mini cards (use .rs-mini, .rs-mini-title, .rs-mini-text).
export default function StepsPanel({ title = "What happens next", intro, steps, step, done = false, isDone, sticky = false, user, children }) {
  return (
    <div className={sticky ? "rs-aside--sticky" : undefined}>
      <div className="rs-card">
        <div className="rs-panel-title">{title}</div>
        {intro && <p className="rs-panel-intro">{intro}</p>}
        <div className="rs-steps">
          {steps.map((s, i) => {
            const complete = done || i < step || Boolean(isDone && isDone(i));
            const active = !done && !complete && i === step;
            const accent = s.color || "var(--rs-red)";
            const { Icon } = s;
            return (
              <div key={s.label} className="rs-step">
                <div className="rs-step-dot" style={complete ? { background: "var(--rs-green)" } : active ? { background: accent } : undefined} />
                <div className="rs-step-main">
                  <div className="rs-step-head">
                    {Icon && <span style={{ display: "flex", color: complete ? "var(--rs-green)" : active ? accent : "#ccc" }}><Icon size={14} /></span>}
                    <span className="rs-step-label" style={complete ? { color: "var(--rs-green-dark)" } : active ? { color: "var(--rs-ink)" } : undefined}>{s.label}</span>
                    {complete && <span className="rs-step-state" style={{ color: "var(--rs-green)", fontWeight: 700 }}>✓ Done</span>}
                    {active && (
                      <span className="rs-step-state" style={{ color: accent, background: s.colorDim || "var(--rs-red-soft)", padding: "2px 8px", borderRadius: "100px" }}>Active</span>
                    )}
                  </div>
                  <div className="rs-step-text">{s.text}</div>
                </div>
              </div>
            );
          })}
        </div>
        {children}
        {user && (
          <div className="rs-user">
            <div className="rs-user-dot" />
            <span className="rs-user-name">Signed in as {user.user_metadata?.full_name || user.email}</span>
          </div>
        )}
      </div>
    </div>
  );
}
