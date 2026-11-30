import { useSupabaseAuth } from "context/SupabaseAuthContext";
import PageShell from "./PageShell";
import AccessGate from "./AccessGate";

// A route for signed-in visitors only. Signed-out visitors see the RADR "account required"
// gate over the page frame (no redirect), then land on the page once they are signed in.
//
//   <Route path="/campaigns" element={<GatedRoute gate={CAMPAIGN_GATE}><CampaignDashboard /></GatedRoute>} />
//
// gate: { kicker?, title, description, benefits? }  (see AccessGate)
export default function GatedRoute({ gate, children }) {
  const { user, loading } = useSupabaseAuth();
  if (loading) return null;
  if (!user) return <PageShell overlay={<AccessGate config={gate} />} />;
  return children;
}
