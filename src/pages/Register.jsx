import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "../utils/axiosInstance";
import { useDispatch, useSelector } from "react-redux";
import { setUser } from "../redux/slices/authSlice";

const ROLE_OPTIONS = [
  {
    value: "backer",
    title: "Backer",
    description: "Discover and support active campaigns with INR receipts.",
  },
  {
    value: "campaignOwner",
    title: "Campaign Owner",
    description: "Launch fundraisers, upload media, and track donations live.",
  },
];

export default function Register() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);

  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "backer",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    if (user.role === "admin") navigate("/admin", { replace: true });
    else if (user.role === "campaignOwner")
      navigate("/create", { replace: true });
    else navigate("/dashboard", { replace: true });
  }, [user, navigate]);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError("");

    if (form.username.trim().length < 2) {
      setError("Username must be at least 2 characters.");
      return;
    }

    if (!form.role) {
      setError("Please select an account role.");
      return;
    }

    if (form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      await axios.post("/register", {
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
      });

      const res = await axios.get("/me");
      dispatch(setUser(res.data));

      if (res.data?.role === "admin") {
        navigate("/admin");
      } else if (res.data?.role === "campaignOwner") {
        navigate("/create");
      } else {
        navigate("/dashboard");
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Unable to create account");
    } finally {
      setIsSubmitting(false);
    }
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
            Start funding ideas that matter to you.
          </h2>
          <p className="text-sm sm:text-base text-green-100/80 leading-relaxed mb-10">
            Create your free Fundora account to support community projects or
            launch your own transparent crowdfunding campaign.
          </p>

          <div className="hidden lg:block space-y-6">
            <div className="pl-4 border-l-2 border-green-400/70">
              <p className="text-xs font-bold uppercase tracking-wider text-green-300 mb-1">
                For Backers
              </p>
              <p className="text-sm text-green-100/80 leading-relaxed">
                Back causes in INR, leave encouragement notes, and keep PDF
                receipts organized automatically.
              </p>
            </div>
            <div className="pl-4 border-l-2 border-green-400/70">
              <p className="text-xs font-bold uppercase tracking-wider text-green-300 mb-1">
                For Campaign Owners
              </p>
              <p className="text-sm text-green-100/80 leading-relaxed">
                Publish with a live card preview, set clear funding goals and
                deadlines, and get real-time support alerts.
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 hidden lg:block pt-8 border-t border-white/10 max-w-md">
          <Link
            to="/explore"
            className="text-sm font-medium text-green-300 hover:text-white transition-colors"
          >
            Explore active campaigns →
          </Link>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="order-1 lg:order-2 lg:col-span-7 bg-white px-5 sm:px-10 lg:px-16 py-8 lg:py-14 flex items-center justify-center">
        <div className="w-full max-w-xl animate-fade-in-up anim-delay-100">
          {/* Switcher Tabs */}
          <div className="inline-flex self-start p-1 rounded-xl bg-gray-100 mb-6">
            <Link
              to="/login"
              className="px-4 py-1.5 rounded-lg text-gray-600 hover:text-gray-900 text-sm font-medium transition-colors"
            >
              Sign In
            </Link>
            <span className="px-4 py-1.5 rounded-lg bg-white text-gray-900 text-sm font-semibold shadow-sm">
              Create Account
            </span>
          </div>

          <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950">
              Create your account
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              Choose how you&apos;d like to participate and get started.
            </p>
          </div>

          <form className="space-y-4" onSubmit={handleSubmit}>
            {/* Interactive Role Selector */}
            <div>
              <span className="block text-sm font-medium text-gray-800 mb-2">
                Account Role
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ROLE_OPTIONS.map((opt) => {
                  const selected = form.role === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, role: opt.value }))
                      }
                      aria-pressed={selected}
                      className={`text-left p-3.5 rounded-xl border transition-all duration-200 ${
                        selected
                          ? "border-green-600 bg-green-50/70 ring-1 ring-green-600"
                          : "border-gray-200 bg-gray-50/50 hover:border-gray-300 hover:bg-white"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span
                          className={`text-sm font-bold ${
                            selected ? "text-green-800" : "text-gray-900"
                          }`}
                        >
                          {opt.title}
                        </span>
                        <span
                          className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                            selected
                              ? "border-green-600 bg-green-600"
                              : "border-gray-300 bg-white"
                          }`}
                        >
                          {selected && (
                            <span className="w-1.5 h-1.5 rounded-full bg-white" />
                          )}
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 leading-snug">
                        {opt.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="reg-username"
                  className="block text-sm font-medium text-gray-800 mb-1.5"
                >
                  Username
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
                      d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                    />
                  </svg>
                  <input
                    id="reg-username"
                    type="text"
                    name="username"
                    autoComplete="username"
                    minLength={2}
                    value={form.username}
                    onChange={handleChange}
                    placeholder="Display name"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-gray-300 bg-gray-50/60 text-sm text-gray-900 placeholder-gray-400 focus:bg-white focus:border-green-600 focus:ring-1 focus:ring-green-600 transition-colors"
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-email"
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
                    id="reg-email"
                    type="email"
                    name="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-gray-300 bg-gray-50/60 text-sm text-gray-900 placeholder-gray-400 focus:bg-white focus:border-green-600 focus:ring-1 focus:ring-green-600 transition-colors"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="reg-password"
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
                    id="reg-password"
                    type={showPassword ? "text" : "password"}
                    name="password"
                    autoComplete="new-password"
                    minLength={6}
                    value={form.password}
                    onChange={handleChange}
                    placeholder="Min 6 characters"
                    className="w-full pl-10 pr-14 py-2.5 rounded-xl border border-gray-300 bg-gray-50/60 text-sm text-gray-900 placeholder-gray-400 focus:bg-white focus:border-green-600 focus:ring-1 focus:ring-green-600 transition-colors"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-500 hover:text-gray-900 px-1 py-1"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-confirm"
                  className="block text-sm font-medium text-gray-800 mb-1.5"
                >
                  Confirm Password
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
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                  <input
                    id="reg-confirm"
                    type={showPassword ? "text" : "password"}
                    name="confirmPassword"
                    autoComplete="new-password"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    placeholder="Re-enter password"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-gray-300 bg-gray-50/60 text-sm text-gray-900 placeholder-gray-400 focus:bg-white focus:border-green-600 focus:ring-1 focus:ring-green-600 transition-colors"
                    required
                  />
                </div>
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
              className="w-full py-3 px-4 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white text-sm font-semibold rounded-xl shadow-sm active:scale-[0.99] transition-all duration-200 flex items-center justify-center gap-2 mt-1"
            >
              {isSubmitting && (
                <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              )}
              <span>
                {isSubmitting ? "Creating account..." : "Create Account"}
              </span>
            </button>
          </form>

          <p className="text-sm text-center text-gray-600 mt-6 pt-5 border-t border-gray-100">
            Already have an account?{" "}
            <Link
              to="/login"
              className="text-green-700 font-semibold hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
