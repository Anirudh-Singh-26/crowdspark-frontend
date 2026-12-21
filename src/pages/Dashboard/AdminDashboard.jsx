import { useCallback, useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import axios from "../../utils/axiosInstance";
import PageHeader from "../../components/PageHeader";
import PageSkeleton from "../../components/PageSkeleton";
import { useToast } from "../../context/ToastContext";
import { downloadAuthenticatedFile } from "../../utils/downloadFile";
import { normalizeCategory } from "../../utils/categories";

const ROLE_LABELS = {
  backer: "Backer",
  campaignOwner: "Campaign Owner",
  admin: "Admin",
};

function formatCompactINR(amount) {
  const n = Number(amount) || 0;
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(1).replace(/\.0$/, "")}Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(1).replace(/\.0$/, "")}L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(1).replace(/\.0$/, "")}K`;
  return `₹${n}`;
}

const STATUS_BADGE = {
  active: "bg-green-50 text-green-700 border-green-200",
  completed: "bg-gray-100 text-gray-700 border-gray-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
};

function StatusDonut({ active, completed, cancelled }) {
  const total = active + completed + cancelled;
  const radius = 50;
  const circumference = 2 * Math.PI * radius;

  const segments = [
    { label: "Active", count: active, color: "#16a34a", dot: "bg-green-600" },
    {
      label: "Completed",
      count: completed,
      color: "#475569",
      dot: "bg-slate-600",
    },
    {
      label: "Cancelled",
      count: cancelled,
      color: "#dc2626",
      dot: "bg-red-600",
    },
  ];

  const arcs = segments.reduce((acc, seg) => {
    const prevEnd = acc.length > 0 ? acc[acc.length - 1].end : 0;
    const fraction = total > 0 ? seg.count / total : 0;
    const dash = fraction * circumference;
    acc.push({
      ...seg,
      dash,
      offset: -prevEnd,
      end: prevEnd + dash,
    });
    return acc;
  }, []);

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-36 h-36 shrink-0">
        <svg viewBox="0 0 128 128" className="w-full h-full -rotate-90">
          <circle
            cx="64"
            cy="64"
            r={radius}
            fill="none"
            stroke="#e5e7eb"
            strokeWidth="16"
          />
          {total > 0 &&
            arcs.map((seg) =>
              seg.dash > 0 ? (
                <circle
                  key={seg.label}
                  cx="64"
                  cy="64"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="16"
                  strokeDasharray={`${seg.dash} ${circumference}`}
                  strokeDashoffset={seg.offset}
                />
              ) : null
            )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-extrabold text-gray-950 tabular-nums leading-none">
            {total}
          </span>
          <span className="text-[11px] font-medium text-gray-500 mt-1">
            Total
          </span>
        </div>
      </div>

      <ul className="w-full space-y-2.5 text-sm">
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((seg.count / total) * 100) : 0;
          return (
            <li
              key={seg.label}
              className="flex items-center justify-between gap-3"
            >
              <span className="inline-flex items-center gap-2 text-gray-700 font-medium">
                <span className={`w-2.5 h-2.5 rounded-full ${seg.dot}`} />
                {seg.label}
              </span>
              <span className="font-bold text-gray-950 tabular-nums">
                {seg.count}{" "}
                <span className="text-xs font-normal text-gray-500">
                  ({pct}%)
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function AdminDashboard() {
  const currentUser = useSelector((state) => state.auth.user);
  const toast = useToast();

  const [campaigns, setCampaigns] = useState([]);
  const [users, setUsers] = useState([]);
  const [requests, setRequests] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [analytics, setAnalytics] = useState(null);

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("all");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const [confirmModal, setConfirmModal] = useState(null);
  const [verifiedUntil, setVerifiedUntil] = useState(null);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [stepUpPassword, setStepUpPassword] = useState("");
  const [stepUpError, setStepUpError] = useState("");
  const [forceReauth, setForceReauth] = useState(false);

  const isAdminVerified =
    Boolean(verifiedUntil) && verifiedUntil > nowTick && !forceReauth;
  const remainingMinutes = isAdminVerified
    ? Math.max(Math.ceil((verifiedUntil - nowTick) / 60000), 1)
    : 0;

  // Filters
  const [campaignSearch, setCampaignSearch] = useState("");
  const [campaignStatusFilter, setCampaignStatusFilter] = useState("all");
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("all");
  const [txSearch, setTxSearch] = useState("");
  const [downloadingTxId, setDownloadingTxId] = useState("");
  const [exportingPdfReport, setExportingPdfReport] = useState(false);

  const fetchAllAdminData = useCallback(async () => {
    setLoading(true);
    setFeedback({ type: "", text: "" });
    try {
      const [campaignRes, userRes, reqRes, txRes, analyticsRes, verifyRes] =
        await Promise.all([
          axios.get("/admin/campaigns"),
          axios.get("/admin/users"),
          axios.get("/admin/upgrade-requests"),
          axios.get("/admin/transactions").catch(() => ({ data: [] })),
          axios.get("/analytics").catch(() => ({ data: null })),
          axios.get("/admin/verification-status").catch(() => ({ data: null })),
        ]);

      const sortedCampaigns = Array.isArray(campaignRes.data)
        ? [...campaignRes.data].sort(
            (a, b) =>
              new Date(b.createdAt || b.updatedAt) -
              new Date(a.createdAt || a.updatedAt)
          )
        : [];

      const sortedUsers = Array.isArray(userRes.data)
        ? [...userRes.data].sort(
            (a, b) =>
              new Date(b.createdAt || b.updatedAt) -
              new Date(a.createdAt || a.updatedAt)
          )
        : [];

      setCampaigns(sortedCampaigns);
      setUsers(sortedUsers);
      setRequests(Array.isArray(reqRes.data) ? reqRes.data : []);
      setTransactions(Array.isArray(txRes.data) ? txRes.data : []);
      setAnalytics(analyticsRes.data || null);
      if (verifyRes.data?.verified && verifyRes.data?.expiresAt) {
        setVerifiedUntil(verifyRes.data.expiresAt);
        setForceReauth(false);
      } else {
        setVerifiedUntil(null);
      }
      setNowTick(Date.now());
    } catch (err) {
      console.error("Admin fetch error:", err);
      const msg = err.response?.data?.message || "Failed to load admin data.";
      setFeedback({ type: "error", text: msg });
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchAllAdminData();
  }, [fetchAllAdminData]);

  useEffect(() => {
    const id = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape" && confirmModal && !busy) {
        setConfirmModal(null);
        setStepUpPassword("");
        setStepUpError("");
        setForceReauth(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [confirmModal, busy]);

  const handleLockAdmin = async () => {
    try {
      await axios.post("/admin/lock");
      setVerifiedUntil(null);
      setForceReauth(false);
      toast.info("Admin actions locked. Password will be required on your next action.");
    } catch {
      toast.error("Failed to lock admin session.");
    }
  };

  const openConfirm = ({
    title,
    message,
    confirmLabel = "Confirm",
    tone = "primary",
    onConfirm,
  }) => {
    setNowTick(Date.now());
    setStepUpPassword("");
    setStepUpError("");
    setForceReauth(false);
    setConfirmModal({ title, message, confirmLabel, tone, onConfirm });
  };

  const runConfirmedAction = async () => {
    if (!confirmModal?.onConfirm || busy) return;
    const needsPassword =
      !verifiedUntil || verifiedUntil <= Date.now() || forceReauth;

    if (needsPassword && !stepUpPassword) {
      setStepUpError("Please enter the admin password to continue.");
      return;
    }

    setBusy(true);
    setStepUpError("");
    setFeedback({ type: "", text: "" });

    try {
      if (needsPassword) {
        const verifyRes = await axios.post("/admin/verify-password", {
          password: stepUpPassword,
        });
        setVerifiedUntil(
          verifyRes.data?.expiresAt || Date.now() + 10 * 60 * 1000
        );
        setForceReauth(false);
        setNowTick(Date.now());
        setStepUpPassword("");
      }

      await confirmModal.onConfirm();
      setConfirmModal(null);
      setStepUpPassword("");
      setStepUpError("");
    } catch (err) {
      const code = err?.response?.data?.code;
      const status = err?.response?.status;
      const msg = err?.response?.data?.message || "Action failed.";

      if (code === "ADMIN_REAUTH_REQUIRED") {
        setVerifiedUntil(null);
        setForceReauth(true);
        setStepUpPassword("");
        setStepUpError(
          "Your 10-minute verification expired. Please re-enter the admin password."
        );
      } else if (needsPassword && (status === 401 || status === 400)) {
        setStepUpError(msg);
      } else {
        setFeedback({ type: "error", text: msg });
        toast.error(msg);
        setConfirmModal(null);
      }
    } finally {
      setBusy(false);
    }
  };

  // --- Confirmed Action Triggers ---
  const promptApproveRequest = (reqItem) => {
    const name = reqItem.user?.username || "this user";
    openConfirm({
      title: "Approve role upgrade",
      message: `Grant Campaign Owner permissions to ${name}? They will be able to create and manage campaigns immediately.`,
      confirmLabel: "Approve Request",
      tone: "primary",
      onConfirm: async () => {
        await axios.post(`/admin/upgrade-requests/${reqItem._id}/approve`);
        setRequests((prev) => prev.filter((r) => r._id !== reqItem._id));
        if (reqItem.user?._id) {
          setUsers((prev) =>
            prev.map((u) =>
              u._id === reqItem.user._id ? { ...u, role: "campaignOwner" } : u
            )
          );
        }
        const msg = `Approved Campaign Owner access for ${name}.`;
        setFeedback({ type: "success", text: msg });
        toast.success(msg);
      },
    });
  };

  const promptRejectRequest = (reqItem) => {
    const name = reqItem.user?.username || "this user";
    openConfirm({
      title: "Reject role upgrade",
      message: `Reject the Campaign Owner upgrade request from ${name}? They will remain a Backer.`,
      confirmLabel: "Reject Request",
      tone: "warning",
      onConfirm: async () => {
        await axios.delete(`/admin/upgrade-requests/${reqItem._id}`);
        setRequests((prev) => prev.filter((r) => r._id !== reqItem._id));
        const msg = `Rejected upgrade request for ${name}.`;
        setFeedback({ type: "success", text: msg });
        toast.success(msg);
      },
    });
  };

  const promptDeleteCampaign = (campaign) => {
    openConfirm({
      title: "Delete campaign",
      message: `Permanently delete "${campaign.title}" along with its updates, comments, and bookmarks? This cannot be undone.`,
      confirmLabel: "Delete Campaign",
      tone: "danger",
      onConfirm: async () => {
        await axios.delete(`/admin/campaigns/${campaign._id}`);
        setCampaigns((prev) => prev.filter((c) => c._id !== campaign._id));
        const msg = `Deleted campaign "${campaign.title}".`;
        setFeedback({ type: "success", text: msg });
        toast.success(msg);
      },
    });
  };

  const promptChangeCampaignStatus = (campaign, nextStatus) => {
    if (!nextStatus || nextStatus === campaign.status) return;
    openConfirm({
      title: "Change campaign status",
      message: `Update "${campaign.title}" from ${campaign.status} to ${nextStatus}?${
        nextStatus !== "active"
          ? " New contributions will be blocked."
          : " Contributions will be allowed if the deadline is in the future."
      }`,
      confirmLabel: `Mark ${nextStatus}`,
      tone: nextStatus === "cancelled" ? "warning" : "primary",
      onConfirm: async () => {
        const res = await axios.patch(`/admin/campaigns/${campaign._id}/status`, {
          status: nextStatus,
        });
        const updated = res.data?.campaign;
        setCampaigns((prev) =>
          prev.map((c) =>
            c._id === campaign._id
              ? { ...c, status: updated?.status || nextStatus }
              : c
          )
        );
        const msg = `Marked "${campaign.title}" as ${nextStatus}.`;
        setFeedback({ type: "success", text: msg });
        toast.success(msg);
      },
    });
  };

  const promptChangeUserRole = (targetUser, nextRole) => {
    if (!nextRole || nextRole === targetUser.role) return;
    openConfirm({
      title: "Change user role",
      message: `Change ${targetUser.username}'s role from ${
        ROLE_LABELS[targetUser.role] || targetUser.role
      } to ${ROLE_LABELS[nextRole] || nextRole}?${
        nextRole === "admin"
          ? " Administrators have full moderation and account access."
          : ""
      }`,
      confirmLabel: "Update Role",
      tone: nextRole === "admin" ? "warning" : "primary",
      onConfirm: async () => {
        await axios.patch(`/admin/users/${targetUser._id}/role`, {
          role: nextRole,
        });
        setUsers((prev) =>
          prev.map((u) =>
            u._id === targetUser._id ? { ...u, role: nextRole } : u
          )
        );
        if (nextRole !== "backer") {
          setRequests((prev) =>
            prev.filter(
              (r) => String(r.user?._id || r.user) !== String(targetUser._id)
            )
          );
        }
        const msg = `Updated ${targetUser.username} to ${
          ROLE_LABELS[nextRole] || nextRole
        }.`;
        setFeedback({ type: "success", text: msg });
        toast.success(msg);
      },
    });
  };

  const promptDeleteUser = (targetUser) => {
    openConfirm({
      title: "Delete user account",
      message: `Permanently delete user "${targetUser.username}" (${targetUser.email}) and their owned campaigns/requests? This cannot be undone.`,
      confirmLabel: "Delete User",
      tone: "danger",
      onConfirm: async () => {
        await axios.delete(`/admin/users/${targetUser._id}`);
        setUsers((prev) => prev.filter((u) => u._id !== targetUser._id));
        setCampaigns((prev) =>
          prev.filter(
            (c) => String(c.owner?._id || c.owner) !== String(targetUser._id)
          )
        );
        setRequests((prev) =>
          prev.filter(
            (r) => String(r.user?._id || r.user) !== String(targetUser._id)
          )
        );
        const msg = `Deleted user "${targetUser.username}".`;
        setFeedback({ type: "success", text: msg });
        toast.success(msg);
      },
    });
  };

  const promptExpireCampaigns = () => {
    openConfirm({
      title: "Run campaign expiry sweep",
      message:
        "Scan all active campaigns whose deadline has passed and mark them as completed right now?",
      confirmLabel: "Run Expiry Sweep",
      tone: "warning",
      onConfirm: async () => {
        const res = await axios.post("/admin/maintenance/expire-campaigns");
        const msg = res.data?.message || "Expiry sweep completed.";
        setFeedback({ type: "success", text: msg });
        toast.success(msg);
        if ((res.data?.modifiedCount || 0) > 0) {
          await fetchAllAdminData();
        }
      },
    });
  };

  const promptExportTransactions = () => {
    openConfirm({
      title: "Export transactions CSV",
      message:
        "Download a CSV report of all completed INR contributions across Fundora?",
      confirmLabel: "Download CSV",
      tone: "primary",
      onConfirm: async () => {
        await downloadAuthenticatedFile(
          "/analytics/export",
          "fundora-platform-contributions.csv"
        );
        toast.success("Platform contributions CSV downloaded.");
      },
    });
  };

  const handleExportPdfReport = async () => {
    if (exportingPdfReport) return;
    setExportingPdfReport(true);
    try {
      await downloadAuthenticatedFile(
        "/analytics/report-pdf",
        "fundora-platform-report.pdf"
      );
      toast.success("Platform PDF report downloaded.");
    } catch (err) {
      toast.error(err.message || "Failed to generate PDF report.");
    } finally {
      setExportingPdfReport(false);
    }
  };

  const handleDownloadTxReceipt = async (txId) => {
    if (!txId || downloadingTxId) return;
    setDownloadingTxId(txId);
    try {
      await downloadAuthenticatedFile(
        `/invoice/${txId}`,
        `fundora-receipt-${txId}.pdf`
      );
      toast.success("Official PDF receipt downloaded.");
    } catch (err) {
      toast.error(err.message || "Failed to download receipt.");
    } finally {
      setDownloadingTxId("");
    }
  };

  // --- Computed Metrics & Charts ---
  const summary = useMemo(() => {
    const totalRaised = campaigns.reduce(
      (sum, c) => sum + (Number(c.raisedAmount) || 0),
      0
    );
    const activeCount = campaigns.filter((c) => c.status === "active").length;
    const completedCount = campaigns.filter(
      (c) => c.status === "completed"
    ).length;
    const cancelledCount = campaigns.filter(
      (c) => c.status === "cancelled"
    ).length;

    const backerCount = users.filter((u) => u.role === "backer").length;
    const ownerCount = users.filter((u) => u.role === "campaignOwner").length;
    const adminCount = users.filter((u) => u.role === "admin").length;

    return {
      totalRaised,
      activeCount,
      completedCount,
      cancelledCount,
      backerCount,
      ownerCount,
      adminCount,
    };
  }, [campaigns, users]);

  const categoryBreakdown = useMemo(() => {
    if (Array.isArray(analytics?.categoryBreakdown)) {
      return analytics.categoryBreakdown;
    }
    const map = {};
    campaigns.forEach((c) => {
      const cat = normalizeCategory(c.category);
      if (!map[cat]) map[cat] = { category: cat, raised: 0, count: 0 };
      map[cat].raised += Number(c.raisedAmount) || 0;
      map[cat].count += 1;
    });
    return Object.values(map).sort((a, b) => {
      if (a.category === "Other" && b.category !== "Other") return 1;
      if (b.category === "Other" && a.category !== "Other") return -1;
      return b.raised - a.raised;
    });
  }, [analytics, campaigns]);

  const monthlySeries = useMemo(
    () => (Array.isArray(analytics?.monthlySeries) ? analytics.monthlySeries : []),
    [analytics]
  );

  const maxCatRaised = Math.max(...categoryBreakdown.map((c) => c.raised), 1);
  const maxMonthAmount = Math.max(...monthlySeries.map((m) => m.amount), 1);
  const hasRecentMonthlyFunds = monthlySeries.some((m) => m.amount > 0);

  // Filtered Lists
  const filteredCampaigns = useMemo(() => {
    const q = campaignSearch.trim().toLowerCase();
    return campaigns.filter((c) => {
      if (campaignStatusFilter !== "all" && c.status !== campaignStatusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        (c.title || "").toLowerCase().includes(q) ||
        (c.category || "").toLowerCase().includes(q) ||
        (c.owner?.username || "").toLowerCase().includes(q)
      );
    });
  }, [campaigns, campaignSearch, campaignStatusFilter]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (userRoleFilter !== "all" && u.role !== userRoleFilter) {
        return false;
      }
      if (!q) return true;
      return (
        (u.username || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q)
      );
    });
  }, [users, userSearch, userRoleFilter]);

  const filteredTransactions = useMemo(() => {
    const q = txSearch.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (!q) return true;
      return (
        (tx.provider || "").toLowerCase().includes(q) ||
        (tx.user?.username || "").toLowerCase().includes(q) ||
        (tx.campaign?.title || "").toLowerCase().includes(q) ||
        (tx.paymentId || "").toLowerCase().includes(q)
      );
    });
  }, [transactions, txSearch]);

  if (loading) {
    return <PageSkeleton variant="dashboard" />;
  }

  const tabs = [
    { id: "all", label: "Overview" },
    { id: "requests", label: `Upgrade Requests (${requests.length})` },
    { id: "campaigns", label: `Campaigns (${campaigns.length})` },
    { id: "users", label: `Users (${users.length})` },
    { id: "transactions", label: `Transactions (${transactions.length})` },
  ];

  const totalUsersCount = Math.max(users.length, 1);

  return (
    <div className="bg-gray-50 min-h-screen">
      <PageHeader
        navProps={{
          backTo: "/",
          backLabel: "Home",
          items: [{ label: "Home", to: "/" }, { label: "Admin" }],
        }}
        kicker="Moderation & Platform Control"
        title="Admin Dashboard"
        description="Review role upgrades, moderate campaigns, audit INR transactions, and monitor platform health."
        actions={
          <>
            {isAdminVerified && (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-green-200 bg-green-50 text-xs font-semibold text-green-800">
                <span className="w-2 h-2 rounded-full bg-green-600" />
                <span className="tabular-nums">
                  Unlocked · {remainingMinutes}m left
                </span>
                <button
                  type="button"
                  onClick={handleLockAdmin}
                  className="ml-1 pl-2 border-l border-green-200 text-green-900 hover:text-red-700 transition-colors cursor-pointer"
                >
                  Lock
                </button>
              </div>
            )}
            <Link
              to="/analytics"
              state={{ from: { to: "/admin", label: "Admin" } }}
              className="px-4 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white text-sm font-semibold transition-colors"
            >
              Analytics
            </Link>
            <button
              type="button"
              onClick={promptExpireCampaigns}
              className="px-4 py-2 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-sm font-semibold text-amber-800 transition-colors cursor-pointer"
            >
              Expire Ended
            </button>
            <button
              type="button"
              onClick={fetchAllAdminData}
              className="px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-sm font-medium text-gray-700 transition-colors cursor-pointer"
            >
              Refresh Data
            </button>
          </>
        }
      />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 py-7 sm:py-8 space-y-8 animate-fade-in-up">
        {/* KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-gray-200 rounded-2xl p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Total Raised
            </p>
            <p className="text-2xl font-extrabold text-gray-950 mt-1 tabular-nums">
              ₹{summary.totalRaised.toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-gray-500 mt-1 tabular-nums">
              {transactions.length} recent records loaded
            </p>
          </div>
          <div className="bg-white border border-gray-200 rounded-2xl p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Pending Requests
            </p>
            <p
              className={`text-2xl font-extrabold mt-1 tabular-nums ${
                requests.length > 0 ? "text-amber-700" : "text-gray-950"
              }`}
            >
              {requests.length}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Role upgrade applications
            </p>
          </div>
          <div className="bg-white border border-gray-200 rounded-2xl p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Campaigns
            </p>
            <p className="text-2xl font-extrabold text-green-700 mt-1 tabular-nums">
              {campaigns.length}
            </p>
            <p className="text-xs text-gray-500 mt-1 tabular-nums">
              {summary.activeCount} active · {summary.completedCount} done ·{" "}
              {summary.cancelledCount} cancelled
            </p>
          </div>
          <div className="bg-white border border-gray-200 rounded-2xl p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Registered Users
            </p>
            <p className="text-2xl font-extrabold text-gray-950 mt-1 tabular-nums">
              {users.length}
            </p>
            <p className="text-xs text-gray-500 mt-1 tabular-nums">
              {summary.ownerCount} creators · {summary.adminCount} admins
            </p>
          </div>
        </div>

        {feedback.text && (
          <div
            className={`p-4 rounded-xl text-sm border ${
              feedback.type === "success"
                ? "bg-green-50 border-green-200 text-green-800"
                : "bg-red-50 border-red-200 text-red-800"
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Section Tabs */}
        <div className="flex flex-nowrap sm:flex-wrap overflow-x-auto no-scrollbar gap-2 border-b border-gray-200 pb-3 -mx-1 px-1 sm:mx-0 sm:px-0">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 whitespace-nowrap px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? "bg-green-600 text-white"
                  : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* OVERVIEW CHARTS */}
        {activeTab === "all" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Monthly Funding Bar Chart */}
            <div className="lg:col-span-7 bg-white border border-gray-200 rounded-2xl p-6">
              <div className="flex items-start justify-between gap-3 mb-5">
                <div>
                  <h2 className="text-base font-bold text-gray-950">
                    Monthly Funding Trend
                  </h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Completed INR contributions across the last 6 months.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={promptExportTransactions}
                  className="text-xs font-semibold text-green-700 hover:underline shrink-0 cursor-pointer"
                >
                  Export CSV →
                </button>
              </div>
              {monthlySeries.length > 0 ? (
                <>
                  <div className="overflow-x-auto -mx-2 px-2 pb-1">
                    <div className="grid grid-cols-6 gap-3 items-end h-44 pt-4 min-w-[420px]">
                      {monthlySeries.map((m) => {
                        const heightPct =
                          m.amount > 0
                            ? Math.max((m.amount / maxMonthAmount) * 100, 6)
                            : 0;
                        return (
                          <div
                            key={m.month}
                            className="flex flex-col items-center h-full justify-end"
                          >
                            <span className="text-[10px] font-semibold text-gray-600 tabular-nums mb-1 whitespace-nowrap">
                              {formatCompactINR(m.amount)}
                            </span>
                            <div className="w-full max-w-[44px] flex-1 flex items-end bg-gray-100 rounded-t-lg overflow-hidden">
                              <div
                                title={`${m.month}: ₹${m.amount.toLocaleString("en-IN")} (${m.count} tx)`}
                                className="w-full bg-green-600 rounded-t-lg transition-all duration-500"
                                style={{ height: `${heightPct}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-medium text-gray-500 mt-2 whitespace-nowrap">
                              {m.month}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  {!hasRecentMonthlyFunds && (
                    <p className="text-xs text-gray-500 mt-3 text-center">
                      No completed transactions recorded within the last 6 months.
                    </p>
                  )}
                </>
              ) : (
                <p className="text-sm text-gray-500 py-8 text-center">
                  Monthly series unavailable.
                </p>
              )}
            </div>

            {/* Campaign Status Donut */}
            <div className="lg:col-span-5 bg-white border border-gray-200 rounded-2xl p-6 flex flex-col justify-between">
              <div className="mb-4">
                <h2 className="text-base font-bold text-gray-950">
                  Campaign Status Breakdown
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Distribution across active, completed, and cancelled listings.
                </p>
              </div>
              <StatusDonut
                active={summary.activeCount}
                completed={summary.completedCount}
                cancelled={summary.cancelledCount}
              />
            </div>

            {/* Funding by Category */}
            <div className="lg:col-span-7 bg-white border border-gray-200 rounded-2xl p-6">
              <h2 className="text-base font-bold text-gray-950 mb-1">
                Funding by Category
              </h2>
              <p className="text-xs text-gray-500 mb-5">
                Total raised grouped by campaign category.
              </p>
              {categoryBreakdown.length === 0 ? (
                <p className="text-sm text-gray-500 py-6">
                  No category data yet.
                </p>
              ) : (
                <ul className="space-y-3.5">
                  {categoryBreakdown.slice(0, 6).map((cat) => {
                    const widthPct = Math.max(
                      Math.round((cat.raised / maxCatRaised) * 100),
                      cat.raised > 0 ? 3 : 0
                    );
                    return (
                      <li key={cat.category}>
                        <div className="flex items-baseline justify-between text-xs mb-1">
                          <span className="font-semibold text-gray-800">
                            {cat.category}{" "}
                            <span className="font-normal text-gray-500">
                              ({cat.count})
                            </span>
                          </span>
                          <span className="font-bold text-gray-950 tabular-nums">
                            ₹{Number(cat.raised).toLocaleString("en-IN")}
                          </span>
                        </div>
                        <div className="h-2.5 w-full bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-green-600 rounded-full transition-all duration-500"
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* User Role Mix */}
            <div className="lg:col-span-5 bg-white border border-gray-200 rounded-2xl p-6 flex flex-col justify-between gap-5">
              <div>
                <h2 className="text-base font-bold text-gray-950 mb-1">
                  User Role Mix
                </h2>
                <p className="text-xs text-gray-500 mb-5">
                  Breakdown of registered accounts by access level.
                </p>
                <div className="h-4 w-full bg-gray-100 rounded-full overflow-hidden flex">
                  <div
                    className="bg-slate-500 h-full"
                    style={{
                      width: `${(summary.backerCount / totalUsersCount) * 100}%`,
                    }}
                    title={`Backers: ${summary.backerCount}`}
                  />
                  <div
                    className="bg-amber-500 h-full"
                    style={{
                      width: `${(summary.ownerCount / totalUsersCount) * 100}%`,
                    }}
                    title={`Campaign Owners: ${summary.ownerCount}`}
                  />
                  <div
                    className="bg-red-600 h-full"
                    style={{
                      width: `${(summary.adminCount / totalUsersCount) * 100}%`,
                    }}
                    title={`Admins: ${summary.adminCount}`}
                  />
                </div>
                <ul className="mt-5 space-y-2.5 text-sm">
                  <li className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-gray-700 font-medium">
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-500" />
                      Backers
                    </span>
                    <span className="font-bold text-gray-950 tabular-nums">
                      {summary.backerCount}
                    </span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-gray-700 font-medium">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                      Campaign Owners
                    </span>
                    <span className="font-bold text-gray-950 tabular-nums">
                      {summary.ownerCount}
                    </span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-gray-700 font-medium">
                      <span className="w-2.5 h-2.5 rounded-full bg-red-600" />
                      Administrators
                    </span>
                    <span className="font-bold text-gray-950 tabular-nums">
                      {summary.adminCount}
                    </span>
                  </li>
                </ul>
              </div>

              <div className="pt-4 border-t border-gray-100 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab("campaigns")}
                  className="px-3 py-1.5 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 text-xs font-semibold text-gray-700 cursor-pointer"
                >
                  Moderate Campaigns
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("users")}
                  className="px-3 py-1.5 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 text-xs font-semibold text-gray-700 cursor-pointer"
                >
                  Manage Users
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("transactions")}
                  className="px-3 py-1.5 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 text-xs font-semibold text-gray-700 cursor-pointer"
                >
                  Audit Payments
                </button>
              </div>
            </div>
          </div>
        )}

        {/* UPGRADE REQUESTS */}
        {(activeTab === "all" || activeTab === "requests") && (
          <section>
            <h2 className="text-lg font-bold text-gray-900 mb-4">
              Role Upgrade Requests ({requests.length})
            </h2>
            {requests.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {requests.map((req) => (
                  <div
                    key={req._id}
                    className="bg-white p-5 rounded-xl border border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-gray-900 truncate">
                        {req.user?.username || "Unknown user"}
                      </h3>
                      <p className="text-sm text-gray-600 truncate">
                        {req.user?.email || "No email"}
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        Requested{" "}
                        {new Date(
                          req.createdAt || req.updatedAt
                        ).toLocaleDateString("en-IN", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => promptApproveRequest(req)}
                        className="px-3.5 py-2 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => promptRejectRequest(req)}
                        className="px-3.5 py-2 bg-white border border-gray-300 hover:bg-amber-50 hover:text-amber-800 hover:border-amber-200 text-gray-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500 bg-white border border-gray-200 rounded-xl p-6">
                No pending role upgrade requests.
              </p>
            )}
          </section>
        )}

        {/* CAMPAIGNS */}
        {activeTab === "campaigns" && (
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="search"
                value={campaignSearch}
                onChange={(e) => setCampaignSearch(e.target.value)}
                placeholder="Search campaigns by title, category, or creator..."
                className="flex-1 px-3.5 py-2 rounded-xl border border-gray-300 bg-white text-sm text-gray-900 focus:border-green-600 focus:ring-1 focus:ring-green-600"
              />
              <select
                value={campaignStatusFilter}
                onChange={(e) => setCampaignStatusFilter(e.target.value)}
                className="sm:w-44 px-3.5 py-2 rounded-xl border border-gray-300 bg-white text-sm font-medium text-gray-800 focus:border-green-600"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            {filteredCampaigns.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredCampaigns.map((campaign) => (
                  <div
                    key={campaign._id}
                    className="bg-white p-5 rounded-xl border border-gray-200 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-xs font-semibold uppercase tracking-wide text-green-700">
                          {campaign.category || "General"}
                        </span>
                        <span
                          className={`px-2 py-0.5 text-[11px] font-semibold rounded-md border capitalize ${
                            STATUS_BADGE[campaign.status] ||
                            STATUS_BADGE.completed
                          }`}
                        >
                          {campaign.status}
                        </span>
                      </div>
                      <Link
                        to={`/campaign/${campaign._id}`}
                        className="text-base font-semibold text-gray-900 hover:text-green-700 line-clamp-1"
                      >
                        {campaign.title}
                      </Link>
                      <p className="text-sm text-gray-600 mt-1">
                        Creator: {campaign.owner?.username || "Unknown"}
                      </p>
                      <p className="text-sm font-medium text-gray-800 mt-1 tabular-nums">
                        ₹{Number(campaign.raisedAmount || 0).toLocaleString("en-IN")}{" "}
                        / ₹{Number(campaign.goalAmount || 0).toLocaleString("en-IN")}
                      </p>
                      <div className="mt-3">
                        <label
                          htmlFor={`status-${campaign._id}`}
                          className="sr-only"
                        >
                          Change status for {campaign.title}
                        </label>
                        <select
                          id={`status-${campaign._id}`}
                          value={campaign.status}
                          disabled={busy}
                          onChange={(e) =>
                            promptChangeCampaignStatus(campaign, e.target.value)
                          }
                          className="w-full px-3 py-1.5 rounded-lg border border-gray-200 bg-gray-50 text-xs font-semibold text-gray-800 focus:border-green-600"
                        >
                          <option value="active">Status: Active</option>
                          <option value="completed">Status: Completed</option>
                          <option value="cancelled">Status: Cancelled</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-3 border-t border-gray-100">
                      <Link
                        to={`/campaign/${campaign._id}`}
                        state={{ from: { to: "/admin", label: "Admin" } }}
                        className="flex-1 text-center px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50"
                      >
                        View
                      </Link>
                      <Link
                        to={`/campaign/${campaign._id}/edit`}
                        state={{ from: { to: "/admin", label: "Admin" } }}
                        className="flex-1 text-center px-3 py-1.5 rounded-lg border border-green-200 bg-green-50 text-xs font-semibold text-green-800 hover:bg-green-100"
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => promptDeleteCampaign(campaign)}
                        className="flex-1 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500 bg-white border border-gray-200 rounded-xl p-6">
                No matching campaigns found.
              </p>
            )}
          </section>
        )}

        {/* USERS */}
        {activeTab === "users" && (
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="search"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search users by username or email..."
                className="flex-1 px-3.5 py-2 rounded-xl border border-gray-300 bg-white text-sm text-gray-900 focus:border-green-600 focus:ring-1 focus:ring-green-600"
              />
              <select
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
                className="sm:w-44 px-3.5 py-2 rounded-xl border border-gray-300 bg-white text-sm font-medium text-gray-800 focus:border-green-600"
              >
                <option value="all">All Roles</option>
                <option value="backer">Backer</option>
                <option value="campaignOwner">Campaign Owner</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            {filteredUsers.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredUsers.map((u) => {
                  const isSelf =
                    currentUser?._id &&
                    String(currentUser._id) === String(u._id);

                  return (
                    <div
                      key={u._id}
                      className="bg-white p-5 rounded-xl border border-gray-200 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <h3 className="text-base font-semibold text-gray-900 truncate">
                            {u.username}
                          </h3>
                          <span
                            className={`px-2 py-0.5 text-[11px] font-semibold rounded-md border ${
                              u.role === "admin"
                                ? "bg-red-50 text-red-700 border-red-200"
                                : u.role === "campaignOwner"
                                ? "bg-amber-50 text-amber-800 border-amber-200"
                                : "bg-gray-100 text-gray-700 border-gray-200"
                            }`}
                          >
                            {ROLE_LABELS[u.role] || u.role}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 truncate">
                          {u.email}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          Joined{" "}
                          {new Date(
                            u.createdAt || u.updatedAt
                          ).toLocaleDateString("en-IN", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-gray-100">
                        {isSelf ? (
                          <span className="text-xs text-gray-400 font-medium">
                            Current signed-in admin
                          </span>
                        ) : (
                          <div className="flex items-center gap-2">
                            <label
                              htmlFor={`role-${u._id}`}
                              className="sr-only"
                            >
                              Change role for {u.username}
                            </label>
                            <select
                              id={`role-${u._id}`}
                              value={u.role}
                              disabled={busy}
                              onChange={(e) =>
                                promptChangeUserRole(u, e.target.value)
                              }
                              className="flex-1 px-2.5 py-1.5 rounded-lg border border-gray-200 bg-gray-50 text-xs font-semibold text-gray-800 focus:border-green-600"
                            >
                              <option value="backer">Backer</option>
                              <option value="campaignOwner">
                                Campaign Owner
                              </option>
                              <option value="admin">Admin</option>
                            </select>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => promptDeleteUser(u)}
                              className="px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 text-xs font-semibold transition-colors cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-gray-500 bg-white border border-gray-200 rounded-xl p-6">
                No matching users found.
              </p>
            )}
          </section>
        )}

        {/* TRANSACTIONS AUDIT */}
        {activeTab === "transactions" && (
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <input
                type="search"
                value={txSearch}
                onChange={(e) => setTxSearch(e.target.value)}
                placeholder="Search by campaign, backer, or Razorpay payment ID..."
                className="flex-1 px-3.5 py-2 rounded-xl border border-gray-300 bg-white text-sm text-gray-900 focus:border-green-600 focus:ring-1 focus:ring-green-600"
              />
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={exportingPdfReport}
                  onClick={handleExportPdfReport}
                  className="px-4 py-2 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-50 text-gray-800 text-sm font-semibold transition-colors cursor-pointer"
                >
                  {exportingPdfReport ? "Generating PDF..." : "PDF Report"}
                </button>
                <button
                  type="button"
                  onClick={promptExportTransactions}
                  className="px-4 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Export CSV
                </button>
              </div>
            </div>

            {filteredTransactions.length > 0 ? (
              <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-sm text-left">
                    <thead className="bg-gray-50 border-b border-gray-200 text-xs font-semibold uppercase tracking-wider text-gray-500">
                      <tr>
                        <th className="px-5 py-3">Date</th>
                        <th className="px-5 py-3">Campaign</th>
                        <th className="px-5 py-3">Backer</th>
                        <th className="px-5 py-3">Tier</th>
                        <th className="px-5 py-3">Amount</th>
                        <th className="px-5 py-3">Status</th>
                        <th className="px-5 py-3">Payment ID</th>
                        <th className="px-5 py-3 text-right">Receipt</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredTransactions.map((tx) => (
                        <tr key={tx._id} className="hover:bg-gray-50/70">
                          <td className="px-5 py-3.5 whitespace-nowrap text-xs text-gray-600">
                            {tx.createdAt
                              ? new Date(tx.createdAt).toLocaleDateString(
                                  "en-IN",
                                  {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                  }
                                )
                              : "—"}
                          </td>
                          <td className="px-5 py-3.5 font-medium text-gray-900 max-w-[220px] truncate">
                            {tx.campaign?._id ? (
                              <Link
                                to={`/campaign/${tx.campaign._id}`}
                                className="hover:text-green-700 hover:underline"
                              >
                                {tx.campaign.title}
                              </Link>
                            ) : (
                              "Unavailable"
                            )}
                          </td>
                          <td className="px-5 py-3.5 text-gray-700 whitespace-nowrap">
                            {tx.user?.username || tx.provider || "Supporter"}
                          </td>
                          <td className="px-5 py-3.5 text-xs text-gray-600 whitespace-nowrap">
                            {tx.tierTitle || "—"}
                          </td>
                          <td className="px-5 py-3.5 font-bold text-gray-950 tabular-nums whitespace-nowrap">
                            ₹{Number(tx.amount || 0).toLocaleString("en-IN")}
                          </td>
                          <td className="px-5 py-3.5 whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 text-[11px] font-semibold rounded-md border capitalize ${
                                tx.status === "completed"
                                  ? "bg-green-50 text-green-700 border-green-200"
                                  : tx.status === "failed"
                                  ? "bg-red-50 text-red-700 border-red-200"
                                  : "bg-amber-50 text-amber-800 border-amber-200"
                              }`}
                            >
                              {tx.status}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 font-mono text-xs text-gray-500 whitespace-nowrap">
                            {tx.paymentId || "—"}
                          </td>
                          <td className="px-5 py-3.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              disabled={downloadingTxId === tx._id}
                              onClick={() => handleDownloadTxReceipt(tx._id)}
                              className="px-2.5 py-1 rounded-lg border border-green-200 bg-green-50/80 hover:bg-green-100 disabled:opacity-50 text-[11px] font-semibold text-green-800 transition-colors cursor-pointer"
                            >
                              {downloadingTxId === tx._id ? "..." : "PDF"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-500 bg-white border border-gray-200 rounded-xl p-6">
                No matching transactions found.
              </p>
            )}
          </section>
        )}
      </div>

      {/* Universal Action Confirmation + 10-Minute Admin Step-Up Modal */}
      {confirmModal && (
        <div
          className="fixed inset-0 z-50 bg-gray-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !busy) {
              setConfirmModal(null);
              setStepUpPassword("");
              setStepUpError("");
              setForceReauth(false);
            }
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runConfirmedAction();
            }}
            className="animate-fade-in bg-white border border-gray-200 rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 shadow-xl space-y-5"
          >
            <div>
              <h3
                id="confirm-modal-title"
                className="text-lg font-extrabold text-gray-950 mb-1.5"
              >
                {confirmModal.title}
              </h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                {confirmModal.message}
              </p>
            </div>

            {!isAdminVerified ? (
              <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-2.5">
                <label
                  htmlFor="admin-stepup-password"
                  className="block text-xs font-bold uppercase tracking-wider text-gray-700"
                >
                  Verify Admin Password
                </label>
                <p className="text-xs text-gray-500">
                  For security, enter the admin password to unlock admin actions
                  for the next 10 minutes.
                </p>
                <input
                  id="admin-stepup-password"
                  type="password"
                  autoComplete="current-password"
                  autoFocus
                  value={stepUpPassword}
                  onChange={(e) => {
                    setStepUpPassword(e.target.value);
                    if (stepUpError) setStepUpError("");
                  }}
                  placeholder="Enter admin password"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 focus:border-green-600 focus:ring-1 focus:ring-green-600"
                  required
                />
                {stepUpError && (
                  <p className="text-xs font-medium text-red-600">
                    {stepUpError}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs font-medium text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                Admin session verified · {remainingMinutes}m remaining
              </p>
            )}

            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setConfirmModal(null);
                  setStepUpPassword("");
                  setStepUpError("");
                  setForceReauth(false);
                }}
                className="px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-sm font-medium text-gray-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className={`px-4 py-2 rounded-lg text-white text-sm font-semibold transition-colors cursor-pointer ${
                  confirmModal.tone === "danger"
                    ? "bg-red-600 hover:bg-red-700 disabled:bg-red-400"
                    : confirmModal.tone === "warning"
                    ? "bg-amber-600 hover:bg-amber-700 disabled:bg-amber-400"
                    : "bg-green-600 hover:bg-green-700 disabled:bg-green-400"
                }`}
              >
                {busy
                  ? "Verifying..."
                  : !isAdminVerified
                  ? `Verify & ${confirmModal.confirmLabel}`
                  : confirmModal.confirmLabel}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
