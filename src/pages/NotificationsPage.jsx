import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "../utils/axiosInstance";
import PageHeader from "../components/PageHeader";
import PageSkeleton from "../components/PageSkeleton";

export default function NotificationsPage() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState("");
  const [showClearModal, setShowClearModal] = useState(false);

  const fetchList = useCallback(async (nextFilter = filter, nextPage = page) => {
    setLoading(true);
    setError("");
    try {
      const res = await axios.get(
        `/notifications?filter=${nextFilter}&page=${nextPage}&limit=15`
      );
      setItems(Array.isArray(res.data?.notifications) ? res.data.notifications : []);
      setUnreadCount(res.data?.unreadCount || 0);
      setTotal(res.data?.total || 0);
      setTotalPages(res.data?.totalPages || 1);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load notifications.");
    } finally {
      setLoading(false);
      setHasLoaded(true);
    }
  }, [filter, page]);

  useEffect(() => {
    fetchList(filter, page);
  }, [filter, page, fetchList]);

  const handleMarkRead = async (notif) => {
    if (!notif.isRead) {
      try {
        await axios.patch(`/notifications/${notif._id}/read`);
        setItems((prev) =>
          prev.map((n) => (n._id === notif._id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((c) => Math.max(c - 1, 0));
      } catch (err) {
        console.warn("Failed to mark read:", err.message);
      }
    }
    if (notif.campaignId) {
      navigate(`/campaign/${notif.campaignId}`);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await axios.patch("/notifications/read-all");
      fetchList(filter, page);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update notifications.");
    }
  };

  const handleClearAll = async () => {
    try {
      await axios.delete("/notifications");
      setShowClearModal(false);
      setPage(1);
      fetchList(filter, 1);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to clear notifications.");
      setShowClearModal(false);
    }
  };

  if (loading && !hasLoaded) {
    return <PageSkeleton variant="list" />;
  }

  return (
    <div className="bg-gray-50 min-h-screen">
      <PageHeader
        navProps={{
          backTo: "/",
          backLabel: "Home",
          items: [{ label: "Home", to: "/" }, { label: "Notifications" }],
        }}
        kicker="Activity Log"
        title="Notifications"
        description="Pledge alerts and campaign milestone updates in one place."
        actions={
          <>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="px-3.5 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-xs font-semibold text-gray-700"
              >
                Mark all read
              </button>
            )}
            {total > 0 && (
              <button
                type="button"
                onClick={() => setShowClearModal(true)}
                className="px-3.5 py-2 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-xs font-semibold text-red-700"
              >
                Clear all
              </button>
            )}
          </>
        }
      />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 py-7 sm:py-8 animate-fade-in-up">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Filter & Summary Rail */}
          <aside className="lg:col-span-3 space-y-4 lg:sticky lg:top-24">
            <div className="bg-white border border-gray-200 rounded-2xl p-3 sm:p-5 flex lg:flex-col gap-2 lg:gap-3 overflow-x-auto no-scrollbar lg:overflow-visible">
              <p className="hidden lg:block text-xs font-bold uppercase tracking-wider text-gray-500">
                Filter
              </p>
              <button
                type="button"
                onClick={() => {
                  setFilter("all");
                  setPage(1);
                }}
                className={`shrink-0 lg:w-full flex items-center justify-between gap-2 px-3.5 py-2 lg:py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                  filter === "all"
                    ? "bg-green-50 text-green-800 border border-green-200"
                    : "text-gray-700 hover:bg-gray-50 border border-transparent"
                }`}
              >
                <span>All Notifications</span>
                <span className="text-xs tabular-nums text-gray-500">
                  {filter === "all" ? total : "—"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFilter("unread");
                  setPage(1);
                }}
                className={`shrink-0 lg:w-full flex items-center justify-between gap-2 px-3.5 py-2 lg:py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                  filter === "unread"
                    ? "bg-green-50 text-green-800 border border-green-200"
                    : "text-gray-700 hover:bg-gray-50 border border-transparent"
                }`}
              >
                <span>Unread</span>
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-green-600 text-white tabular-nums">
                  {unreadCount}
                </span>
              </button>
            </div>

            <div className="hidden lg:block bg-white border border-gray-200 rounded-2xl p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-3">
                Summary
              </p>
              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                  <p className="text-xl font-extrabold text-gray-950 tabular-nums">
                    {total}
                  </p>
                  <p className="text-[11px] font-medium text-gray-500 mt-0.5">
                    Showing
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-green-50/70 border border-green-100">
                  <p className="text-xl font-extrabold text-green-700 tabular-nums">
                    {unreadCount}
                  </p>
                  <p className="text-[11px] font-medium text-gray-500 mt-0.5">
                    Unread
                  </p>
                </div>
              </div>
            </div>
          </aside>

          {/* Main Activity Stream */}
          <div className="lg:col-span-9">
            {error && (
              <div className="mb-5 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
                {error}
              </div>
            )}

            {loading ? (
              <div className="space-y-3 animate-pulse">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-20 bg-gray-200 rounded-2xl" />
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="bg-white border border-dashed border-gray-300 rounded-2xl p-12 text-center">
                <h2 className="text-lg font-bold text-gray-900 mb-1">
                  {filter === "unread" ? "All caught up" : "No notifications yet"}
                </h2>
                <p className="text-sm text-gray-600">
                  {filter === "unread"
                    ? "You have no unread notifications."
                    : "Backing alerts and milestone updates from campaigns you support will appear here."}
                </p>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {items.map((n) => (
                  <li key={n._id}>
                    <button
                      type="button"
                      onClick={() => handleMarkRead(n)}
                      className={`w-full text-left p-5 rounded-2xl border transition-all ${
                        n.isRead
                          ? "bg-white border-gray-200 hover:border-gray-300"
                          : "bg-green-50/70 border-green-200 hover:bg-green-50"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-sm sm:text-base text-gray-900">
                            {Number(n.amount) > 0 ? (
                              <>
                                <span className="font-extrabold text-green-700 tabular-nums">
                                  ₹{Number(n.amount).toLocaleString("en-IN")}
                                </span>{" "}
                                contributed by{" "}
                                <span className="font-semibold">{n.backer}</span>
                              </>
                            ) : (
                              <span className="font-bold text-gray-950">
                                {n.message || "Campaign update posted"}
                              </span>
                            )}
                          </p>
                          {n.campaignTitle && (
                            <p className="text-xs font-medium text-gray-600 mt-1">
                              Campaign:{" "}
                              <span className="text-gray-800">{n.campaignTitle}</span>
                            </p>
                          )}
                          {Number(n.amount) > 0 && n.message && (
                            <p className="text-sm text-gray-600 mt-1 italic">
                              &ldquo;{n.message}&rdquo;
                            </p>
                          )}
                        </div>

                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          {!n.isRead && (
                            <span className="w-2.5 h-2.5 rounded-full bg-green-600" />
                          )}
                          {n.createdAt && (
                            <span className="text-xs text-gray-400 whitespace-nowrap">
                              {new Date(n.createdAt).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(p - 1, 1))}
                  className="px-4 py-2 rounded-lg border border-gray-300 bg-white disabled:opacity-50 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Previous
                </button>
                <span className="text-sm text-gray-600 tabular-nums">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                  className="px-4 py-2 rounded-lg border border-gray-300 bg-white disabled:opacity-50 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {showClearModal && (
        <div
          className="fixed inset-0 z-50 bg-gray-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="animate-fade-in bg-white border border-gray-200 rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 shadow-xl">
            <h3 className="text-lg font-bold text-gray-950 mb-2">
              Clear all notifications?
            </h3>
            <p className="text-sm text-gray-600 mb-6">
              This removes all notifications from your account permanently.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowClearModal(false)}
                className="px-4 py-2 rounded-lg border border-gray-300 bg-white text-sm font-medium text-gray-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleClearAll}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold"
              >
                Clear All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

