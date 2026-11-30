import { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import PropTypes from "prop-types";
import { useSupabaseAuth } from "context/SupabaseAuthContext";
import radrLogo from "../assets/radr-logo.png";
import NavSearch, { SearchIcon } from "components/search/NavSearch";
import MobileNavItem from "./MobileNavItem";
import "./navbar.css";

function Navbar({ routes = [], action = null }) {
  const [dropdownAnchor, setDropdownAnchor] = useState(null);
  const [activeDropdown, setActiveDropdown] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [showSearch, setShowSearch] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false); // the search panel on smaller screens
  const [scrolled, setScrolled] = useState(false);
  const closeTimer = useRef(null);
  const navRef = useRef(null);
  const scrollRef = useRef(null);
  const swipeStartY = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, userRole, logout } = useSupabaseAuth();

  useEffect(() => {
    const checkSize = () => {
      const w = window.innerWidth;
      setIsMobile(w < 1200);
      // Below this width the search box becomes an icon, so it never
      // collides with nav links + CTA + avatar on medium desktops.
      setShowSearch(w >= 1300);
      if (w >= 1200) setMobileOpen(false);
    };
    const checkScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("resize", checkSize);
    window.addEventListener("scroll", checkScroll);
    checkSize();
    return () => {
      window.removeEventListener("resize", checkSize);
      window.removeEventListener("scroll", checkScroll);
    };
  }, []);

  // Close the mobile menu the moment the page changes.
  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
  }, [location.pathname]);

  // While the mobile menu or search panel is open: a press anywhere outside the navbar, or
  // the Escape key, closes it immediately.
  useEffect(() => {
    if (!mobileOpen && !searchOpen) return undefined;
    const close = () => { setMobileOpen(false); setSearchOpen(false); };
    const onPress = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) close();
    };
    const onKey = (e) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("pointerdown", onPress);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPress);
      document.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen, searchOpen]);

  // Swipe up on the open menu to close it. If the menu itself is scrollable,
  // it only closes once the list has reached the bottom, so scrolling still works.
  const handleTouchStart = (e) => {
    swipeStartY.current = mobileOpen ? e.touches[0].clientY : null;
  };
  const handleTouchEnd = (e) => {
    if (!mobileOpen || swipeStartY.current == null) return;
    const dy = swipeStartY.current - e.changedTouches[0].clientY;
    swipeStartY.current = null;
    const el = scrollRef.current;
    const atBottom = !el || el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
    if (dy > 60 && atBottom) setMobileOpen(false);
  };

  const handleDropdownEnter = (e, name) => {
    clearTimeout(closeTimer.current);
    setDropdownAnchor(e.currentTarget);
    setActiveDropdown(name);
  };

  const handleDropdownLeave = () => {
    closeTimer.current = setTimeout(() => {
      setDropdownAnchor(null);
      setActiveDropdown("");
    }, 120);
  };

  const handleDropdownMenuEnter = () => clearTimeout(closeTimer.current);
  const handleDropdownMenuLeave = () => {
    closeTimer.current = setTimeout(() => {
      setDropdownAnchor(null);
      setActiveDropdown("");
    }, 120);
  };

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate("/");
  };

  const initial = user ? (user.displayName || user.email || "U")[0].toUpperCase() : "U";

  // Links this visitor should see, shared by the desktop and mobile menus.
  const canSee = (item) => !item.navHidden && !(item.guestOnly && user) && !(item.userOnly && !user);
  const navRoutes = routes
    .filter(canSee)
    .map((route) => (route.collapse ? { ...route, collapse: route.collapse.filter(canSee) } : route));

  const activeSection = navRoutes.find((r) => r.name === activeDropdown);
  const anchorRect = dropdownAnchor?.getBoundingClientRect?.() ?? null;

  const closeMobile = () => setMobileOpen(false);
  const panelSearch = searchOpen && (isMobile || !showSearch);
  const searchButton = (
    <button type="button" className="radr-hamburger" aria-label={panelSearch ? "Close search" : "Search"} aria-expanded={panelSearch}
      onClick={() => { setMobileOpen(false); setSearchOpen((p) => !p); }}>
      <SearchIcon size={15} />
    </button>
  );

  return (
    <>

      <nav
        ref={navRef}
        className="radr-navbar"
        onTouchStart={isMobile ? handleTouchStart : undefined}
        onTouchEnd={isMobile ? handleTouchEnd : undefined}
        style={{
          position: "fixed",
          top: isMobile ? (scrolled ? "10px" : "14px") : scrolled ? "12px" : "18px",
          left: "50%",
          transform: "translateX(-50%)",
          width: isMobile
            ? "calc(100% - 1.5rem)"
            : scrolled ? "calc(100% - 2rem)" : "calc(100% - 3rem)",
          maxWidth: "1180px",
          zIndex: 200,
          background: scrolled || mobileOpen || panelSearch ? "rgba(7,9,10,0.9)" : "rgba(10,12,14,0.72)",
          backdropFilter: scrolled ? "blur(28px) saturate(160%)" : "blur(24px) saturate(150%)",
          WebkitBackdropFilter: scrolled ? "blur(28px) saturate(160%)" : "blur(24px) saturate(150%)",
          borderRadius: "16px",
          border: "1px solid rgba(255,255,255,0.10)",
          boxShadow: scrolled || mobileOpen ? "0 24px 70px rgba(0,0,0,0.42)" : "0 20px 60px rgba(0,0,0,0.30)",
          padding: isMobile ? "0 10px 0 16px" : "0 12px 0 18px",
          transition: "all 280ms cubic-bezier(0.4,0,0.2,1)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            height: isMobile ? (scrolled ? "50px" : "56px") : scrolled ? "52px" : "58px",
            transition: "height 280ms cubic-bezier(0.4,0,0.2,1)",
            gap: "16px",
          }}
        >
          {/* Brand */}
          <Link to="/" style={{ textDecoration: "none", display: "flex", alignItems: "center", flexShrink: 0 }}>
            <img src={radrLogo} alt="Artist RADR" style={{ height: "23px", width: "auto", display: "block" }} />
          </Link>

          {/* Desktop nav */}
          {!isMobile && (
            <div style={{ display: "flex", alignItems: "center", gap: "14px", flex: 1, justifyContent: "flex-end" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "2px" }}>
                {navRoutes.map(({ name, href, route, collapse }) => {
                  const isActive = route && location.pathname === route;
                  if (href) return <a key={name} href={href} target="_blank" rel="noreferrer" className="radr-nav-link">{name}</a>;
                  if (collapse) return (
                    <span key={name} className="radr-nav-link"
                      onMouseEnter={(e) => handleDropdownEnter(e, name)}
                      onMouseLeave={handleDropdownLeave}>
                      {name}
                      <svg className="radr-nav-caret" width="10" height="10" viewBox="0 0 10 10" fill="none">
                        <path d="M2 3.5L5 6.5L8 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </span>
                  );
                  return <Link key={name} to={route || "/"} className={`radr-nav-link${isActive ? " active" : ""}`}>{name}</Link>;
                })}
              </div>

              {showSearch ? <NavSearch routes={navRoutes} user={user} /> : searchButton}

              {/* Auth area */}
              {user ? (
                <Link to="/profile" className="radr-avatar-btn" title={user.displayName || user.email}>
                  {initial}
                </Link>
              ) : (
                <>
                  <Link to="/sign-in" className="radr-signin-link">Sign In</Link>
                  {action && (
                    action.type === "internal"
                      ? (
                        <Link to={action.route || "/"} className="radr-cta">
                          {action.label}
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="5" y1="12" x2="19" y2="12" />
                            <polyline points="12 5 19 12 12 19" />
                          </svg>
                        </Link>
                      )
                      : (
                        <a href={action.route} target="_blank" rel="noreferrer" className="radr-cta">
                          {action.label}
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="5" y1="12" x2="19" y2="12" />
                            <polyline points="12 5 19 12 12 19" />
                          </svg>
                        </a>
                      )
                  )}
                </>
              )}
            </div>
          )}

          {/* Mobile right side — just the menu button (profile lives inside the menu) */}
          {isMobile && (
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              {searchButton}
              <button className="radr-hamburger" onClick={() => { setSearchOpen(false); setMobileOpen((p) => !p); }} aria-label={mobileOpen ? "Close menu" : "Open menu"} aria-expanded={mobileOpen}>
                {mobileOpen
                  ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 15 12 9 18 15"/></svg>
                  : <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><line x1="3" y1="7" x2="21" y2="7"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="17" x2="21" y2="17"/></svg>
                }
              </button>
            </div>
          )}
        </div>

        {panelSearch && <NavSearch panel routes={navRoutes} user={user} onClose={() => setSearchOpen(false)} />}

        {/* Mobile menu — part of the navbar itself, flows down from the bar */}
        {isMobile && (
          <div className={`radr-collapse${mobileOpen ? " open" : ""}`} aria-hidden={!mobileOpen}>
            <div className="radr-collapse-inner">
              <div style={{ height: "1px", background: "rgba(255,255,255,0.08)", margin: "0 0 6px" }} />
              <div className="radr-mobile-scroll" ref={scrollRef}>
                <Link to="/blog" className="radr-mobile-item" onClick={closeMobile}>RADR</Link>
                {navRoutes.map(({ name, route, href, collapse }) => (
                  <MobileNavItem key={name} name={name} route={route} href={href} collapse={collapse} onClose={closeMobile} />
                ))}

                {user ? (
                  <>
                    <div className="radr-mobile-divider" />
                    <Link to="/profile" className="radr-mobile-item" onClick={closeMobile}>Profile</Link>
                    <Link to="/campaigns/billing" className="radr-mobile-item" onClick={closeMobile}>Billing</Link>
                    <div style={{ margin: "6px 4px 0", display: "flex", flexDirection: "column", gap: "8px" }}>
                      <button onClick={handleLogout} style={{ width: "100%", padding: "10px", background: "transparent", border: "1px solid rgba(255,84,46,0.30)", borderRadius: "10px", color: "#FF8A6B", fontFamily: "inherit", fontWeight: 600, fontSize: "13.5px", cursor: "pointer", textAlign: "center" }}>
                        Sign Out
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="radr-mobile-divider" />
                    <div style={{ margin: "6px 4px 0", display: "flex", flexDirection: "column", gap: "8px" }}>
                      <Link to="/sign-in" onClick={closeMobile} style={{ display: "block", padding: "10px", background: "rgba(255,84,46,0.10)", border: "1px solid rgba(255,84,46,0.25)", color: "#FF8A6B", borderRadius: "10px", textDecoration: "none", fontWeight: 600, fontSize: "13.5px", textAlign: "center" }}>
                        Sign In
                      </Link>
                      <Link to="/register" onClick={closeMobile} style={{ display: "block", padding: "10px", background: "linear-gradient(135deg, #FF542E 0%, #D94F2B 100%)", color: "white", borderRadius: "10px", textDecoration: "none", fontWeight: 600, fontSize: "13.5px", textAlign: "center", boxShadow: "0 4px 18px rgba(255,84,46,0.30)" }}>
                        Join RADR
                      </Link>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Desktop dropdown / mega-menu */}
      {dropdownAnchor && activeSection?.collapse && anchorRect && (
        <div className="radr-dropdown"
          style={{ top: anchorRect.bottom + 10, left: anchorRect.left }}
          onMouseEnter={handleDropdownMenuEnter}
          onMouseLeave={handleDropdownMenuLeave}>
          {activeSection.collapse.map((item) =>
            item.href ? (
              <a key={item.name} href={item.href} target="_blank" rel="noreferrer" className="radr-dropdown-item">
                <span>{item.name}{item.badge && <span className="radr-badge">{item.badge}</span>}</span>
                {item.description && <span className="radr-dropdown-item-desc">{item.description}</span>}
              </a>
            ) : (
              <Link key={item.name} to={item.route || "/"} className="radr-dropdown-item">
                <span>{item.name}{item.badge && <span className="radr-badge">{item.badge}</span>}</span>
                {item.description && <span className="radr-dropdown-item-desc">{item.description}</span>}
              </Link>
            )
          )}
        </div>
      )}
    </>
  );
}

Navbar.propTypes = {
  routes: PropTypes.arrayOf(PropTypes.object).isRequired,
  action: PropTypes.shape({ type: PropTypes.oneOf(["internal", "external"]), route: PropTypes.string, label: PropTypes.string }),
};

export default Navbar;
