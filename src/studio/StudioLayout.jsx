// src/studio/StudioLayout.jsx
import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import MenuIcon from "@mui/icons-material/Menu";
import { useSupabaseAuth } from "context/SupabaseAuthContext";
import { NAV_ITEMS } from "./modules";
import "./studio.css";
import "./studio-mobile.css";

export default function StudioLayout() {
  const [open, setOpen] = useState(false);
  const auth = useSupabaseAuth();
  const { pathname } = useLocation();

  // The auth context's sign-out function name isn't known here, so look for
  // the common ones. The button only shows if one exists.
  const signOut = auth?.signOut || auth?.logout || auth?.signout;
  const email = auth?.user?.email;

  // The current section's name, shown in the phone top bar. The longest matching path wins.
  const section = NAV_ITEMS
    .filter(({ path }) => pathname === path || pathname.startsWith(`${path}/`))
    .sort((a, b) => b.path.length - a.path.length)[0];

  // With the menu open on a phone: Escape closes it, and the page behind does not scroll.
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <div className="rs-root">
      <aside id="studio-sidebar" className={`rs-sidebar${open ? " open" : ""}`}>
        <div className="rs-brand">
          <div className="rs-brand-name">ARTIST RADR</div>
          <span className="rs-brand-tag">STUDIO</span>
        </div>

        <nav className="rs-nav">
          {NAV_ITEMS.map(({ id, label, path, Icon, end }) => (
            <NavLink
              key={id}
              to={path}
              end={end}
              className={({ isActive }) => `rs-nav-link${isActive ? " active" : ""}`}
              onClick={() => setOpen(false)}
            >
              <Icon />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="rs-user">
          {email && <div className="rs-user-email">{email}</div>}
          {typeof signOut === "function" && (
            <button type="button" className="rs-signout" onClick={() => signOut()}>
              Sign out
            </button>
          )}
        </div>
      </aside>

      <div
        className={`rs-backdrop${open ? " open" : ""}`}
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />

      <div className="rs-main">
        <div className="rs-topbar">
          <button
            type="button"
            className="rs-menu-btn"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            aria-expanded={open}
            aria-controls="studio-sidebar"
          >
            <MenuIcon />
          </button>
          <div className="rs-topbar-text">
            <strong className="rs-topbar-brand">ARTIST RADR STUDIO</strong>
            {section && <span className="rs-topbar-section">{section.label}</span>}
          </div>
        </div>

        <main className="rs-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
