// src/context/AuthGateContext.jsx
// Global auth gate: wrap the app in <AuthGateProvider>, then call
//   const { requireAuth } = useAuthGate();
//   requireAuth(onSuccess, { title, description, benefits, kicker, defaultMode });
// from any page, playlist submission, campaigns or spotlight, to open the RADR
// create-account / sign-in pop-up. The pop-up itself lives in
// components/radr/AuthOverlay (the same two-column panel the page gates use),
// so there is one look everywhere. Styles: styles/radr-auth.css.
//
// onSuccess may be null. It runs once the visitor is signed in, then the pop-up closes.
// defaultMode: "register" (default) or "signin".

import { createContext, useContext, useState, useCallback } from "react";
import AuthOverlay from "components/radr/AuthOverlay";

const AuthGateContext = createContext(null);

export function useAuthGate() {
  return useContext(AuthGateContext);
}

export function AuthGateProvider({ children }) {
  const [isOpen, setIsOpen] = useState(false);
  const [config, setConfig] = useState(null);
  const [callback, setCallback] = useState(null);

  const requireAuth = useCallback((onSuccess, gateConfig = {}) => {
    setConfig(gateConfig || {});
    setCallback(() => onSuccess || null);
    setIsOpen(true);
  }, []);

  const closeGate = useCallback(() => {
    setIsOpen(false);
    setConfig(null);
    setCallback(null);
  }, []);

  const handleSuccess = useCallback(() => {
    const run = callback;
    closeGate();
    if (typeof run === "function") run();
  }, [callback, closeGate]);

  return (
    <AuthGateContext.Provider value={{ requireAuth, closeGate }}>
      {children}
      {isOpen && <AuthOverlay modal config={config} onClose={closeGate} onSuccess={handleSuccess} />}
    </AuthGateContext.Provider>
  );
}
