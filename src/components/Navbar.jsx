import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { clearUser } from "../redux/slices/authSlice";
import axios from "../utils/axiosInstance";
import socket from "./Socket";

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const notifRef = useRef(null);
  const accountRef = useRef(null);

  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);

  const isAdmin = user?.role === "admin";
  const isCampaignOwner = user?.role === "campaignOwner";
  const canManage = isAdmin || isCampaignOwner;

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const fetchNotifications = useCallback(async () => {
    if (!user?._id) return;
    setNotifLoading(true);
    try {
      const res = await axios.get("/notifications?limit=15");
      if (Array.isArray(res.data?.notifications)) {
        setNotifications(res.data.notifications);
      }
    } catch (err) {
      console.warn("Failed to load notifications:", err.message);
    } finally {
      setNotifLoading(false);
    }
  }, [user?._id]);

  useEffect(() => {
    if (location.pathname === "/explore") {
      const params = new URLSearchParams(location.search);
      setSearchQuery(params.get("q") || "");
    } else {
      setSearchQuery("");
    }
    setShowAccountMenu(false);
    setShowNotifications(false);
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!user?._id) {
      setNotifications([]);
      return;
    }

    fetchNotifications();

    const listener = (data) => {
      if (!data) return;
      const incoming = {
        _id: data._id || `live-${data.transactionId || Date.now()}`,
        campaignId: data.campaignId || null,
        campaignTitle: data.campaignTitle || "Campaign",
        transactionId: data.transactionId || null,
        backer: data.backer || "Supporter",
        amount: Number(data.amount) || 0,
        message: data.message || "",
        type: data.type || "success",
        isRead: false,
        createdAt: data.createdAt || new Date().toISOString(),
      };

      setNotifications((prev) => {
        const alreadyExists = prev.some(
          (item) =>
            (incoming._id && item._id === incoming._id) ||
            (incoming.transactionId &&
              item.transactionId === incoming.transactionId)
        );
        if (alreadyExists) return prev;
        return [incoming, ...prev].slice(0, 15);
      });
    };

    const handleReconnect = () => {
      fetchNotifications();
    };

    socket.on("new_backing", listener);
    socket.on("connect", handleReconnect);

    return () => {
      socket.off("new_backing", listener);
      socket.off("connect", handleReconnect);
    };
  }, [user?._id, fetchNotifications]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setShowAccountMenu(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setShowNotifications(false);
        setShowAccountMenu(false);
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleToggleNotifications = () => {
    setMenuOpen(false);
    setShowAccountMenu(false);
    setShowNotifications((prev) => {
      const next = !prev;
      if (next) fetchNotifications();
      return next;
    });
  };

  const handleMarkAllRead = async () => {
    try {
      await axios.patch("/notifications/read-all");
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (err) {
      console.warn("Failed to mark notifications read:", err.message);
    }
  };

  const handleClearNotifications = async () => {
    try {
      await axios.delete("/notifications");
      setNotifications([]);
    } catch (err) {
      console.warn("Failed to clear notifications:", err.message);
    }
  };

  const handleNotificationClick = async (notif) => {
    if (!notif.isRead && notif._id && !String(notif._id).startsWith("live-")) {
      try {
        await axios.patch(`/notifications/${notif._id}/read`);
        setNotifications((prev) =>
          prev.map((n) => (n._id === notif._id ? { ...n, isRead: true } : n))
        );
      } catch (err) {
        console.warn("Failed to mark notification read:", err.message);
      }
    }
    setShowNotifications(false);
    if (notif.campaignId) {
      navigate(`/campaign/${notif.campaignId}`);
    }
  };

  const handleLogout = async () => {
    try {
      await axios.post("/logout");
      dispatch(clearUser());
      setNotifications([]);
      setShowAccountMenu(false);
      setMenuOpen(false);
      if (socket.connected) {
        socket.disconnect();
      }
      navigate("/");
    } catch (err) {
      console.error("Logout failed", err);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setMenuOpen(false);
    navigate(
      trimmed ? `/explore?q=${encodeURIComponent(trimmed)}` : "/explore"
    );
  };

  const formatNotifDate = (dateStr) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const renderNotificationPanelContent = () => (
    <>
      <div className="flex items-center justify-between pb-2.5 mb-2 border-b border-gray-100">
        <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
          Notifications {unreadCount > 0 ? `(${unreadCount})` : ""}
        </span>
        {notifications.length > 0 && (
          <div className="flex items-center gap-3">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-xs text-green-700 hover:underline font-medium"
              >
                Mark read
              </button>
            )}
            <button
              type="button"
              onClick={handleClearNotifications}
              className="text-xs text-gray-500 hover:text-red-600 font-medium"
            >
              Clear
            </button>
          </div>
        )}
      </div>
      {notifLoading && notifications.length === 0 ? (
        <p className="text-sm text-gray-500 py-4 text-center">Loading...</p>
      ) : notifications.length === 0 ? (
        <p className="text-sm text-gray-500 py-4 text-center">
          No notifications yet
        </p>
      ) : (
        <ul className="space-y-1.5 max-h-64 overflow-y-auto">
          {notifications.slice(0, 6).map((n) => (
            <li key={n._id}>
              <button
                type="button"
                onClick={() => handleNotificationClick(n)}
                className={`w-full text-left p-2.5 rounded-lg border transition-colors ${
                  n.isRead
                    ? "bg-white border-gray-100 hover:bg-gray-50"
                    : "bg-green-50/70 border-green-200/70 hover:bg-green-50"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm text-gray-800 leading-snug">
                    {Number(n.amount) > 0 ? (
                      <>
                        <span className="font-bold text-green-700 tabular-nums">
                          ₹{Number(n.amount).toLocaleString("en-IN")}
                        </span>{" "}
                        from <span className="font-semibold">{n.backer}</span>
                      </>
                    ) : (
                      <span className="font-semibold text-gray-900">
                        {n.message || "Campaign update"}
                      </span>
                    )}
                  </p>
                  {!n.isRead && (
                    <span
                      aria-label="Unread"
                      className="w-2 h-2 rounded-full bg-green-600 shrink-0 mt-1.5"
                    />
                  )}
                </div>
                {n.campaignTitle && (
                  <p className="text-xs font-medium text-gray-600 mt-0.5 truncate">
                    on {n.campaignTitle}
                  </p>
                )}
                {Number(n.amount) > 0 && n.message && (
                  <p className="text-xs text-gray-500 mt-0.5 line-clamp-1 italic">
                    &ldquo;{n.message}&rdquo;
                  </p>
                )}
                {n.createdAt && (
                  <p className="text-[11px] text-gray-400 mt-1">
                    {formatNotifDate(n.createdAt)}
                  </p>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="pt-2.5 mt-2 border-t border-gray-100 text-center">
        <Link
          to="/notifications"
          onClick={() => setShowNotifications(false)}
          className="text-xs font-semibold text-green-700 hover:underline"
        >
          View all notifications →
        </Link>
      </div>
    </>
  );

  const startCampaignPath = canManage
    ? "/create"
    : user
    ? "/dashboard"
    : "/register";

  const isActive = (path) =>
    path === "/"
      ? location.pathname === "/" && !location.hash
      : location.pathname === path;
  const isHowItWorksActive =
    location.pathname === "/" && location.hash === "#how-it-works";

  const navLinkClass = (path) =>
    `relative py-1 text-sm font-medium transition-colors duration-200 whitespace-nowrap after:content-[''] after:absolute after:left-0 after:-bottom-0.5 after:h-0.5 after:bg-green-600 after:transition-all after:duration-200 ${
      isActive(path)
        ? "text-green-600 font-semibold after:w-full"
        : "text-gray-600 hover:text-gray-900 after:w-0 hover:after:w-full"
    }`;

  const mobileLinkClass = (path) =>
    `block py-2 text-sm font-medium transition-colors ${
      isActive(path)
        ? "text-green-600 font-semibold"
        : "text-gray-700 hover:text-gray-900"
    }`;

  return (
    <header className="sticky top-0 z-50 w-full bg-white/95 backdrop-blur-md border-b border-gray-200 transition-shadow">
      <nav className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 h-16 flex items-center justify-between gap-4">
        {/* Left: Brand + Primary Navigation */}
        <div className="flex items-center gap-8 lg:gap-9">
          <Link
            to="/"
            onClick={() => setMenuOpen(false)}
            className="text-2xl sm:text-[1.7rem] font-extrabold tracking-tight text-gray-950 hover:text-green-700 transition-colors shrink-0"
          >
            Fund<span className="text-green-600">ora</span>
          </Link>

          <div className="hidden lg:flex items-center gap-5 xl:gap-6">
            <Link to="/explore" className={navLinkClass("/explore")}>
              Explore
            </Link>

            <Link to="/creators" className={navLinkClass("/creators")}>
              Creators
            </Link>

            {!canManage && (
              <Link
                to="/#how-it-works"
                className={`relative py-1 text-sm font-medium transition-colors duration-200 whitespace-nowrap after:content-[''] after:absolute after:left-0 after:-bottom-0.5 after:h-0.5 after:bg-green-600 after:transition-all after:duration-200 ${
                  isHowItWorksActive
                    ? "text-green-600 font-semibold after:w-full"
                    : "text-gray-600 hover:text-gray-900 after:w-0 hover:after:w-full"
                }`}
              >
                How it Works
              </Link>
            )}

            {!user ? (
              <Link to={startCampaignPath} className={navLinkClass("")}>
                Start a Campaign
              </Link>
            ) : (
              <Link to="/dashboard" className={navLinkClass("/dashboard")}>
                Dashboard
              </Link>
            )}

            {canManage && (
              <>
                <Link to="/create" className={navLinkClass("/create")}>
                  Create
                </Link>
                <Link to="/analytics" className={navLinkClass("/analytics")}>
                  Analytics
                </Link>
              </>
            )}

            {isAdmin && (
              <Link to="/admin" className={navLinkClass("/admin")}>
                Admin
              </Link>
            )}
          </div>
        </div>

        {/* Right: Search + Account Controls (Desktop) */}
        <div className="hidden lg:flex items-center gap-3 xl:gap-4">
          <form onSubmit={handleSearchSubmit} className="relative hidden xl:block">
            <label htmlFor="nav-search" className="sr-only">
              Search campaigns
            </label>
            <svg
              className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M21 21l-4.35-4.35M10.5 18a7.5 7.5 0 100-15 7.5 7.5 0 000 15z"
              />
            </svg>
            <input
              id="nav-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search campaigns..."
              className="w-56 pl-9 pr-3 py-1.5 rounded-lg border border-gray-200 bg-gray-50 text-sm text-gray-900 placeholder-gray-400 focus:bg-white focus:border-green-600 focus:ring-1 focus:ring-green-600 transition-colors"
            />
          </form>

          <div className="h-4 w-px bg-gray-200 hidden xl:block" />

          {user ? (
            <div className="flex items-center gap-2.5">
              {/* Notification Bell */}
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={handleToggleNotifications}
                  aria-label="Notifications"
                  aria-expanded={showNotifications}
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
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 bg-green-600 text-white text-[10px] font-semibold rounded-full min-w-[16px] h-4 px-1 flex items-center justify-center tabular-nums">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </button>

                {showNotifications && (
                  <div className="animate-fade-in absolute right-0 mt-2.5 w-80 bg-white border border-gray-200 shadow-lg rounded-xl p-3.5 z-50">
                    {renderNotificationPanelContent()}
                  </div>
                )}
              </div>

              {/* Account Dropdown */}
              <div className="relative" ref={accountRef}>
                <button
                  type="button"
                  onClick={() => {
                    setShowNotifications(false);
                    setShowAccountMenu((prev) => !prev);
                  }}
                  aria-expanded={showAccountMenu}
                  className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-lg border border-gray-200 bg-gray-50/70 hover:bg-gray-100 transition-colors"
                >
                  {user.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.username}
                      className="w-6 h-6 rounded-md object-cover"
                    />
                  ) : (
                    <span className="w-6 h-6 rounded-md bg-green-600 text-white text-xs font-bold flex items-center justify-center uppercase">
                      {user.username?.charAt(0) || "U"}
                    </span>
                  )}
                  <span className="text-sm font-medium text-gray-800 max-w-[110px] truncate">
                    {user.username}
                  </span>
                  <svg
                    className={`w-3.5 h-3.5 text-gray-400 transition-transform ${
                      showAccountMenu ? "rotate-180" : ""
                    }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </button>

                {showAccountMenu && (
                  <div className="animate-fade-in absolute right-0 mt-2.5 w-56 bg-white border border-gray-200 shadow-lg rounded-xl py-2 z-50">
                    <div className="px-4 py-2 border-b border-gray-100">
                      <p className="text-sm font-bold text-gray-950 truncate">
                        {user.username}
                      </p>
                      <p className="text-xs text-gray-500 capitalize">
                        {user.role === "campaignOwner"
                          ? "Campaign Owner"
                          : user.role}
                      </p>
                    </div>
                    <div className="py-1 text-sm">
                      <Link
                        to="/saved"
                        className="block px-4 py-2 text-gray-700 hover:bg-gray-50 hover:text-gray-950"
                      >
                        Saved Campaigns
                      </Link>
                      <Link
                        to="/notifications"
                        className="block px-4 py-2 text-gray-700 hover:bg-gray-50 hover:text-gray-950"
                      >
                        Notifications
                      </Link>
                      <Link
                        to="/profile"
                        className="block px-4 py-2 text-gray-700 hover:bg-gray-50 hover:text-gray-950"
                      >
                        Profile Settings
                      </Link>
                      {canManage && (
                        <Link
                          to={`/creator/${user._id}`}
                          className="block px-4 py-2 text-gray-700 hover:bg-gray-50 hover:text-gray-950"
                        >
                          My Creator Profile
                        </Link>
                      )}
                    </div>
                    <div className="pt-1 border-t border-gray-100">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full text-left px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
                      >
                        Logout
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                to="/login"
                className="px-3 py-1.5 text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-lg bg-green-600 text-white text-sm font-semibold hover:bg-green-700 active:scale-[0.98] transition-all duration-200 whitespace-nowrap"
              >
                Register
              </Link>
            </div>
          )}
        </div>

        {/* Mobile & Tablet Controls */}
        <div className="flex items-center gap-2 lg:hidden">
          {user && (
            <button
              type="button"
              onClick={handleToggleNotifications}
              aria-label="Notifications"
              aria-expanded={showNotifications}
              className="relative p-2 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors"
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
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 bg-green-600 text-white text-[10px] font-semibold rounded-full min-w-[15px] h-3.5 px-1 flex items-center justify-center tabular-nums">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            className="p-2 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100 focus:outline-none transition-colors"
            onClick={() => {
              setShowNotifications(false);
              setMenuOpen((prev) => !prev);
            }}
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
        </div>
      </nav>

      {/* Mobile Notifications Panel */}
      {showNotifications && user && (
        <div className="animate-fade-in lg:hidden bg-white border-t border-gray-100 px-4 py-3 max-h-[calc(100vh-4rem)] overflow-y-auto">
          {renderNotificationPanelContent()}
        </div>
      )}

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="animate-fade-in lg:hidden bg-white border-t border-gray-100 px-4 py-3 space-y-2 max-h-[calc(100vh-4rem)] overflow-y-auto">
          <form onSubmit={handleSearchSubmit}>
            <label htmlFor="mobile-nav-search" className="sr-only">
              Search campaigns
            </label>
            <input
              id="mobile-nav-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search campaigns..."
              className="w-full px-3.5 py-2 rounded-lg border border-gray-200 bg-gray-50 text-sm text-gray-900 placeholder-gray-400 focus:bg-white focus:border-green-600"
            />
          </form>

          <div className="space-y-1">
            <Link to="/explore" className={mobileLinkClass("/explore")}>
              Explore
            </Link>
            <Link to="/creators" className={mobileLinkClass("/creators")}>
              Creators
            </Link>
            <Link
              to="/#how-it-works"
              className={`block py-2 text-sm font-medium transition-colors ${
                isHowItWorksActive
                  ? "text-green-600 font-semibold"
                  : "text-gray-700 hover:text-gray-900"
              }`}
            >
              How it Works
            </Link>
            <Link
              to={startCampaignPath}
              className={mobileLinkClass(
                startCampaignPath === "/create" ? "/create" : ""
              )}
            >
              {canManage ? "Create Campaign" : "Start a Campaign"}
            </Link>
            {user && (
              <>
                <Link to="/dashboard" className={mobileLinkClass("/dashboard")}>
                  Dashboard
                </Link>
                <Link to="/saved" className={mobileLinkClass("/saved")}>
                  Saved Campaigns
                </Link>
                <Link
                  to="/notifications"
                  className={mobileLinkClass("/notifications")}
                >
                  Notifications
                </Link>
                <Link to="/profile" className={mobileLinkClass("/profile")}>
                  Profile Settings
                </Link>
              </>
            )}
            {canManage && (
              <>
                <Link
                  to={`/creator/${user._id}`}
                  className={mobileLinkClass(`/creator/${user._id}`)}
                >
                  My Creator Profile
                </Link>
                <Link to="/analytics" className={mobileLinkClass("/analytics")}>
                  Analytics
                </Link>
              </>
            )}
            {isAdmin && (
              <Link to="/admin" className={mobileLinkClass("/admin")}>
                Admin Panel
              </Link>
            )}
          </div>

          <div className="pt-3 mt-2 border-t border-gray-100 flex items-center gap-3">
            {!user ? (
              <>
                <Link
                  to="/login"
                  className="flex-1 text-center py-2 rounded-lg text-sm font-medium text-gray-700 border border-gray-200 hover:bg-gray-50 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="flex-1 text-center py-2 rounded-lg text-sm font-medium bg-green-600 text-white hover:bg-green-700 transition-colors"
                >
                  Register
                </Link>
              </>
            ) : (
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-2 rounded-lg text-sm font-medium text-red-600 border border-red-200 hover:bg-red-50 transition-colors"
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
