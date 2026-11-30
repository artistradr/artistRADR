import { useState } from "react";
import { Link } from "react-router-dom";
import PropTypes from "prop-types";

// One row of the mobile menu, with its own dropdown when it has children.
function MobileNavItem({ name, route, href, collapse, onClose }) {
  const [open, setOpen] = useState(false);
  if (collapse) {
    return (
      <div>
        <div className="radr-mobile-item" onClick={() => setOpen((p) => !p)} style={{ justifyContent: "space-between" }} role="button" tabIndex={0} aria-expanded={open}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setOpen((p) => !p); }}>
          <span>{name}</span>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"
            style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 300ms cubic-bezier(0.4,0,0.2,1)", opacity: 0.55 }}>
            <polyline points="6 9 12 15 18 9"/>
          </svg>
        </div>
        <div className={`radr-collapse${open ? " open" : ""}`}>
          <div className="radr-collapse-inner">
            {collapse.map((child) =>
              child.href
                ? <a key={child.name} href={child.href} target="_blank" rel="noreferrer" className="radr-mobile-child" onClick={onClose}>{child.name}{child.badge && <span className="radr-badge">{child.badge}</span>}</a>
                : <Link key={child.name} to={child.route || "/"} className="radr-mobile-child" onClick={onClose}>{child.name}{child.badge && <span className="radr-badge">{child.badge}</span>}</Link>
            )}
          </div>
        </div>
      </div>
    );
  }
  if (href) return <a href={href} target="_blank" rel="noreferrer" className="radr-mobile-item" onClick={onClose}>{name}</a>;
  return <Link to={route || "/"} className="radr-mobile-item" onClick={onClose}>{name}</Link>;
}

MobileNavItem.propTypes = {
  name: PropTypes.string.isRequired,
  route: PropTypes.string,
  href: PropTypes.string,
  collapse: PropTypes.array,
  onClose: PropTypes.func,
};

export default MobileNavItem;
