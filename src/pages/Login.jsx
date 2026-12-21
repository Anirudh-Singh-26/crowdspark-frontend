import { useEffect, useState } from "react";
import axios from "../utils/axiosInstance";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { setUser } from "../redux/slices/authSlice";
import { useToast } from "../context/ToastContext";

const QUICK_LOGIN_ACCOUNTS = [
  {
    label: "Mr. Admin",
    role: "Admin",
    email: "admin@gmail.com",
    password: "123456",
    badge: "bg-red-50 text-red-700 border-red-200",
  },
  {
    label: "Aarav Mehta",
    role: "Creator",
    email: "aarav.mehta@fundora.demo",
    password: "123456",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  {
    label: "Dr. Meera Nair",
    role: "Creator",
    email: "meera.nair@fundora.demo",
    password: "123456",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  {
    label: "Kabir Sen",
    role: "Backer",
    email: "kabir.sen@fundora.demo",
    password: "123456",
    badge: "bg-gray-100 text-gray-700 border-gray-200",
  },
  {
    label: "Ishita Banerjee",
    role: "Backer",
    email: "ishita.banerjee@fundora.demo",
    password: "123456",
    badge: "bg-gray-100 text-gray-700 border-gray-200",
  },
];

export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeQuickEmail, setActiveQuickEmail] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const toast = useToast();
  const user = useSelector((state) => state.auth.user);

  useEffect(() => {
    if (!user) return;
    if (user.role === "admin") navigate("/admin", { replace: true });
    else if (user.role === "campaignOwner")
      navigate("/dashboard", { replace: true });
    else navigate("/dashboard", { replace: true });
  }, [user, navigate]);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const performLogin = async (email, password, quickEmail = "") => {
    if (isSubmitting) return;
    setError("");
    setIsSubmitting(true);
    setActiveQuickEmail(quickEmail);

    try {
      await axios.post("/login", {
        email: email.trim(),
        password,
      });

      const res = await axios.get("/me");
      dispatch(setUser(res.data));
      toast.success(`Welcome back, ${res.data?.username || "User"}!`);

      if (res.data?.role === "admin") {
        navigate("/admin");
      } else if (res.data?.role === "campaignOwner") {
        navigate("/dashboard");
      } else {
        navigate("/dashboard");
      }
    } catch (err) {
      const msg = err.response?.data?.message || "Invalid email or password";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
      setActiveQuickEmail("");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await performLogin(form.email, form.password);
  };

  const handleQuickLogin = async (account) => {
    setForm({ email: account.email, password: account.password });
    await performLogin(account.email, account.password, account.email);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] w-full grid grid-cols-1 lg:grid-cols-12 bg-white">
      {/* Left Brand Panel */}
      <div className="order-2 lg:order-1 lg:col-span-5 relative overflow-hidden bg-[#0d1f16] text-white px-5 sm:px-10 lg:px-14 xl:px-16 py-8 lg:py-16 flex flex-col justify-between">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(34,197,94,0.22),_transparent_60%)] pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.08] bg-[radial-gradient(#86efac_1px,transparent_1px)] [background-size:20px_20px] pointer-events-none"
        />

        <div className="relative z-10 max-w-md animate-fade-in-up">
          <Link
            to="/"
            className="text-2xl font-extrabold tracking-tight text-white inline-block mb-10"
          >
            Fund<span className="text-green-400">ora</span>
          </Link>

          <h2 className="text-3xl xl:text-4xl font-extrabold leading-tight mb-4">
            Back meaningful work with complete clarity.
          </h2>
          <p className="text-sm sm:text-base text-green-100/80 leading-relaxed mb-10">
            Track every campaign you support, manage active fundraisers, and
            download verified INR donation invoices in one place.
          </p>

          <ul className="hidden lg:block space-y-5">
              <li className="flex items-start gap-3">
                <span className="w-8 h-8 rounded-lg bg-green-500/15 border border-green-400/20 text-green-300 flex items-center justify-center shrink-0 mt-0.5">
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                    />
                  </svg>
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">
                    Verified Razorpay Checkout
                  </p>
                  <p className="text-xs text-green-100/70">
                    Every contribution is cryptographically verified server-side.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3">
                <span className="w-8 h-8 rounded-lg bg-green-500/15 border border-green-400/20 text-green-300 flex items-center justify-center shrink-0 mt-0.5">
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">
                    Instant PDF Receipts
                  </p>
                  <p className="text-xs text-green-100/70">
                    Access and download receipts anytime from your dashboard.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3">
                <span className="w-8 h-8 rounded-lg bg-green-500/15 border border-green-400/20 text-green-300 flex items-center justify-center shrink-0 mt-0.5">
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                    />
                  </svg>
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">
                    Real-Time Campaign Alerts
                  </p>
                  <p className="text-xs text-green-100/70">
                    Creators get live notifications whenever new support arrives.
                  </p>
                </div>
              </li>
            </ul>
          </div>

          <div className="relative z-10 hidden lg:block pt-8 border-t border-white/10 max-w-md">
            <Link
              to="/explore"
              className="text-sm font-medium text-green-300 hover:text-white transition-colors"
            >
              Browse campaigns without signing in →
            </Link>
          </div>
      </div>

      {/* Right Form Panel */}
      <div className="order-1 lg:order-2 lg:col-span-7 bg-white px-5 sm:px-10 lg:px-16 py-8 lg:py-16 flex items-center justify-center">
        <div className="w-full max-w-md animate-fade-in-up anim-delay-100">
          {/* Switcher Tabs */}
          <div className="inline-flex self-start p-1 rounded-xl bg-gray-100 mb-7">
            <span className="px-4 py-1.5 rounded-lg bg-white text-gray-900 text-sm font-semibold shadow-sm">
              Sign In
            </span>
            <Link
              to="/register"
              className="px-4 py-1.5 rounded-lg text-gray-600 hover:text-gray-900 text-sm font-medium transition-colors"
            >
              Create Account
            </Link>
          </div>

          <div className="mb-7">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950">
              Welcome back
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              Enter your credentials to access your Fundora account.
            </p>
          </div>

          <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <label
                htmlFor="login-email"
                className="block text-sm font-medium text-gray-800 mb-1.5"
              >
                Email address
              </label>
              <div className="relative">
                <svg
                  className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                    d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                  />
                </svg>
                <input
                  id="login-email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-300 bg-gray-50/60 text-sm text-gray-900 placeholder-gray-400 focus:bg-white focus:border-green-600 focus:ring-1 focus:ring-green-600 transition-colors"
                  required
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-gray-800 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <svg
                  className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                    d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                  />
                </svg>
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-16 py-3 rounded-xl border border-gray-300 bg-gray-50/60 text-sm text-gray-900 placeholder-gray-400 focus:bg-white focus:border-green-600 focus:ring-1 focus:ring-green-600 transition-colors"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-500 hover:text-gray-900 px-1.5 py-1"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white text-sm font-semibold rounded-xl shadow-sm active:scale-[0.99] transition-all duration-200 flex items-center justify-center gap-2"
            >
              {isSubmitting && (
                <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              )}
              <span>
                {isSubmitting && !activeQuickEmail ? "Signing in..." : "Sign In"}
              </span>
            </button>
          </form>

          {/* Quick Demo Access */}
          <div className="mt-7 pt-6 border-t border-gray-100">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                Quick Demo Login
              </p>
              <span className="text-[11px] font-medium text-gray-400">
                One-click access
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {QUICK_LOGIN_ACCOUNTS.map((acc, idx) => {
                const isLoadingThis = activeQuickEmail === acc.email;
                return (
                  <button
                    key={acc.email}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => handleQuickLogin(acc)}
                    className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50/70 hover:bg-white hover:border-green-300 disabled:opacity-60 text-left transition-all cursor-pointer ${
                      idx === 0 ? "sm:col-span-2" : ""
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-gray-900 truncate">
                        {isLoadingThis ? "Signing in..." : acc.label}
                      </p>
                      <p className="text-[11px] text-gray-500 truncate">
                        {acc.email}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wide shrink-0 ${acc.badge}`}
                    >
                      {acc.role}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-sm text-center text-gray-600 mt-6">
            New to Fundora?{" "}
            <Link
              to="/register"
              className="text-green-700 font-semibold hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
