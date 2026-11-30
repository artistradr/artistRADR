import Navbar from "layouts/Navbar";
import Footer from "layouts/Footer";
import routes from "routes";

// Page frame for every RADR page: nav, page background, footer.
// overlay renders right under the nav (for example a sign-in lock).
export default function PageShell({ navAction, overlay = null, children }) {
  return (
    <div className="rs-page">
      <Navbar routes={routes} action={navAction} />
      {overlay}
      {children}
      <Footer />
    </div>
  );
}
