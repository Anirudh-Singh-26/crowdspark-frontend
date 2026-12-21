import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "../utils/axiosInstance";
import PageHeader from "../components/PageHeader";
import PageSkeleton from "../components/PageSkeleton";
import { downloadAuthenticatedFile } from "../utils/downloadFile";
import { CORE_CATEGORIES } from "../utils/categories";
import { useToast } from "../context/ToastContext";

function formatCompactINR(amount) {
  const n = Number(amount) || 0;
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(1).replace(/\.0$/, "")}Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(1).replace(/\.0$/, "")}L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(1).replace(/\.0$/, "")}K`;
  return `₹${n}`;
}

const STATUS_STYLE = {
  active: "bg-green-50 text-green-700 border-green-200",
  completed: "bg-gray-100 text-gray-700 border-gray-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
};

function StatusDonut({ active = 0, completed = 0, cancelled = 0 }) {
  const total = Math.max(active + completed + cancelled, 1);
  const r = 42;
  const c = 2 * Math.PI * r;
  const segments = [
    { key: "active", value: active, color: "#16a34a" },
    { key: "completed", value: completed, color: "#64748b" },
    { key: "cancelled", value: cancelled, color: "#dc2626" },
  ];

  let offset = 0;
  return (
    <div className="relative w-28 h-28 shrink-0">
      <svg viewBox="0 0 110 110" className="w-full h-full -rotate-90">
        <circle
          cx="55"
          cy="55"
          r={r}
          fill="none"
          stroke="#f1f5f9"
          strokeWidth="12"
        />
        {segments.map((seg) => {
          if (seg.value <= 0) return null;
          const dash = (seg.value / total) * c;
          const dashOffset = -offset;
          offset += dash;
          return (
            <circle
              key={seg.key}
              cx="55"
              cy="55"
              r={r}
              fill="none"
              stroke={seg.color}
              strokeWidth="12"
              strokeDasharray={`${dash} ${c - dash}`}
              strokeDashoffset={dashOffset}
              strokeLinecap="butt"
              className="transition-all duration-700"
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-extrabold text-gray-950 leading-none tabular-nums">
          {active + completed + cancelled}
        </span>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 mt-1">
          Total
        </span>
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState("");
  const [downloadingTxId, setDownloadingTxId] = useState("");
  const [chartMode, setChartMode] = useState("amount");

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await axios.get("/analytics");
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load analytics.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const handleExportCsv = async () => {
    if (exporting) return;
    setExporting("csv");
    setError("");
    try {
      await downloadAuthenticatedFile(
        "/analytics/export",
        "fundora-contributions.csv"
      );
      toast.success("Contributions report downloaded (CSV).");
    } catch (err) {
      const msg = err.message || "CSV export failed.";
      setError(msg);
      toast.error(msg);
    } finally {
      setExporting("");
    }
  };

  const handleExportPdf = async () => {
    if (exporting) return;
    setExporting("pdf");
    setError("");
    try {
      await downloadAuthenticatedFile(
        "/analytics/report-pdf",
        "fundora-analytics-report.pdf"
      );
      toast.success("Performance report downloaded (PDF).");
    } catch (err) {
      const msg = err.message || "PDF report export failed.";
      setError(msg);
      toast.error(msg);
    } finally {
      setExporting("");
    }
  };

  const handleDownloadReceipt = async (txId) => {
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

  if (loading) {
    return <PageSkeleton variant="dashboard" />;
  }

  if (error && !data) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <div className="p-6 rounded-2xl border border-red-200 bg-red-50">
          <p className="text-sm font-medium text-red-800 mb-4">{error}</p>
          <button
            type="button"
            onClick={fetchAnalytics}
            className="px-4 py-2 rounded-lg bg-white border border-red-200 text-sm font-medium text-red-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const {
    scope,
    summary,
    goalBuckets,
    pledgeBuckets,
    categoryBreakdown,
    monthlySeries,
    topCampaigns,
    recentTransactions,
  } = data || {};

  const series = monthlySeries || [];
  const maxMonthValue = Math.max(
    ...series.map((m) => (chartMode === "amount" ? m.amount : m.count)),
    1
  );
  const currentMonth = series[series.length - 1];
  const prevMonth = series[series.length - 2];
  const momDelta =
    prevMonth && prevMonth.amount > 0 && currentMonth
      ? Math.round(
          ((currentMonth.amount - prevMonth.amount) / prevMonth.amount) * 100
        )
      : null;

  const presentCategories = new Set(
    (categoryBreakdown || []).map((c) => c.category)
  );
  const emptyCategories = CORE_CATEGORIES.filter(
    (name) => !presentCategories.has(name)
  );

  const totalRaisedSafe = Math.max(Number(summary?.totalRaised) || 0, 1);
  const maxCatRaised = Math.max(
    ...(categoryBreakdown || []).map((c) => c.raised),
    1
  );
  const hasMonthlyData = series.some((m) =>
    chartMode === "amount" ? m.amount > 0 : m.count > 0
  );
  const maxBucketCount = Math.max(
    ...(pledgeBuckets || []).map((b) => b.count),
    1
  );
  const totalCampaignsSafe = Math.max(Number(summary?.totalCampaigns) || 0, 1);

  return (
    <div className="bg-gray-50 min-h-screen">
      <PageHeader
        navProps={{
          backTo: "/",
          backLabel: "Home",
          items: [{ label: "Home", to: "/" }, { label: "Analytics" }],
        }}
        kicker={scope === "platform" ? "Platform Insights" : "Creator Insights"}
        title="Analytics"
        description={
          scope === "platform"
            ? "Aggregated performance across every campaign on Fundora."
            : "Live funding performance across the campaigns you own."
        }
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={Boolean(exporting)}
              className="px-4 py-2.5 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-50 text-gray-800 text-sm font-semibold transition-colors"
            >
              {exporting === "pdf" ? "Generating PDF..." : "Export PDF Report"}
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={Boolean(exporting)}
              className="px-5 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white text-sm font-semibold transition-colors"
            >
              {exporting === "csv" ? "Exporting..." : "Export CSV"}
            </button>
          </div>
        }
      />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 py-7 sm:py-8 space-y-6 sm:space-y-8 animate-fade-in-up">
        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Band 1: Essential KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-white border border-gray-200 rounded-2xl p-6">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Total Raised
              </p>
              <span className="text-[11px] font-bold text-green-700 bg-green-50 px-2 py-0.5 rounded-md tabular-nums">
                {summary?.goalAttainmentPct || 0}% of goal
              </span>
            </div>
            <p className="text-2xl xl:text-3xl font-extrabold text-gray-950 mt-2 tabular-nums truncate">
              ₹{Number(summary?.totalRaised || 0).toLocaleString("en-IN")}
            </p>
            <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden mt-3">
              <div
                className="h-full bg-green-600 rounded-full transition-all duration-700"
                style={{ width: `${summary?.goalAttainmentPct || 0}%` }}
              />
            </div>
            <p className="text-xs text-gray-500 mt-2 tabular-nums">
              of ₹{Number(summary?.totalGoal || 0).toLocaleString("en-IN")} combined goal
            </p>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Average Pledge
            </p>
            <p className="text-2xl xl:text-3xl font-extrabold text-gray-950 mt-2 tabular-nums truncate">
              ₹{Number(summary?.avgPledge || 0).toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-gray-500 mt-2 tabular-nums">
              Median ₹{Number(summary?.medianPledge || 0).toLocaleString("en-IN")} ·{" "}
              {summary?.totalTransactions || 0} completed
            </p>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Unique Backers
            </p>
            <p className="text-2xl xl:text-3xl font-extrabold text-gray-950 mt-2 tabular-nums">
              {summary?.uniqueSupporters || 0}
            </p>
            <p className="text-xs text-gray-500 mt-2">
              Distinct verified supporting accounts
            </p>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-6">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Campaigns
              </p>
              {summary?.fullyFundedCount > 0 && (
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md tabular-nums">
                  {summary.fullyFundedCount} funded
                </span>
              )}
            </div>
            <p className="text-2xl xl:text-3xl font-extrabold text-green-700 mt-2 tabular-nums">
              {summary?.totalCampaigns || 0}
            </p>
            <p className="text-xs text-gray-500 mt-2">
              {summary?.activeCampaigns || 0} active ·{" "}
              {summary?.completedCampaigns || 0} completed
              {summary?.cancelledCampaigns > 0
                ? ` · ${summary.cancelledCampaigns} cancelled`
                : ""}
            </p>
          </div>
        </div>

        {/* Band 2: Monthly Trend & Category Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* 6-Month Funding Trend */}
          <div className="lg:col-span-7 bg-white border border-gray-200 rounded-2xl p-6 flex flex-col">
            <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-gray-950">
                    Monthly Funding (Last 6 Months)
                  </h2>
                  {momDelta !== null && chartMode === "amount" && (
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-md tabular-nums ${
                        momDelta >= 0
                          ? "bg-green-50 text-green-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {momDelta >= 0 ? `+${momDelta}%` : `${momDelta}%`} vs prev mo
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-0.5">
                  {chartMode === "amount"
                    ? "Completed INR contributions grouped by month."
                    : "Number of completed pledges grouped by month."}
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Chart metric"
                className="relative inline-grid grid-cols-2 p-1 rounded-xl bg-gray-100 border border-gray-200 w-[164px] shrink-0"
              >
                <span
                  aria-hidden="true"
                  className="absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/2)] rounded-lg bg-white shadow-sm ring-1 ring-gray-200/80 transition-transform duration-200 ease-out"
                  style={{
                    transform:
                      chartMode === "amount"
                        ? "translateX(0%)"
                        : "translateX(100%)",
                  }}
                />
                <button
                  type="button"
                  role="tab"
                  aria-selected={chartMode === "amount"}
                  onClick={() => setChartMode("amount")}
                  className={`relative z-10 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    chartMode === "amount"
                      ? "text-gray-950"
                      : "text-gray-500 hover:text-gray-800"
                  }`}
                >
                  Amount
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={chartMode === "count"}
                  onClick={() => setChartMode("count")}
                  className={`relative z-10 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    chartMode === "count"
                      ? "text-gray-950"
                      : "text-gray-500 hover:text-gray-800"
                  }`}
                >
                  Pledges
                </button>
              </div>
            </div>

            {!hasMonthlyData ? (
              <div className="flex-1 min-h-[220px] rounded-xl border border-dashed border-gray-200 bg-gray-50/70 flex flex-col items-center justify-center text-center p-6">
                <p className="text-sm font-semibold text-gray-700">
                  No activity in the last 6 months
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Completed contributions will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto -mx-2 px-2 pb-1 flex-1 flex flex-col justify-end">
                <div className="min-w-[440px]">
                  <div className="grid grid-cols-6 gap-3 items-end h-56 pt-4 border-b border-gray-100">
                    {series.map((m) => {
                      const rawVal = chartMode === "amount" ? m.amount : m.count;
                      const heightPct =
                        rawVal > 0
                          ? Math.max(Math.round((rawVal / maxMonthValue) * 100), 6)
                          : 0;
                      return (
                        <div
                          key={m.month}
                          className="flex flex-col items-center justify-end h-full gap-2"
                        >
                          <span className="text-[11px] font-semibold text-gray-600 tabular-nums whitespace-nowrap">
                            {chartMode === "amount"
                              ? formatCompactINR(m.amount)
                              : m.count}
                          </span>
                          <div className="w-full max-w-[44px] flex-1 bg-gray-100 rounded-t-lg flex items-end overflow-hidden">
                            <div
                              className="w-full bg-green-600 rounded-t-lg transition-all duration-500"
                              style={{ height: `${heightPct}%` }}
                              title={`${m.month}: ₹${m.amount.toLocaleString("en-IN")} (${m.count} pledges)`}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-6 gap-3 mt-2.5 text-center">
                    {series.map((m) => (
                      <span
                        key={m.month}
                        className="text-xs font-medium text-gray-500 whitespace-nowrap"
                      >
                        {m.month}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Category Breakdown (Strictly Canonical 6 + Other) */}
          <div className="lg:col-span-5 bg-white border border-gray-200 rounded-2xl p-6 flex flex-col">
            <h2 className="text-lg font-bold text-gray-950 mb-1">
              Funding by Category
            </h2>
            <p className="text-xs text-gray-500 mb-6">
              Total raised across categories.
            </p>

            {(categoryBreakdown || []).length === 0 ? (
              <div className="flex-1 min-h-[200px] rounded-xl border border-dashed border-gray-200 bg-gray-50/70 flex flex-col items-center justify-center text-center p-6">
                <p className="text-sm font-semibold text-gray-700">
                  No categories yet
                </p>
                <p className="text-xs text-gray-500 mt-1 mb-4">
                  Launch a campaign to track category funding here.
                </p>
                <Link
                  to="/create"
                  className="text-xs font-semibold text-green-700 hover:underline"
                >
                  Create a campaign →
                </Link>
              </div>
            ) : (
              <div className="flex-1 flex flex-col gap-5">
                <ul className="space-y-4">
                  {categoryBreakdown.map((cat) => {
                    const widthPct = Math.round((cat.raised / maxCatRaised) * 100);
                    const sharePct = Math.round((cat.raised / totalRaisedSafe) * 100);
                    return (
                      <li key={cat.category}>
                        <div className="flex items-baseline justify-between gap-2 text-sm mb-1.5">
                          <span className="font-semibold text-gray-900 truncate">
                            {cat.category}
                            <span className="text-xs font-normal text-gray-500 ml-1.5">
                              ({cat.count})
                            </span>
                          </span>
                          <span className="font-bold text-gray-900 tabular-nums shrink-0">
                            ₹{cat.raised.toLocaleString("en-IN")}
                            <span className="text-xs font-medium text-gray-500 ml-1.5">
                              {sharePct}%
                            </span>
                          </span>
                        </div>
                        <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-green-600 rounded-full transition-all duration-700"
                            style={{
                              width: `${cat.raised > 0 ? Math.max(widthPct, 4) : 0}%`,
                            }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {categoryBreakdown.length <= 4 && emptyCategories.length > 0 && (
                  <div className="mt-auto rounded-xl border border-dashed border-gray-200 bg-gray-50/70 p-4 flex flex-col items-start justify-center gap-2.5">
                    <p className="text-xs font-semibold text-gray-700">
                      No campaigns in other categories yet
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {emptyCategories.map((name) => (
                        <span
                          key={name}
                          className="px-2.5 py-0.5 rounded-md bg-white border border-gray-200 text-[11px] font-medium text-gray-500"
                        >
                          {name}
                        </span>
                      ))}
                    </div>
                    <Link
                      to="/create"
                      className="text-xs font-semibold text-green-700 hover:underline pt-0.5"
                    >
                      Start a campaign →
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Band 3: Essential Portfolio Health & Pledge Brackets */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Campaign Health */}
          <div className="lg:col-span-6 bg-white border border-gray-200 rounded-2xl p-6">
            <h2 className="text-lg font-bold text-gray-950 mb-1">
              Campaign Health
            </h2>
            <p className="text-xs text-gray-500 mb-6">
              Status mix and goal-attainment stages across listed campaigns.
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-6">
              <StatusDonut
                active={summary?.activeCampaigns || 0}
                completed={summary?.completedCampaigns || 0}
                cancelled={summary?.cancelledCampaigns || 0}
              />

              <div className="flex-1 w-full space-y-3">
                {[
                  {
                    label: "Active",
                    value: summary?.activeCampaigns || 0,
                    dot: "bg-green-600",
                  },
                  {
                    label: "Completed",
                    value: summary?.completedCampaigns || 0,
                    dot: "bg-slate-500",
                  },
                  {
                    label: "Cancelled",
                    value: summary?.cancelledCampaigns || 0,
                    dot: "bg-red-600",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between text-sm"
                  >
                    <span className="flex items-center gap-2 text-gray-700 font-medium">
                      <span className={`w-2.5 h-2.5 rounded-full ${item.dot}`} />
                      {item.label}
                    </span>
                    <span className="font-bold text-gray-950 tabular-nums">
                      {item.value}
                      <span className="text-xs font-normal text-gray-500 ml-1.5">
                        ({Math.round((item.value / totalCampaignsSafe) * 100)}%)
                      </span>
                    </span>
                  </div>
                ))}

                <div className="pt-3 border-t border-gray-100 grid grid-cols-3 gap-2 text-center">
                  <div className="p-2 rounded-lg bg-emerald-50/70">
                    <p className="text-base font-extrabold text-emerald-700 tabular-nums">
                      {goalBuckets?.fullyFunded || 0}
                    </p>
                    <p className="text-[10px] font-semibold text-gray-600">
                      100%+ Funded
                    </p>
                  </div>
                  <div className="p-2 rounded-lg bg-gray-50">
                    <p className="text-base font-extrabold text-gray-900 tabular-nums">
                      {goalBuckets?.halfway || 0}
                    </p>
                    <p className="text-[10px] font-semibold text-gray-600">
                      50–99%
                    </p>
                  </div>
                  <div className="p-2 rounded-lg bg-gray-50">
                    <p className="text-base font-extrabold text-gray-900 tabular-nums">
                      {goalBuckets?.early || 0}
                    </p>
                    <p className="text-[10px] font-semibold text-gray-600">
                      Under 50%
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Pledge Size Distribution */}
          <div className="lg:col-span-6 bg-white border border-gray-200 rounded-2xl p-6">
            <h2 className="text-lg font-bold text-gray-950 mb-1">
              Contribution Size Distribution
            </h2>
            <p className="text-xs text-gray-500 mb-6">
              Completed pledge volume by INR bracket to guide reward tier pricing.
            </p>

            {(pledgeBuckets || []).length === 0 ? (
              <p className="text-sm text-gray-500 py-8 text-center">
                No completed contributions yet.
              </p>
            ) : (
              <div className="space-y-4">
                {pledgeBuckets.map((bucket) => {
                  const pct = Math.round((bucket.count / maxBucketCount) * 100);
                  return (
                    <div key={bucket.label}>
                      <div className="flex items-baseline justify-between gap-2 text-sm mb-1.5">
                        <span className="font-semibold text-gray-900">
                          {bucket.label}
                        </span>
                        <span className="text-xs font-semibold text-gray-600 tabular-nums">
                          {bucket.count} pledges ·{" "}
                          <span className="text-gray-950 font-bold">
                            ₹{Number(bucket.amount || 0).toLocaleString("en-IN")}
                          </span>
                        </span>
                      </div>
                      <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-600 rounded-full transition-all duration-700"
                          style={{
                            width: `${bucket.count > 0 ? Math.max(pct, 5) : 0}%`,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Band 4: Top Campaigns Table */}
        <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-200 flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-950">Top Campaigns</h2>
            <Link
              to="/dashboard"
              className="text-xs font-semibold text-green-700 hover:underline"
            >
              Manage in Dashboard →
            </Link>
          </div>

          {(topCampaigns || []).length === 0 ? (
            <p className="text-sm text-gray-500 p-8 text-center">
              No campaigns to analyze yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left border-collapse">
                <thead className="bg-gray-50 border-b border-gray-200 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  <tr>
                    <th className="px-6 py-3.5">Campaign</th>
                    <th className="px-6 py-3.5">Category</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5">Raised / Goal</th>
                    <th className="px-6 py-3.5">Progress</th>
                    <th className="px-6 py-3.5 text-right">Backers</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {topCampaigns.map((c) => {
                    const pct =
                      c.goalAmount > 0
                        ? Math.min(
                            Math.round((c.raisedAmount / c.goalAmount) * 100),
                            100
                          )
                        : 0;
                    return (
                      <tr key={c._id} className="hover:bg-gray-50/70">
                        <td className="px-6 py-4 font-semibold text-gray-900">
                          <Link
                            to={`/campaign/${c._id}`}
                            className="hover:text-green-700"
                          >
                            {c.title}
                          </Link>
                        </td>
                        <td className="px-6 py-4 text-gray-600">{c.category}</td>
                        <td className="px-6 py-4">
                          <span
                            className={`px-2 py-0.5 text-[11px] font-semibold rounded-md border capitalize ${
                              STATUS_STYLE[c.status] || STATUS_STYLE.completed
                            }`}
                          >
                            {c.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 tabular-nums whitespace-nowrap">
                          <span className="font-semibold text-gray-900">
                            ₹{c.raisedAmount.toLocaleString("en-IN")}
                          </span>
                          <span className="text-xs text-gray-500 ml-1">
                            / ₹{c.goalAmount.toLocaleString("en-IN")}
                          </span>
                        </td>
                        <td className="px-6 py-4 w-44">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-green-600 rounded-full"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="text-xs font-bold text-green-700 tabular-nums w-9 text-right">
                              {pct}%
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right text-gray-700 tabular-nums">
                          {c.supportersCount}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Band 5: Recent Verified Contributions with Instant PDF Receipt */}
        <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-gray-950">
                Recent Contributions
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Latest verified INR pledges across your {scope === "platform" ? "platform" : "campaigns"}.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={Boolean(exporting)}
              className="text-xs font-semibold text-green-700 hover:underline disabled:opacity-50"
            >
              Export all CSV →
            </button>
          </div>

          {(recentTransactions || []).length === 0 ? (
            <p className="text-sm text-gray-500 p-8 text-center">
              No verified contributions recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left border-collapse">
                <thead className="bg-gray-50 border-b border-gray-200 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  <tr>
                    <th className="px-6 py-3.5">Date</th>
                    <th className="px-6 py-3.5">Campaign</th>
                    <th className="px-6 py-3.5">Backer</th>
                    <th className="px-6 py-3.5">Perk / Tier</th>
                    <th className="px-6 py-3.5">Amount</th>
                    <th className="px-6 py-3.5 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {recentTransactions.map((tx) => (
                    <tr key={tx._id} className="hover:bg-gray-50/70">
                      <td className="px-6 py-3.5 text-xs text-gray-600 whitespace-nowrap">
                        {tx.createdAt
                          ? new Date(tx.createdAt).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })
                          : "—"}
                      </td>
                      <td className="px-6 py-3.5 font-medium text-gray-900 max-w-[240px] truncate">
                        {tx.campaignId ? (
                          <Link
                            to={`/campaign/${tx.campaignId}`}
                            className="hover:text-green-700 hover:underline"
                          >
                            {tx.campaignTitle}
                          </Link>
                        ) : (
                          tx.campaignTitle
                        )}
                      </td>
                      <td className="px-6 py-3.5 text-gray-700 whitespace-nowrap">
                        {tx.backer}
                      </td>
                      <td className="px-6 py-3.5 text-xs text-gray-600 whitespace-nowrap">
                        {tx.tierTitle || "—"}
                      </td>
                      <td className="px-6 py-3.5 font-bold text-gray-950 tabular-nums whitespace-nowrap">
                        ₹{Number(tx.amount || 0).toLocaleString("en-IN")}
                      </td>
                      <td className="px-6 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={downloadingTxId === tx._id}
                          onClick={() => handleDownloadReceipt(tx._id)}
                          className="px-2.5 py-1 rounded-lg border border-green-200 bg-green-50/80 hover:bg-green-100 disabled:opacity-50 text-[11px] font-semibold text-green-800 transition-colors"
                        >
                          {downloadingTxId === tx._id ? "..." : "PDF"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
