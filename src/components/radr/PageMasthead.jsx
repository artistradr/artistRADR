import StepDots from "./StepDots";
import HowItWorksInfo from "./HowItWorksInfo";

// Page header for every RADR page: eyebrow and title on the left;
// description, step indicator and percentage on the right.
// howItWorks (optional): the "How it works" text. When given, an info icon appears beside the
// percentage and opens it in a pop-up. howItWorksTitle changes the pop-up heading.
export default function PageMasthead({ eyebrow, title, description, step, total, done = false, pct, howItWorks, howItWorksTitle, style }) {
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
              <div className="rs-progress-end">
                <span className={`rs-pct${done ? " rs-pct--done" : ""}`}>{pct}%</span>
                {howItWorks && <HowItWorksInfo title={howItWorksTitle}>{howItWorks}</HowItWorksInfo>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
