import PropTypes from "prop-types";

// The RADR step indicator: one dot per step, the current step stretched.
// Pass done to show every step as finished.
export default function StepDots({ step, total, done = false }) {
  return (
    <div className="rs-dots" role="img" aria-label={done ? "All steps complete" : `Step ${step + 1} of ${total}`}>
      {Array.from({ length: total }, (_, i) => {
        let state = "";
        if (done || i < step) state = " rs-dot--done";
        else if (i === step) state = " rs-dot--on";
        return <span key={i} className={`rs-dot${state}`} />;
      })}
    </div>
  );
}

StepDots.propTypes = {
  step: PropTypes.number.isRequired,
  total: PropTypes.number.isRequired,
  done: PropTypes.bool,
};
