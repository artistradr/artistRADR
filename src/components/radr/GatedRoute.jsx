import { useSupabaseAuth } from "context/SupabaseAuthContext";
import PageShell from "./PageShell";
import AuthOverlay from "./AuthOverlay";

// A route for signed-in visitors only. Signed-out visitors see the RADR create-account /
// sign-in panel over the page frame (no redirect), then land on the page once they're in.
//
//   <Route path="/campaigns" element={<GatedRoute gate={CAMPAIGN_GATE}><CampaignDashboard /></GatedRoute>} />
//
// gate: { title, description, benefits, kicker?, defaultMode? }  (see AuthOverlay)
export default function GatedRoute({ gate, children }) {
  const { user, loading } = useSupabaseAuth();
  if (loading) return null;
  if (!user) return <PageShell overlay={<AuthOverlay config={gate} />} />;
  return children;
}
