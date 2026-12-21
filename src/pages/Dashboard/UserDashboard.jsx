import { useCallback, useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import axios from "../../utils/axiosInstance";
import socket from "../../components/Socket";
import PageHeader from "../../components/PageHeader";
import PageSkeleton from "../../components/PageSkeleton";
import { downloadAuthenticatedFile } from "../../utils/downloadFile";
import { useToast } from "../../context/ToastContext";

const ROLE_LABELS = {
  admin: "Administrator",
  campaignOwner: "Campaign Owner",
  backer: "Backer",
};

const CAMPAIGNS_PER_PAGE = 6;

export default function UserDashboard() {
  const user = useSelector((state) => state.auth.user);
  const toast = useToast();
  const [campaigns, setCampaigns] = useState([]);
  const [visibleCampaigns, setVisibleCampaigns] = useState(CAMPAIGNS_PER_PAGE);
  const [contributions, setContributions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState("");
  const [requestFeedback, setRequestFeedback] = useState({ type: "", text: "" });
  const [requestLoading, setRequestLoading] = useState(false);
  const [hasRequestedUpgrade, setHasRequestedUpgrade] = useState(false);
  const [downloadingId, setDownloadingId] = useState("");
  const [exportingCsv, setExportingCsv] = useState(false);

  const handleDownloadInvoice = async (txId) => {
    if (!txId || downloadingId) return;
    setDownloadingId(txId);
    setDashboardError("");
    try {
      await downloadAuthenticatedFile(
        `/invoice/${txId}`,
        `fundora-receipt-${txId}.pdf`
      );
      toast.success("Official PDF receipt downloaded.");
    } catch (err) {
      const msg = err.message || "Failed to download receipt. Please try again.";
      setDashboardError(msg);
      toast.error(msg);
    } finally {
      setDownloadingId("");
    }
  };

  const handleExportMyCsv = async () => {
    if (exportingCsv) return;
    setExportingCsv(true);
    setDashboardError("");
    try {
      await downloadAuthenticatedFile(
        "/me/export?format=csv",
        "fundora-my-contributions.csv"
      );
      toast.success("Contributions exported as CSV.");
    } catch (err) {
      const msg = err.message || "Failed to export CSV.";
      setDashboardError(msg);
      toast.error(msg);
    } finally {
      setExportingCsv(false);
    }
  };

  const sendUpgradeRequest = async () => {
    try {
      setRequestLoading(true);
      setRequestFeedback({ type: "", text: "" });
      await axios.post("/request-campaign-owner");
      setRequestFeedback({
        type: "success",
        text: "Your request has been submitted for admin review.",
      });
      setHasRequestedUpgrade(true);
    } catch (err) {
      setRequestFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to send request.",
      });
    } finally {
      setRequestLoading(false);
    }
  };

  const checkUpgradeRequestStatus = useCallback(async () => {
    if (user?.role !== "backer") return;
    try {
      const res = await axios.get("/check-upgrade-request");
      setHasRequestedUpgrade(Boolean(res.data?.requested));
    } catch (err) {
      console.error("Failed to check upgrade request:", err);
    }
  }, [user?.role]);

  const fetchDashboardData = useCallback(async () => {
    try {
      setDashboardError("");
      const [campaignRes, contributionRes] = await Promise.all([
        axios.get("/my-campaigns"),
        axios.get("/my-contributions"),
      ]);

      const realCampaigns = Array.isArray(campaignRes.data)
        ? campaignRes.data
        : [];

      const realContributions = Array.isArray(contributionRes.data)
        ? [...contributionRes.data]
        : [];

      realContributions.sort(
        (a, b) =>
          new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt)
      );

      setCampaigns(realCampaigns);
      setContributions(realContributions);
    } catch (err) {
      console.error("❌ Failed to fetch dashboard data:", err);
      setDashboardError("Failed to load your dashboard data. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
    checkUpgradeRequestStatus();

    const handleNewBacking = () => {
      fetchDashboardData();
    };

    const handleReconnect = () => {
      fetchDashboardData();
    };

    if (user && user._id) {
      socket.on("new_backing", handleNewBacking);
      socket.on("connect", handleReconnect);
    }

    return () => {
      socket.off("new_backing", handleNewBacking);
      socket.off("connect", handleReconnect);
    };
  }, [user, fetchDashboardData, checkUpgradeRequestStatus]);

  const isCampaignOwner =
    user?.role === "campaignOwner" || user?.role === "admin";

  const stats = useMemo(() => {
    const totalContributed = contributions.reduce(
      (sum, c) => sum + (Number(c.amount) || 0),
      0
    );
    const totalCampaignRaised = campaigns.reduce(
      (sum, c) => sum + (Number(c.raisedAmount) || 0),
      0
    );
    return {
      totalContributed,
      contributionCount: contributions.length,
      campaignCount: campaigns.length,
      totalCampaignRaised,
    };
  }, [campaigns, contributions]);

  if (loading) {
    return <PageSkeleton variant="dashboard" />;
  }

  return (
    <div className="bg-gray-50 min-h-screen">
      <PageHeader
        navProps={{
          items: [{ label: "Home", to: "/" }, { label: "Dashboard" }],
        }}
        kicker="Account Overview"
        title={user?.username || "Account Dashboard"}
        titleSuffix={
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-green-50 text-green-700 border border-green-200">
            {ROLE_LABELS[user?.role] || "Member"}
          </span>
        }
        description={user?.email || undefined}
        actions={
          <>
            {isCampaignOwner ? (
              <Link
                to="/create"
                state={{ from: { to: "/dashboard", label: "Dashboard" } }}
                className="px-4 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white text-sm font-semibold transition-colors"
              >
                Create Campaign
              </Link>
            ) : (
              <Link
                to="/explore"
                className="px-4 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white text-sm font-semibold transition-colors"
              >
                Explore Campaigns
              </Link>
            )}
            <Link
              to="/saved"
              className="px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 text-sm font-medium transition-colors"
            >
              Saved
            </Link>
            <Link
              to="/profile"
              className="px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 text-sm font-medium transition-colors"
            >
              Profile
            </Link>
            {isCampaignOwner && (
              <Link
                to="/analytics"
                state={{ from: { to: "/dashboard", label: "Dashboard" } }}
                className="px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 text-sm font-medium transition-colors"
              >
                Analytics
              </Link>
            )}
            {user?.role === "admin" && (
              <Link
                to="/admin"
                className="px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 text-sm font-medium transition-colors"
              >
                Admin Panel
              </Link>
            )}
          </>
        }
      />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 py-7 sm:py-8 space-y-8 animate-fade-in-up">
        {dashboardError && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm font-medium text-red-800">{dashboardError}</p>
            <button
              type="button"
              onClick={fetchDashboardData}
              className="px-3.5 py-1.5 rounded-lg bg-white border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50"
            >
              Retry
            </button>
          </div>
        )}

        {/* Summary Metrics */}
        <div
          className={`grid grid-cols-1 gap-4 ${
            isCampaignOwner ? "sm:grid-cols-3" : "sm:grid-cols-2"
          }`}
        >
          <div className="bg-white border border-gray-200 rounded-xl p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Total Contributed
            </p>
            <p className="text-2xl font-bold text-gray-900 mt-1">
              ₹{stats.totalContributed.toLocaleString("en-IN")}
            </p>
          </div>

          <div className="bg-white border border-gray-200 rounded-xl p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Contributions Made
            </p>
            <p className="text-2xl font-bold text-gray-900 mt-1">
              {stats.contributionCount}
            </p>
          </div>

          {isCampaignOwner && (
            <div className="bg-white border border-gray-200 rounded-xl p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Raised Across Your Campaigns
              </p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                ₹{stats.totalCampaignRaised.toLocaleString("en-IN")}
                <span className="text-sm font-normal text-gray-500 ml-2">
                  ({stats.campaignCount}{" "}
                  {stats.campaignCount === 1 ? "campaign" : "campaigns"})
                </span>
              </p>
            </div>
          )}
        </div>

        {/* Backer Upgrade Request */}
        {user?.role === "backer" && (
          <section className="bg-white border border-gray-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-gray-900">
                Want to launch your own campaign?
              </h2>
              <p className="text-sm text-gray-600 mt-0.5">
                Request Campaign Owner permissions from an administrator.
              </p>
              {requestFeedback.text && (
                <p
                  className={`text-xs font-medium mt-2 ${
                    requestFeedback.type === "success"
                      ? "text-green-700"
                      : "text-red-600"
                  }`}
                >
                  {requestFeedback.text}
                </p>
              )}
            </div>

            {hasRequestedUpgrade ? (
              <span className="inline-flex items-center px-4 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-sm font-medium whitespace-nowrap">
                Request Pending Review
              </span>
            ) : (
              <button
                type="button"
                onClick={sendUpgradeRequest}
                disabled={requestLoading}
                className="px-4 py-2 rounded-lg bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                {requestLoading
                  ? "Submitting..."
                  : "Request Campaign Owner Access"}
              </button>
            )}
          </section>
        )}

        {/* My Campaigns */}
        {isCampaignOwner && (
          <section id="campaigns">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-baseline gap-2.5">
                <h2 className="text-xl font-bold text-gray-900">Your Campaigns</h2>
                {campaigns.length > 0 && (
                  <span className="text-xs font-medium text-gray-500 tabular-nums">
                    Showing {Math.min(visibleCampaigns, campaigns.length)} of{" "}
                    {campaigns.length}
                  </span>
                )}
              </div>
              <Link
                to="/create"
                className="text-sm font-semibold text-green-700 hover:text-green-800"
              >
                + New Campaign
              </Link>
            </div>

            {campaigns.length === 0 ? (
              <div className="bg-white border border-dashed border-gray-300 rounded-xl p-8 text-center">
                <p className="text-sm text-gray-600 mb-4">
                  You have not created any campaigns yet.
                </p>
                <Link
                  to="/create"
                  className="inline-block px-4 py-2 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700"
                >
                  Launch Your First Campaign
                </Link>
              </div>
            ) : (
              <>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {campaigns.slice(0, visibleCampaigns).map((c) => {
                    const raised = Number(c.raisedAmount) || 0;
                    const goal = Number(c.goalAmount) || 0;
                    const pct =
                      goal > 0
                        ? Math.min(Math.round((raised / goal) * 100), 100)
                        : 0;
                    const pastDeadline =
                      c.deadline && new Date(c.deadline).getTime() <= Date.now();
                    const statusLabel =
                      c.status === "completed"
                        ? "Completed"
                        : c.status === "cancelled"
                        ? "Cancelled"
                        : pastDeadline
                        ? "Ended"
                        : "Active";

                    return (
                      <div
                        key={c._id}
                        className="group bg-white border border-gray-200 rounded-xl overflow-hidden hover:border-gray-300 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col"
                      >
                        <Link
                          to={`/campaign/${c._id}`}
                          className="relative aspect-[16/10] bg-gray-100 overflow-hidden block"
                        >
                          {c.image ? (
                            <img
                              src={c.image}
                              alt={c.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">
                              No cover image
                            </div>
                          )}
                          <span
                            className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md text-[11px] font-semibold backdrop-blur-sm shadow-sm ${
                              statusLabel === "Active"
                                ? "bg-green-600/90 text-white"
                                : "bg-gray-900/75 text-white"
                            }`}
                          >
                            {statusLabel}
                          </span>
                        </Link>
                        <div className="p-5 flex-1 flex flex-col">
                          <Link
                            to={`/campaign/${c._id}`}
                            className="text-base font-semibold text-gray-900 hover:text-green-700 mb-3 line-clamp-1"
                          >
                            {c.title}
                          </Link>
                          <div className="h-2 bg-gray-100 rounded-full overflow-hidden mb-2">
                            <div
                              className="h-full bg-green-600 rounded-full transition-all duration-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between text-xs text-gray-600 mb-4">
                            <span>
                              <strong className="text-gray-900 tabular-nums">
                                ₹{raised.toLocaleString("en-IN")}
                              </strong>{" "}
                              of ₹{goal.toLocaleString("en-IN")}
                            </span>
                            <span className="font-semibold text-green-700 tabular-nums">
                              {pct}%
                            </span>
                          </div>
                          <div className="mt-auto pt-3 border-t border-gray-100 flex items-center gap-2">
                            <Link
                              to={`/campaign/${c._id}`}
                              state={{
                                from: { to: "/dashboard", label: "Dashboard" },
                              }}
                              className="flex-1 text-center px-3 py-1.5 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 text-xs font-semibold text-gray-700"
                            >
                              View
                            </Link>
                            <Link
                              to={`/campaign/${c._id}/edit`}
                              state={{
                                from: { to: "/dashboard", label: "Dashboard" },
                              }}
                              className="flex-1 text-center px-3 py-1.5 rounded-lg border border-green-200 bg-green-50 hover:bg-green-100 text-xs font-semibold text-green-800"
                            >
                              Edit
                            </Link>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {campaigns.length > visibleCampaigns && (
                  <div className="mt-7 text-center">
                    <button
                      type="button"
                      onClick={() =>
                        setVisibleCampaigns((prev) => prev + CAMPAIGNS_PER_PAGE)
                      }
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white border border-gray-300 hover:border-green-300 hover:bg-green-50/40 text-sm font-semibold text-gray-800 hover:text-green-800 shadow-sm active:scale-[0.98] transition-all duration-200"
                    >
                      <span>Load More Campaigns</span>
                      <span className="text-xs font-medium text-gray-500 tabular-nums">
                        ({campaigns.length - visibleCampaigns} remaining)
                      </span>
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {/* My Contributions */}
        <section id="contributions">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-xl font-bold text-gray-900">
              Contribution History
            </h2>
            {contributions.length > 0 && (
              <button
                type="button"
                disabled={exportingCsv}
                onClick={handleExportMyCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-50 text-xs sm:text-sm font-semibold text-gray-800 transition-colors"
              >
                {exportingCsv ? "Exporting..." : "Export CSV"}
              </button>
            )}
          </div>

          {contributions.length === 0 ? (
            <div className="bg-white border border-dashed border-gray-300 rounded-xl p-8 text-center">
              <p className="text-sm text-gray-600 mb-4">
                You have not backed any campaigns yet.
              </p>
              <Link
                to="/explore"
                className="inline-block px-4 py-2 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700"
              >
                Explore Active Campaigns
              </Link>
            </div>
          ) : (
            <>
              {/* Desktop / Tablet Table */}
              <div className="hidden sm:block bg-white border border-gray-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[540px] text-left border-collapse">
                  <thead className="bg-gray-50 border-b border-gray-200 text-xs font-semibold uppercase tracking-wider text-gray-500">
                    <tr>
                      <th className="px-6 py-3.5">Campaign</th>
                      <th className="px-6 py-3.5">Amount</th>
                      <th className="px-6 py-3.5">Date</th>
                      <th className="px-6 py-3.5 text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-sm">
                    {contributions.map((c) => {
                      const txId = c._id || c.id;
                      const formattedDate =
                        c.date || c.createdAt
                          ? new Date(c.date || c.createdAt).toLocaleDateString(
                              "en-IN",
                              {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                              }
                            )
                          : "N/A";

                      return (
                        <tr key={txId} className="hover:bg-gray-50/70">
                          <td className="px-6 py-4 font-medium text-gray-900">
                            {c.campaignId ? (
                              <Link
                                to={`/campaign/${c.campaignId}`}
                                className="hover:text-green-700 hover:underline"
                              >
                                {c.title || c.campaign?.title}
                              </Link>
                            ) : (
                              c.title || c.campaign?.title
                            )}
                          </td>
                          <td className="px-6 py-4 font-semibold text-gray-900 tabular-nums">
                            ₹{Number(c.amount || 0).toLocaleString("en-IN")}
                          </td>
                          <td className="px-6 py-4 text-gray-600">
                            {formattedDate}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button
                              type="button"
                              disabled={downloadingId === txId}
                              onClick={() => handleDownloadInvoice(txId)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-green-200 bg-green-50/70 hover:bg-green-100 text-xs font-semibold text-green-800 transition-colors disabled:opacity-50"
                            >
                              {downloadingId === txId
                                ? "Preparing..."
                                : "PDF Receipt"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                </div>
              </div>

              {/* Mobile Stacked Cards */}
              <div className="sm:hidden space-y-3">
                {contributions.map((c) => {
                  const txId = c._id || c.id;
                  const formattedDate =
                    c.date || c.createdAt
                      ? new Date(c.date || c.createdAt).toLocaleDateString(
                          "en-IN",
                          {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          }
                        )
                      : "N/A";

                  return (
                    <div
                      key={txId}
                      className="bg-white border border-gray-200 rounded-xl p-4 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        {c.campaignId ? (
                          <Link
                            to={`/campaign/${c.campaignId}`}
                            className="text-sm font-semibold text-gray-900 hover:text-green-700 hover:underline"
                          >
                            {c.title || c.campaign?.title}
                          </Link>
                        ) : (
                          <p className="text-sm font-semibold text-gray-900">
                            {c.title || c.campaign?.title}
                          </p>
                        )}
                        <span className="text-sm font-bold text-green-700 whitespace-nowrap tabular-nums">
                          ₹{Number(c.amount || 0).toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-gray-500 pt-1">
                        <span>{formattedDate}</span>
                        <button
                          type="button"
                          disabled={downloadingId === txId}
                          onClick={() => handleDownloadInvoice(txId)}
                          className="font-semibold text-green-700 hover:underline disabled:opacity-50"
                        >
                          {downloadingId === txId
                            ? "Preparing..."
                            : "PDF Receipt"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
