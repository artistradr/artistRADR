import PropTypes from "prop-types";
import StepDots from "components/radr/StepDots";

// Top row of the modal: a back arrow (after the first stage) and progress dots.
export default function StageHeader({ step, total, onBack, disabled = false }) {
  return (
    <div className="auth-stagebar">
      {step > 0 ? (
        <button type="button" className="auth-back" onClick={onBack} disabled={disabled} aria-label="Go back">←</button>
      ) : (
        <span className="auth-back auth-back--empty" aria-hidden="true" />
      )}
      <StepDots step={step} total={total} />
    </div>
  );
}

StageHeader.propTypes = {
  step: PropTypes.number.isRequired,
  total: PropTypes.number.isRequired,
  onBack: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
};
