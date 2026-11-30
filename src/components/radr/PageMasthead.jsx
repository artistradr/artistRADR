import StepDots from "./StepDots";

// Page header for every RADR page: eyebrow and title on the left;
// description, step indicator and percentage on the right.
export default function PageMasthead({ eyebrow, title, description, step, total, done = false, pct, style }) {
  return (
    <div className="rs-masthead" style={style}>
      <div className="rs-masthead-inner">
        <div className="rs-masthead-row">
          <div>
            <div className="rs-eyebrow">{eyebrow}</div>
            <h1 className="rs-title">{title}</h1>
          </div>
          <div className="rs-lede-wrap">
            <p className="rs-lede">{description}</p>
            <div className="rs-progress">
              <StepDots step={step} total={total} done={done} />
              <span className={`rs-pct${done ? " rs-pct--done" : ""}`}>{pct}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
