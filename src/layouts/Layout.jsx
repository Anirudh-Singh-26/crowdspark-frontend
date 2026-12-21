import { Link, Outlet } from "react-router-dom";
import { useSelector } from "react-redux";
import Navbar from "../components/Navbar";

const Layout = () => {
  const user = useSelector((state) => state.auth.user);
  const canCreate = user?.role === "campaignOwner" || user?.role === "admin";

  return (
    <div className="flex flex-col min-h-screen bg-white text-gray-900">
      <Navbar />

      <main className="flex-grow">
        <Outlet />
      </main>

      <footer className="bg-gray-50 border-t border-gray-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-8 border-b border-gray-200">
            <div>
              <Link
                to="/"
                className="text-2xl font-extrabold tracking-tight text-gray-950"
              >
                Fund<span className="text-green-600">ora</span>
              </Link>
              <p className="mt-2.5 text-sm text-gray-600 max-w-xs leading-relaxed">
                A straightforward crowdfunding platform connecting creators and
                community backers with transparent funding tracking.
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-3">
                Platform
              </h3>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link
                    to="/explore"
                    className="text-gray-600 hover:text-gray-900 transition-colors"
                  >
                    Explore Campaigns
                  </Link>
                </li>
                <li>
                  <Link
                    to="/creators"
                    className="text-gray-600 hover:text-gray-900 transition-colors"
                  >
                    Creators
                  </Link>
                </li>
                <li>
                  <Link
                    to={canCreate ? "/create" : user ? "/dashboard" : "/register"}
                    className="text-gray-600 hover:text-gray-900 transition-colors"
                  >
                    Start a Campaign
                  </Link>
                </li>
                <li>
                  <Link
                    to="/how-it-works"
                    className="text-gray-600 hover:text-gray-900 transition-colors"
                  >
                    How It Works
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-3">
                Resources
              </h3>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link
                    to="/about"
                    className="text-gray-600 hover:text-gray-900 transition-colors"
                  >
                    About Fundora
                  </Link>
                </li>
                <li>
                  <Link
                    to="/faq"
                    className="text-gray-600 hover:text-gray-900 transition-colors"
                  >
                    Help &amp; FAQ
                  </Link>
                </li>
                <li>
                  <Link
                    to="/trust-safety"
                    className="text-gray-600 hover:text-gray-900 transition-colors"
                  >
                    Trust &amp; Safety
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-3">
                Account &amp; Legal
              </h3>
              <ul className="space-y-2 text-sm">
                {user ? (
                  <>
                    <li>
                      <Link
                        to="/dashboard"
                        className="text-gray-600 hover:text-gray-900 transition-colors"
                      >
                        Dashboard
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/saved"
                        className="text-gray-600 hover:text-gray-900 transition-colors"
                      >
                        Saved Campaigns
                      </Link>
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      <Link
                        to="/login"
                        className="text-gray-600 hover:text-gray-900 transition-colors"
                      >
                        Login
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/register"
                        className="text-gray-600 hover:text-gray-900 transition-colors"
                      >
                        Create Account
                      </Link>
                    </li>
                  </>
                )}
                <li>
                  <Link
                    to="/privacy"
                    className="text-gray-600 hover:text-gray-900 transition-colors"
                  >
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link
                    to="/terms"
                    className="text-gray-600 hover:text-gray-900 transition-colors"
                  >
                    Terms of Service
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-500 text-center sm:text-left">
            <p>© {new Date().getFullYear()} Fundora. All rights reserved.</p>
            <div className="flex flex-wrap items-center justify-center sm:justify-end gap-x-4 gap-y-1.5">
              <Link to="/privacy" className="hover:text-gray-800 transition-colors">
                Privacy
              </Link>
              <Link to="/terms" className="hover:text-gray-800 transition-colors">
                Terms
              </Link>
              <span>Payments processed securely in INR via Razorpay.</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
