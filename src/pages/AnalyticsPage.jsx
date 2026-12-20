import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "../utils/axiosInstance";
import PageHeader from "../components/PageHeader";
import PageSkeleton from "../components/PageSkeleton";

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);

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
    setExporting(true);
    try {
      const res = await axios.get("/analytics/export", {
        responseType: "blob",
      });
      const url = URL.createObjectURL(res.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = "fundora-contributions.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.message || "CSV export failed.");
    } finally {
      setExporting(false);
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

  const { scope, summary, categoryBreakdown, monthlySeries, topCampaigns } =
    data || {};
  const maxMonthAmount = Math.max(
    ...(monthlySeries || []).map((m) => m.amount),
    1
  );
  const maxCatRaised = Math.max(
    ...(categoryBreakdown || []).map((c) => c.raised),
    1
  );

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
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={exporting}
            className="px-5 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white text-sm font-semibold transition-colors"
          >
            {exporting ? "Exporting..." : "Export Contributions CSV"}
          </button>
        }
      />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 py-7 sm:py-8 space-y-8 animate-fade-in-up">
        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-white border border-gray-200 rounded-2xl p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Total Raised
            </p>
            <p className="text-3xl font-extrabold text-gray-950 mt-2 tabular-nums">
              ₹{Number(summary?.totalRaised || 0).toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              of ₹{Number(summary?.totalGoal || 0).toLocaleString("en-IN")} combined
              goal
            </p>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Average Pledge
            </p>
            <p className="text-3xl font-extrabold text-gray-950 mt-2 tabular-nums">
              ₹{Number(summary?.avgPledge || 0).toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {summary?.totalTransactions || 0} completed transactions
            </p>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Unique Backers
            </p>
            <p className="text-3xl font-extrabold text-gray-950 mt-2 tabular-nums">
              {summary?.uniqueSupporters || 0}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Distinct supporting accounts
            </p>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Campaigns
            </p>
            <p className="text-3xl font-extrabold text-green-700 mt-2 tabular-nums">
              {summary?.totalCampaigns || 0}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {summary?.activeCampaigns || 0} active ·{" "}
              {summary?.completedCampaigns || 0} completed
            </p>
          </div>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* 6-Month Funding Trend */}
          <div className="lg:col-span-7 bg-white border border-gray-200 rounded-2xl p-6">
            <div className="flex items-baseline justify-between mb-6">
              <div>
                <h2 className="text-lg font-bold text-gray-950">
                  Monthly Funding (Last 6 Months)
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Completed INR contributions grouped by month.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-6 gap-3 items-end h-56 pt-4 border-b border-gray-100">
              {(monthlySeries || []).map((m) => {
                const heightPct =
                  m.amount > 0
                    ? Math.max(Math.round((m.amount / maxMonthAmount) * 100), 6)
                    : 0;
                return (
                  <div
                    key={m.month}
                    className="flex flex-col items-center justify-end h-full gap-2"
                  >
                    <span className="text-[11px] font-semibold text-gray-600 tabular-nums">
                      {m.amount > 0
                        ? `₹${m.amount.toLocaleString("en-IN")}`
                        : "₹0"}
                    </span>
                    <div className="w-full max-w-[44px] flex-1 bg-gray-100 rounded-t-lg flex items-end overflow-hidden">
                      <div
                        className="w-full bg-green-600 rounded-t-lg transition-all duration-700"
                        style={{ height: `${heightPct}%` }}
                        title={`${m.month}: ₹${m.amount.toLocaleString("en-IN")} (${m.count} pledges)`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="grid grid-cols-6 gap-3 mt-2 text-center">
              {(monthlySeries || []).map((m) => (
                <span key={m.month} className="text-xs font-medium text-gray-500">
                  {m.month}
                </span>
              ))}
            </div>
          </div>

          {/* Category Breakdown */}
          <div className="lg:col-span-5 bg-white border border-gray-200 rounded-2xl p-6">
            <h2 className="text-lg font-bold text-gray-950 mb-1">
              Funding by Category
            </h2>
            <p className="text-xs text-gray-500 mb-6">
              Total raised across campaign categories.
            </p>

            {(categoryBreakdown || []).length === 0 ? (
              <p className="text-sm text-gray-500 py-8 text-center">
                No category data yet.
              </p>
            ) : (
              <ul className="space-y-4">
                {categoryBreakdown.map((cat) => {
                  const widthPct = Math.round((cat.raised / maxCatRaised) * 100);
                  return (
                    <li key={cat.category}>
                      <div className="flex items-baseline justify-between text-sm mb-1.5">
                        <span className="font-semibold text-gray-900">
                          {cat.category}
                          <span className="text-xs font-normal text-gray-500 ml-1.5">
                            ({cat.count})
                          </span>
                        </span>
                        <span className="font-bold text-gray-900 tabular-nums">
                          ₹{cat.raised.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-green-600 rounded-full transition-all duration-700"
                          style={{ width: `${cat.raised > 0 ? Math.max(widthPct, 4) : 0}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {/* Top Campaigns Table */}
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
              <table className="w-full text-left border-collapse">
                <thead className="bg-gray-50 border-b border-gray-200 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  <tr>
                    <th className="px-6 py-3.5">Campaign</th>
                    <th className="px-6 py-3.5">Category</th>
                    <th className="px-6 py-3.5">Raised</th>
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
                        <td className="px-6 py-4 font-semibold text-gray-900 tabular-nums">
                          ₹{c.raisedAmount.toLocaleString("en-IN")}
                        </td>
                        <td className="px-6 py-4 w-48">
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
      </div>
    </div>
  );
}

