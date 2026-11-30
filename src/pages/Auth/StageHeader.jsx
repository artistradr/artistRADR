import PropTypes from "prop-types";
import StepDots from "./StepDots";

// Top row of a step flow: a back arrow (after the first stage) and, unless the page shows
// the stepper somewhere else (showDots={false}), the progress dots.
export default function StageHeader({ step, total, onBack, disabled = false, showDots = true }) {
  return (
    <div className="auth-stagebar">
      {step > 0 ? (
        <button type="button" className="auth-back" onClick={onBack} disabled={disabled} aria-label="Go back">←</button>
      ) : (
        <span className="auth-back auth-back--empty" aria-hidden="true" />
      )}
      {showDots && <StepDots step={step} total={total} />}
    </div>
  );
}

StageHeader.propTypes = {
  step: PropTypes.number.isRequired,
  total: PropTypes.number.isRequired,
  onBack: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  showDots: PropTypes.bool,
};
