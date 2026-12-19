import { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { clearUser } from "../redux/slices/authSlice";
import axios from "../utils/axiosInstance";
import socket from "./Socket";

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const notifRef = useRef(null);

  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);

  useEffect(() => {
    const isCampaignOwner =
      user?.role === "campaignOwner" || user?.role === "admin";

    if (!user || !isCampaignOwner) return;

    const listener = (data) => {
      setNotifications((prev) => [
        ...prev,
        {
          amount: data.amount,
          title: data.campaignId,
          backer: data.backer,
          message: data.message,
        },
      ]);
    };

    socket.on("new_backing", listener);

    return () => {
      socket.off("new_backing", listener);
    };
  }, [user]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await axios.post("/logout");
      dispatch(clearUser());
      setNotifications([]);
      setMenuOpen(false);
      if (socket.connected) {
        socket.disconnect();
      }
      navigate("/");
    } catch (err) {
      console.error("Logout failed", err);
    }
  };

  const isAdmin = user?.role === "admin";
  const isCampaignOwner = user?.role === "campaignOwner";

  const isActive = (path) => location.pathname === path;

  const navLinkClass = (path) =>
    `px-3.5 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
      isActive(path)
        ? "bg-emerald-50 text-emerald-700 font-semibold shadow-sm ring-1 ring-emerald-200/70"
        : "text-gray-600 hover:text-emerald-700 hover:bg-emerald-50/60"
    }`;

  const mobileLinkClass = (path) =>
    `block px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
      isActive(path)
        ? "bg-emerald-50 text-emerald-700 font-semibold"
        : "text-gray-700 hover:bg-gray-50 hover:text-emerald-700"
    }`;

  return (
    <header className="sticky top-0 z-50 px-3 sm:px-6 pt-3 pb-1 pointer-events-none">
      <nav className="pointer-events-auto max-w-7xl mx-auto rounded-2xl bg-white/80 backdrop-blur-xl border border-emerald-100/80 shadow-[0_8px_30px_rgb(0,0,0,0.06)] transition-all">
        <div className="px-4 sm:px-6 py-3 flex justify-between items-center">
          {/* Brand Logo */}
          <Link
            to="/"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2.5 group"
          >
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-green-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/25 group-hover:scale-105 transition-transform duration-200">
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.2"
                  d="M13 10V3L4 14h7v7l9-11h-7z"
                />
              </svg>
            </span>
            <span className="text-xl sm:text-2xl font-extrabold tracking-tight bg-gradient-to-r from-emerald-700 via-green-600 to-teal-600 bg-clip-text text-transparent">
              Fundora
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-1.5">
            <Link to="/explore" className={navLinkClass("/explore")}>
              Explore
            </Link>

            {(isAdmin || isCampaignOwner) && (
              <Link to="/create" className={navLinkClass("/create")}>
                Create Campaign
              </Link>
            )}

            {user && (
              <Link to="/dashboard" className={navLinkClass("/dashboard")}>
                Dashboard
              </Link>
            )}

            {isAdmin && (
              <Link to="/admin" className={navLinkClass("/admin")}>
                Admin
              </Link>
            )}
          </div>

          {/* Right Actions (Desktop) */}
          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <>
                {/* Notification Bell */}
                <div className="relative" ref={notifRef}>
                  <button
                    type="button"
                    onClick={() => setShowNotifications((prev) => !prev)}
                    aria-label="Notifications"
                    className="relative p-2 rounded-full text-gray-600 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
                  >
                    <svg
                      className="w-5 h-5"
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
                    {notifications.length > 0 && (
                      <span className="absolute top-1 right-1 bg-rose-500 text-white text-[10px] font-bold rounded-full min-w-[16px] h-4 px-1 flex items-center justify-center animate-pulse">
                        {notifications.length}
                      </span>
                    )}
                  </button>

                  {showNotifications && (
                    <div className="absolute right-0 mt-3 w-80 bg-white/95 backdrop-blur-xl border border-gray-100 shadow-xl rounded-2xl p-4 z-50">
                      <div className="flex items-center justify-between pb-2 mb-2 border-b border-gray-100">
                        <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
                          Notifications
                        </span>
                        {notifications.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setNotifications([])}
                            className="text-xs text-emerald-600 hover:underline font-medium"
                          >
                            Clear all
                          </button>
                        )}
                      </div>
                      {notifications.length === 0 ? (
                        <p className="text-sm text-gray-500 py-3 text-center">
                          No new notifications
                        </p>
                      ) : (
                        <ul className="text-sm text-gray-800 space-y-2 max-h-60 overflow-y-auto">
                          {notifications
                            .slice(-5)
                            .reverse()
                            .map((n, i) => (
                              <li
                                key={i}
                                className="p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-100/60"
                              >
                                <span className="font-semibold text-emerald-700">
                                  ₹{n.amount}
                                </span>{" "}
                                backed by{" "}
                                <span className="font-medium">{n.backer}</span>
                              </li>
                            ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>

                {/* User Pill */}
                <div className="flex items-center gap-2 pl-2 pr-3 py-1 rounded-full bg-gray-50 border border-gray-200/80">
                  <span className="w-7 h-7 rounded-full bg-gradient-to-br from-emerald-500 to-green-600 text-white text-xs font-bold flex items-center justify-center uppercase">
                    {user.username?.charAt(0) || "U"}
                  </span>
                  <span className="text-sm font-medium text-gray-700 max-w-[110px] truncate">
                    {user.username}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-4 py-2 rounded-full text-sm font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200/70 transition-all duration-200"
                >
                  Logout
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-full text-sm font-semibold text-gray-700 hover:text-emerald-700 hover:bg-emerald-50/70 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 bg-gradient-to-r from-emerald-500 to-green-600 text-white text-sm font-semibold px-5 py-2.5 rounded-full hover:from-emerald-600 hover:to-green-700 shadow-md shadow-emerald-500/25 hover:shadow-lg hover:shadow-emerald-500/30 transition-all duration-200"
                >
                  <span>Get Started</span>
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
                      d="M13 7l5 5m0 0l-5 5m5-5H6"
                    />
                  </svg>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            aria-label="Toggle navigation menu"
            className="md:hidden p-2 rounded-xl text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 focus:outline-none transition-colors"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d={
                  menuOpen
                    ? "M6 18L18 6M6 6l12 12"
                    : "M4 6h16M4 12h16M4 18h16"
                }
              />
            </svg>
          </button>
        </div>

        {/* Mobile Menu */}
        {menuOpen && (
          <div className="md:hidden px-4 pb-4 pt-2 border-t border-gray-100 space-y-1.5">
            <Link
              to="/explore"
              onClick={() => setMenuOpen(false)}
              className={mobileLinkClass("/explore")}
            >
              Explore
            </Link>
            {(isAdmin || isCampaignOwner) && (
              <Link
                to="/create"
                onClick={() => setMenuOpen(false)}
                className={mobileLinkClass("/create")}
              >
                Create Campaign
              </Link>
            )}
            {user && (
              <Link
                to="/dashboard"
                onClick={() => setMenuOpen(false)}
                className={mobileLinkClass("/dashboard")}
              >
                Dashboard
              </Link>
            )}
            {isAdmin && (
              <Link
                to="/admin"
                onClick={() => setMenuOpen(false)}
                className={mobileLinkClass("/admin")}
              >
                Admin
              </Link>
            )}

            <div className="pt-2 mt-2 border-t border-gray-100 flex flex-col gap-2">
              {!user ? (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMenuOpen(false)}
                    className="block w-full text-center px-4 py-2.5 rounded-xl text-sm font-semibold text-gray-700 bg-gray-50 hover:bg-gray-100 transition"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMenuOpen(false)}
                    className="block w-full text-center bg-gradient-to-r from-emerald-500 to-green-600 text-white text-sm font-semibold px-5 py-2.5 rounded-xl hover:from-emerald-600 hover:to-green-700 shadow-md transition"
                  >
                    Get Started
                  </Link>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="block w-full text-center bg-rose-50 text-rose-600 border border-rose-200 text-sm font-semibold px-5 py-2.5 rounded-xl hover:bg-rose-100 transition"
                >
                  Logout ({user.username})
                </button>
              )}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
};

export default Navbar;
