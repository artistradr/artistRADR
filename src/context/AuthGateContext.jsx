// src/context/AuthGateContext.jsx
// Global auth gate: wrap the app in <AuthGateProvider>, then call
//   const { requireAuth } = useAuthGate();
//   requireAuth(null, { title, description, benefits, kicker });
// from any page to show the RADR "account required" pop-up. It explains that an account
// is needed and offers Create Account, Sign In or Continue exploring. The pop-up itself
// is components/radr/AccessGate (the same one the page gates use). Styles: styles/radr-gate.css.

import { createContext, useContext, useState, useCallback } from "react";
import AccessGate from "components/radr/AccessGate";

const AuthGateContext = createContext(null);

export function useAuthGate() {
  return useContext(AuthGateContext);
}

export function AuthGateProvider({ children }) {
  const [config, setConfig] = useState(null);

  // The first argument is kept so older callers still work; the visitor now signs in on the
  // Sign In page and comes back here, so there is no in-place callback to run.
  const requireAuth = useCallback((_onSuccess, gateConfig = {}) => {
    setConfig(gateConfig || {});
  }, []);

  const closeGate = useCallback(() => setConfig(null), []);

  return (
    <AuthGateContext.Provider value={{ requireAuth, closeGate }}>
      {children}
      {config && <AccessGate modal config={config} onClose={closeGate} />}
    </AuthGateContext.Provider>
  );
}
