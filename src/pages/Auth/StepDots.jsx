import PropTypes from "prop-types";
import "./AuthLayout.css";

// The RADR step indicator: one dot per step, the current step stretched.
// Used by the sign-up modal, the Spotlight and playlist submission pages, and any other stepped flow.
// Pass done to show every step as finished.
export default function StepDots({ step, total, done = false }) {
  return (
    <div className="auth-dots" role="img" aria-label={done ? "All steps complete" : `Step ${step + 1} of ${total}`}>
      {Array.from({ length: total }, (_, i) => {
        let state = "";
        if (done || i < step) state = " auth-dot--done";
        else if (i === step) state = " auth-dot--on";
        return <span key={i} className={`auth-dot${state}`} />;
      })}
    </div>
  );
}

StepDots.propTypes = {
  step: PropTypes.number.isRequired,
  total: PropTypes.number.isRequired,
  done: PropTypes.bool,
};
