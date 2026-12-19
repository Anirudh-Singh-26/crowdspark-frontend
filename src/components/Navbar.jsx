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
    `text-sm font-medium transition-colors ${
      isActive(path)
        ? "text-green-600"
        : "text-gray-600 hover:text-gray-900"
    }`;

  const mobileLinkClass = (path) =>
    `block py-2 text-sm font-medium transition-colors ${
      isActive(path)
        ? "text-green-600"
        : "text-gray-700 hover:text-gray-900"
    }`;

  return (
    <header className="sticky top-0 z-50 w-full bg-white/90 backdrop-blur-md border-b border-gray-200/80">
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Brand */}
        <Link
          to="/"
          onClick={() => setMenuOpen(false)}
          className="text-xl font-bold tracking-tight text-green-600 hover:text-green-700 transition-colors"
        >
          Fundora
        </Link>

        {/* Desktop Nav & Actions */}
        <div className="hidden md:flex items-center gap-7">
          <div className="flex items-center gap-6">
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

          <div className="h-4 w-px bg-gray-200" />

          {user ? (
            <div className="flex items-center gap-4">
              {/* Notification Bell */}
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => setShowNotifications((prev) => !prev)}
                  aria-label="Notifications"
                  className="relative p-1.5 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors"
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
                      strokeWidth="1.8"
                      d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                    />
                  </svg>
                  {notifications.length > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 bg-green-600 text-white text-[10px] font-semibold rounded-full min-w-[16px] h-4 px-1 flex items-center justify-center">
                      {notifications.length}
                    </span>
                  )}
                </button>

                {showNotifications && (
                  <div className="absolute right-0 mt-2.5 w-72 bg-white border border-gray-200 shadow-lg rounded-xl p-3.5 z-50">
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-gray-100">
                      <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        Notifications
                      </span>
                      {notifications.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setNotifications([])}
                          className="text-xs text-green-600 hover:underline font-medium"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    {notifications.length === 0 ? (
                      <p className="text-sm text-gray-500 py-2 text-center">
                        No new notifications
                      </p>
                    ) : (
                      <ul className="text-sm text-gray-700 space-y-2 max-h-60 overflow-y-auto">
                        {notifications
                          .slice(-5)
                          .reverse()
                          .map((n, i) => (
                            <li
                              key={i}
                              className="p-2 rounded-lg bg-gray-50 border border-gray-100"
                            >
                              <span className="font-semibold text-green-700">
                                ₹{n.amount}
                              </span>{" "}
                              from <span className="font-medium">{n.backer}</span>
                            </li>
                          ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              <span className="text-sm font-medium text-gray-700 max-w-[120px] truncate">
                {user.username}
              </span>

              <button
                type="button"
                onClick={handleLogout}
                className="px-3.5 py-1.5 rounded-lg text-sm font-medium text-gray-700 border border-gray-200 hover:bg-gray-50 hover:text-gray-900 transition-colors"
              >
                Logout
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-4">
              <Link
                to="/login"
                className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 transition-colors"
              >
                Register
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          aria-label="Toggle navigation menu"
          className="md:hidden p-2 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100 focus:outline-none transition-colors"
          onClick={() => setMenuOpen((prev) => !prev)}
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
              d={
                menuOpen
                  ? "M6 18L18 6M6 6l12 12"
                  : "M4 6h16M4 12h16M4 18h16"
              }
            />
          </svg>
        </button>
      </nav>

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="md:hidden bg-white border-t border-gray-100 px-4 py-3 space-y-1">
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

          <div className="pt-3 mt-2 border-t border-gray-100 flex items-center gap-3">
            {!user ? (
              <>
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className="flex-1 text-center py-2 rounded-lg text-sm font-medium text-gray-700 border border-gray-200 hover:bg-gray-50 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMenuOpen(false)}
                  className="flex-1 text-center py-2 rounded-lg text-sm font-medium bg-green-600 text-white hover:bg-green-700 transition-colors"
                >
                  Register
                </Link>
              </>
            ) : (
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-2 rounded-lg text-sm font-medium text-gray-700 border border-gray-200 hover:bg-gray-50 transition-colors"
              >
                Logout ({user.username})
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
