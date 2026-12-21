import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import axios from "../utils/axiosInstance";
import CampaignCard from "../components/CampaignCard";
import PageNav from "../components/PageNav";
import PageSkeleton from "../components/PageSkeleton";

const PRIMARY_CATEGORIES = [
  "Health",
  "Education",
  "Environment",
  "Technology",
  "Community",
  "Arts",
];
const FILTER_CATEGORIES = ["All", ...PRIMARY_CATEGORIES, "Other"];

const STATUS_OPTIONS = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "ended", label: "Ended" },
];
const VALID_STATUSES = new Set(STATUS_OPTIONS.map((o) => o.value));

function isCampaignEnded(campaign) {
  if (!campaign) return true;
  if (campaign.status !== "active") return true;
  if (!campaign.deadline) return false;
  return new Date(campaign.deadline).getTime() <= Date.now();
}

export default function Explore() {
  const user = useSelector((state) => state.auth.user);
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const initialCategory = searchParams.get("category") || "All";
  const initialStatus = searchParams.get("status") || "all";

  const [search, setSearch] = useState(initialQuery);
  const [activeCategory, setActiveCategory] = useState(
    FILTER_CATEGORIES.includes(initialCategory) ? initialCategory : "All"
  );
  const [statusFilter, setStatusFilter] = useState(
    VALID_STATUSES.has(initialStatus) ? initialStatus : "all"
  );
  const [sortBy, setSortBy] = useState("mostFunded");
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const qParam = searchParams.get("q") || "";
    const catParam = searchParams.get("category") || "All";
    const statusParam = searchParams.get("status") || "all";
    setSearch(qParam);
    setActiveCategory(
      FILTER_CATEGORIES.includes(catParam) ? catParam : "All"
    );
    setStatusFilter(VALID_STATUSES.has(statusParam) ? statusParam : "all");
  }, [searchParams]);

  const fetchCampaigns = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await axios.get("/campaigns");
      setCampaigns(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Error fetching campaigns:", err.message);
      setError(
        "Failed to load campaigns. Please check your connection and try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  const handleSearchChange = (value) => {
    setSearch(value);
    const next = new URLSearchParams(searchParams);
    if (value.trim()) {
      next.set("q", value);
    } else {
      next.delete("q");
    }
    setSearchParams(next, { replace: true });
  };

  const handleCategoryChange = (cat) => {
    setActiveCategory(cat);
    const next = new URLSearchParams(searchParams);
    if (cat && cat !== "All") {
      next.set("category", cat);
    } else {
      next.delete("category");
    }
    setSearchParams(next, { replace: true });
  };

  const handleStatusChange = (status) => {
    setStatusFilter(status);
    const next = new URLSearchParams(searchParams);
    if (status && status !== "all") {
      next.set("status", status);
    } else {
      next.delete("status");
    }
    setSearchParams(next, { replace: true });
  };

  const activeCount = useMemo(
    () => campaigns.filter((c) => !isCampaignEnded(c)).length,
    [campaigns]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const normalizedPrimary = new Set(
      PRIMARY_CATEGORIES.map((c) => c.toLowerCase())
    );

    const matching = campaigns.filter((c) => {
      const cat = (c.category || "").trim().toLowerCase();
      const matchesCategory =
        activeCategory === "All"
          ? true
          : activeCategory === "Other"
          ? !normalizedPrimary.has(cat)
          : cat === activeCategory.toLowerCase();

      const ended = isCampaignEnded(c);
      const matchesStatus =
        statusFilter === "all"
          ? true
          : statusFilter === "active"
          ? !ended
          : ended;

      const matchesSearch =
        !q ||
        (c.title || "").toLowerCase().includes(q) ||
        (c.description || "").toLowerCase().includes(q) ||
        cat.includes(q);

      return matchesCategory && matchesStatus && matchesSearch;
    });

    return [...matching].sort((a, b) => {
      // Always list ongoing (active) campaigns before ended ones
      const aEnded = isCampaignEnded(a);
      const bEnded = isCampaignEnded(b);
      if (aEnded !== bEnded) return aEnded ? 1 : -1;

      if (sortBy === "mostFunded") {
        const ratioA = a.goalAmount > 0 ? a.raisedAmount / a.goalAmount : 0;
        const ratioB = b.goalAmount > 0 ? b.raisedAmount / b.goalAmount : 0;
        return ratioB - ratioA;
      }
      if (sortBy === "endingSoon") {
        return new Date(a.deadline) - new Date(b.deadline);
      }
      if (sortBy === "goalAsc") {
        return (a.goalAmount || 0) - (b.goalAmount || 0);
      }
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });
  }, [campaigns, activeCategory, statusFilter, search, sortBy]);

  const statusIndex = Math.max(
    STATUS_OPTIONS.findIndex((o) => o.value === statusFilter),
    0
  );

  const resetFilters = () => {
    setSearch("");
    setActiveCategory("All");
    setStatusFilter("all");
    setSortBy("mostFunded");
    setSearchParams({}, { replace: true });
  };

  const startCampaignPath =
    user?.role === "campaignOwner" || user?.role === "admin"
      ? "/create"
      : user
      ? "/dashboard"
      : "/register";

  if (loading) {
    return <PageSkeleton variant="directory" />;
  }

  return (
    <div className="bg-gray-50 min-h-screen">
      {/* Redesigned Page Header */}
      <section className="bg-gradient-to-br from-emerald-50/80 via-white to-green-50/40 border-b border-gray-200/80">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 pt-4 sm:pt-5 pb-8 sm:pb-10">
          <PageNav
            items={[
              { label: "Home", to: "/" },
              ...(activeCategory !== "All"
                ? [
                    { label: "Explore", to: "/explore" },
                    { label: activeCategory },
                  ]
                : [{ label: "Explore" }]),
            ]}
            className="mb-5"
          />
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 animate-fade-in-up">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2.5 mb-2.5">
                <span className="h-0.5 w-6 bg-green-600 rounded-full" />
                <span className="text-xs font-bold uppercase tracking-widest text-green-700">
                  Campaign Directory
                </span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-[2.6rem] font-extrabold text-gray-950 leading-tight mb-2.5">
                Discover projects{" "}
                <span className="text-green-600">worth backing</span>
              </h1>
              <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
                Browse community-driven campaigns across education, health,
                climate action, and local innovation.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto shrink-0">
              {!loading && !error && (
                <div className="inline-flex items-stretch divide-x divide-gray-200 bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm flex-1 sm:flex-none">
                  <div className="flex-1 sm:flex-none px-4 sm:px-5 py-2.5 min-w-[74px] text-center flex flex-col justify-center">
                    <p className="text-lg font-extrabold text-gray-950 leading-none tabular-nums">
                      {campaigns.length}
                    </p>
                    <p className="text-[11px] font-medium text-gray-500 mt-1 leading-none">
                      Total
                    </p>
                  </div>
                  <div className="flex-1 sm:flex-none px-4 sm:px-5 py-2.5 min-w-[74px] text-center flex flex-col justify-center">
                    <p className="text-lg font-extrabold text-green-700 leading-none tabular-nums">
                      {activeCount}
                    </p>
                    <p className="text-[11px] font-medium text-gray-500 mt-1 leading-none">
                      Active
                    </p>
                  </div>
                </div>
              )}

              <Link
                to={startCampaignPath}
                className="flex-1 sm:flex-none text-center px-5 py-3 rounded-xl bg-green-600 hover:bg-green-700 text-white text-sm font-semibold active:scale-[0.98] transition-all duration-200 shadow-sm whitespace-nowrap"
              >
                Start a Campaign
              </Link>
            </div>
          </div>

          {/* Integrated Search & Filter Bar */}
          <div className="mt-7 bg-white border border-gray-200/90 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <label htmlFor="explore-search" className="sr-only">
                  Search campaigns
                </label>
                <svg
                  className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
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
                  id="explore-search"
                  type="text"
                  placeholder="Search by campaign title, keyword, or category..."
                  value={search}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  className="w-full h-[42px] pl-10 pr-9 rounded-xl border border-gray-300 bg-gray-50/50 text-sm text-gray-900 placeholder-gray-400 focus:bg-white focus:border-green-600 focus:ring-1 focus:ring-green-600 transition-colors"
                />
                {search && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => handleSearchChange("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 text-base px-1"
                  >
                    ×
                  </button>
                )}
              </div>

              {/* 3-Way Sliding Status Filter */}
              <div
                role="tablist"
                aria-label="Filter campaigns by status"
                className="relative inline-grid grid-cols-3 p-1 rounded-xl bg-gray-100 border border-gray-200/90 h-[42px] w-full md:w-[234px] shrink-0"
              >
                <span
                  aria-hidden="true"
                  className="absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/3)] rounded-lg bg-white shadow-sm ring-1 ring-gray-200/80 transition-transform duration-300 ease-out"
                  style={{ transform: `translateX(${statusIndex * 100}%)` }}
                />
                {STATUS_OPTIONS.map((opt) => {
                  const selected = statusFilter === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => handleStatusChange(opt.value)}
                      className={`relative z-10 text-xs sm:text-sm font-semibold rounded-lg transition-colors duration-200 ${
                        selected
                          ? opt.value === "active"
                            ? "text-green-700"
                            : "text-gray-950"
                          : "text-gray-500 hover:text-gray-800"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <div className="md:w-48 shrink-0">
                <label htmlFor="explore-sort" className="sr-only">
                  Sort campaigns
                </label>
                <select
                  id="explore-sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-full h-[42px] px-3.5 rounded-xl border border-gray-300 bg-white text-sm font-medium text-gray-800 focus:border-green-600 focus:ring-1 focus:ring-green-600"
                >
                  <option value="mostFunded">Most Funded</option>
                  <option value="newest">Newest First</option>
                  <option value="endingSoon">Ending Soon</option>
                  <option value="goalAsc">Goal: Low to High</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3 pt-1">
              <div className="flex flex-nowrap sm:flex-wrap gap-2 overflow-x-auto no-scrollbar pb-1 sm:pb-0 -mx-1 px-1 sm:mx-0 sm:px-0">
                {FILTER_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleCategoryChange(cat)}
                    className={`shrink-0 whitespace-nowrap px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 border active:scale-[0.98] ${
                      activeCategory === cat
                        ? "bg-green-600 text-white border-green-600 shadow-sm"
                        : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100 hover:border-gray-300"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {!loading && !error && (
                <p className="text-xs font-medium text-gray-500">
                  Showing{" "}
                  <span className="font-semibold text-gray-800">
                    {filtered.length}
                  </span>{" "}
                  of {campaigns.length} campaigns
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 py-8 sm:py-10">
        {/* Campaign Grid */}
        {error ? (
          <div className="p-8 rounded-2xl border border-red-200 bg-red-50 text-center">
            <p className="text-sm font-medium text-red-800 mb-4">{error}</p>
            <button
              type="button"
              onClick={fetchCampaigns}
              className="px-4 py-2 rounded-lg bg-white border border-red-200 text-sm font-medium text-red-700 hover:bg-red-50 transition-colors"
            >
              Retry
            </button>
          </div>
        ) : filtered.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 animate-fade-in-up">
            {filtered.map((camp) => (
              <CampaignCard key={camp._id} campaign={camp} compact />
            ))}
          </div>
        ) : (
          <div className="p-12 rounded-2xl border border-dashed border-gray-300 bg-white text-center">
            <h2 className="text-lg font-bold text-gray-900 mb-2">
              No matching campaigns
            </h2>
            <p className="text-sm text-gray-600 mb-5">
              {campaigns.length === 0
                ? "There are no campaigns listed yet."
                : "Try adjusting your search keyword, status, or selected category."}
            </p>
            {(search || activeCategory !== "All" || statusFilter !== "all") && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 transition-colors"
              >
                Reset Filters
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
