import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import axios from "../utils/axiosInstance";
import CampaignCard from "../components/CampaignCard";

function CountUpNumber({ value, prefix = "", duration = 1100, startImmediately = false }) {
  const ref = useRef(null);
  const [display, setDisplay] = useState(0);
  const [inView, setInView] = useState(startImmediately);

  useEffect(() => {
    if (startImmediately) {
      setInView(true);
      return undefined;
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [startImmediately]);

  useEffect(() => {
    if (!inView) return undefined;
    const target = Number(value) || 0;
    if (target === 0) {
      setDisplay(0);
      return undefined;
    }
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      setDisplay(target);
      return undefined;
    }

    let frameId;
    const startTime = performance.now();
    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(target * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        setDisplay(target);
      }
    };
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value, duration, inView]);

  return (
    <span ref={ref}>
      {prefix}
      {display.toLocaleString("en-IN")}
    </span>
  );
}

const GALAXY_STARS = [
  { top: "12%", left: "8%", delay: "0s", size: "w-1 h-1" },
  { top: "24%", left: "18%", delay: "1.4s", size: "w-1.5 h-1.5" },
  { top: "15%", left: "34%", delay: "2.8s", size: "w-1 h-1" },
  { top: "38%", left: "11%", delay: "0.7s", size: "w-1 h-1" },
  { top: "68%", left: "14%", delay: "3.2s", size: "w-1.5 h-1.5" },
  { top: "78%", left: "28%", delay: "1.9s", size: "w-1 h-1" },
  { top: "18%", left: "58%", delay: "2.1s", size: "w-1 h-1" },
  { top: "29%", left: "74%", delay: "0.4s", size: "w-1.5 h-1.5" },
  { top: "14%", left: "89%", delay: "3.6s", size: "w-1 h-1" },
  { top: "52%", left: "84%", delay: "1.1s", size: "w-1 h-1" },
  { top: "72%", left: "76%", delay: "2.5s", size: "w-1.5 h-1.5" },
  { top: "82%", left: "91%", delay: "0.9s", size: "w-1 h-1" },
  { top: "44%", left: "93%", delay: "3.9s", size: "w-1 h-1" },
  { top: "86%", left: "52%", delay: "1.7s", size: "w-1 h-1" },
];

const CATEGORY_META = [
  {
    name: "Education",
    description: "Books, classrooms, and student learning.",
  },
  {
    name: "Health",
    description: "Medical kits, clinics, and clean water.",
  },
  {
    name: "Environment",
    description: "Reforestation, zero-waste, and rivers.",
  },
  {
    name: "Technology",
    description: "Solar schools, tools, and coding.",
  },
  {
    name: "Community",
    description: "Local relief and neighborhood drives.",
  },
  {
    name: "Arts",
    description: "Creative works and public workshops.",
  },
];

function SectionHeading({ kicker, title, description, rightSlot }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
      <div className="max-w-2xl">
        <div className="flex items-center gap-2.5 mb-2">
          <span className="h-0.5 w-6 bg-green-600 rounded-full" />
          <span className="text-xs font-bold uppercase tracking-widest text-green-700">
            {kicker}
          </span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-950">
          {title}
        </h2>
        {description && (
          <p className="text-sm sm:text-base text-gray-600 mt-1.5 leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {rightSlot && <div className="shrink-0">{rightSlot}</div>}
    </div>
  );
}

function CategoryTile({ cat, featured = false, className = "", sharePct = 0 }) {
  const [imgError, setImgError] = useState(false);
  const showImage = Boolean(cat.coverImage) && !imgError;

  return (
    <Link
      to={`/explore?category=${encodeURIComponent(cat.name)}`}
      className={`group relative overflow-hidden rounded-2xl bg-[#0f2419] block shadow-sm hover:shadow-xl transition-all duration-300 ${className}`}
    >
      {showImage ? (
        <img
          src={cat.coverImage}
          alt={cat.name}
          loading="lazy"
          onError={() => setImgError(true)}
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(34,197,94,0.28),_transparent_60%)]"
        />
      )}

      {/* Dark scrim for crisp text legibility */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 transition-opacity duration-300 ${
          featured
            ? "bg-gradient-to-t from-black/85 via-black/35 to-black/10 group-hover:from-black/90"
            : "bg-gradient-to-t from-black/85 via-black/40 to-black/15 group-hover:from-black/90"
        }`}
      />

      {/* Top row metadata */}
      <div className="relative z-10 h-full flex flex-col justify-between p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <span className="px-2.5 py-1 rounded-md bg-white/15 backdrop-blur-md border border-white/20 text-[11px] font-semibold text-white tabular-nums">
            {cat.count} {cat.count === 1 ? "campaign" : "campaigns"}
          </span>
          {sharePct > 0 && (
            <span className="text-[11px] font-semibold text-green-300 tabular-nums">
              {sharePct}% of funds
            </span>
          )}
        </div>

        {/* Bottom text content */}
        <div>
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <h3
                className={`font-extrabold text-white tracking-tight leading-tight ${
                  featured ? "text-2xl sm:text-3xl lg:text-4xl" : "text-xl sm:text-2xl"
                }`}
              >
                {cat.name}
              </h3>
              <p
                className={`text-white/80 mt-1 line-clamp-2 ${
                  featured ? "text-sm sm:text-base max-w-md" : "text-xs sm:text-sm"
                }`}
              >
                {cat.description}
              </p>
            </div>
            <span
              aria-hidden="true"
              className="w-9 h-9 rounded-full bg-white/15 backdrop-blur-sm border border-white/25 text-white flex items-center justify-center shrink-0 group-hover:bg-green-600 group-hover:border-green-500 group-hover:translate-x-0.5 transition-all duration-200"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.2"
                  d="M13 7l5 5m0 0l-5 5m5-5H6"
                />
              </svg>
            </span>
          </div>

          <div
            className={`flex items-center justify-between border-t border-white/15 ${
              featured ? "mt-5 pt-4" : "mt-3.5 pt-3"
            }`}
          >
            <span className="text-xs font-medium text-white/75">
              Total raised
            </span>
            <span
              className={`font-extrabold text-green-300 tabular-nums ${
                featured ? "text-lg sm:text-xl" : "text-sm sm:text-base"
              }`}
            >
              {cat.raised > 0
                ? `₹${cat.raised.toLocaleString("en-IN")}`
                : "Accepting pledges"}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

function CampaignSkeleton() {
  return (
    <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden animate-pulse">
      <div className="aspect-[16/10] bg-gray-200" />
      <div className="p-5 sm:p-6 space-y-3">
        <div className="h-5 w-3/4 bg-gray-200 rounded" />
        <div className="h-4 w-full bg-gray-100 rounded" />
        <div className="h-4 w-2/3 bg-gray-100 rounded" />
        <div className="h-2.5 w-full bg-gray-200 rounded-full mt-4" />
        <div className="flex gap-2.5 pt-3">
          <div className="h-10 flex-1 bg-gray-200 rounded-lg" />
          <div className="h-10 flex-1 bg-gray-200 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

function isCampaignActive(campaign) {
  if (!campaign || campaign.status !== "active") return false;
  if (!campaign.deadline) return true;
  return new Date(campaign.deadline).getTime() > Date.now();
}

function getFundingRatio(campaign) {
  if (!campaign || !campaign.goalAmount || campaign.goalAmount <= 0) return 0;
  return (Number(campaign.raisedAmount) || 0) / campaign.goalAmount;
}

export default function Home() {
  const user = useSelector((state) => state.auth.user);
  const { hash } = useLocation();
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchCampaigns = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await axios.get("/campaigns");
      setCampaigns(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Error fetching campaigns:", err.message);
      setError("Unable to load live campaigns right now.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  // Re-align hash anchor scrolling after live campaign cards finish loading
  useEffect(() => {
    if (loading || !hash) return;
    const targetId = hash.slice(1);
    const frame = requestAnimationFrame(() => {
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [loading, hash]);

  const metrics = useMemo(() => {
    const totalRaised = campaigns.reduce(
      (sum, c) => sum + (Number(c.raisedAmount) || 0),
      0
    );
    const supporterIds = new Set();
    campaigns.forEach((c) => {
      if (Array.isArray(c.supporters)) {
        c.supporters.forEach((id) => supporterIds.add(String(id)));
      }
    });
    const activeCount = campaigns.filter(isCampaignActive).length;
    const halfwayFunded = campaigns.filter((c) => getFundingRatio(c) >= 0.5).length;
    const totalBackingsCount = campaigns.reduce(
      (sum, c) => sum + (Array.isArray(c.supporters) ? c.supporters.length : 0),
      0
    );
    return {
      totalRaised,
      totalCampaigns: campaigns.length,
      activeCount,
      halfwayFunded,
      uniqueSupporters: supporterIds.size,
      totalBackingsCount,
    };
  }, [campaigns]);

  const { populatedCategories, emptyCategories } = useMemo(() => {
    const stats = {};
    CATEGORY_META.forEach((c) => {
      stats[c.name.toLowerCase()] = {
        count: 0,
        raised: 0,
        coverImage: "",
        bestRatio: -1,
      };
    });

    campaigns.forEach((camp) => {
      const key = (camp.category || "").trim().toLowerCase();
      if (stats[key]) {
        stats[key].count += 1;
        stats[key].raised += Number(camp.raisedAmount) || 0;
        const ratio = getFundingRatio(camp);
        if (camp.image && ratio > stats[key].bestRatio) {
          stats[key].bestRatio = ratio;
          stats[key].coverImage = camp.image;
        }
      }
    });

    const enriched = CATEGORY_META.map((cat) => ({
      ...cat,
      ...(stats[cat.name.toLowerCase()] || {
        count: 0,
        raised: 0,
        coverImage: "",
      }),
    }));

    const populated = enriched
      .filter((c) => c.count > 0)
      .sort((a, b) => b.raised - a.raised);
    const empty = enriched.filter((c) => c.count === 0);

    return { populatedCategories: populated, emptyCategories: empty };
  }, [campaigns]);

  const { spotlightCampaign, trendingCampaigns, heroQueue } = useMemo(() => {
    if (campaigns.length === 0) {
      return { spotlightCampaign: null, trendingCampaigns: [], heroQueue: [] };
    }

    const activeFunded = campaigns
      .filter((c) => isCampaignActive(c) && getFundingRatio(c) >= 0.05)
      .sort((a, b) => getFundingRatio(b) - getFundingRatio(a));

    const byMomentum = [...campaigns].sort(
      (a, b) => getFundingRatio(b) - getFundingRatio(a)
    );

    const spotlight = activeFunded[0] || byMomentum[0];

    const activeAll = campaigns
      .filter(isCampaignActive)
      .sort((a, b) => getFundingRatio(b) - getFundingRatio(a));

    const seen = new Set();
    const combined = [];

    for (const item of [...activeAll, ...byMomentum]) {
      if (!seen.has(item._id)) {
        seen.add(item._id);
        combined.push(item);
      }
      if (combined.length >= 6) break;
    }

    const queue = combined
      .filter((item) => item._id !== spotlight?._id)
      .slice(0, 2);

    return {
      spotlightCampaign: spotlight,
      trendingCampaigns: combined,
      heroQueue: queue,
    };
  }, [campaigns]);

  const startCampaignPath =
    user?.role === "campaignOwner" || user?.role === "admin"
      ? "/create"
      : user
      ? "/dashboard"
      : "/register";

  return (
    <div className="bg-white text-gray-900">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-gray-200/80 bg-[radial-gradient(ellipse_at_top_right,_rgba(22,163,74,0.10),_transparent_55%)]">
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none opacity-[0.045] bg-[radial-gradient(#15803d_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_center,black_45%,transparent_85%)]"
        />

        <div className="relative max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 pt-5 sm:pt-6 lg:pt-7 pb-8 lg:pb-9 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-7 lg:pt-1 text-left animate-fade-in-up">
            <h1 className="text-3xl sm:text-5xl lg:text-[3.4rem] font-extrabold text-gray-950 leading-[1.09] mb-4">
              Fuel ideas,{" "}
              <span className="text-green-600">fund real causes</span>, and
              follow every milestone.
            </h1>

            <p className="text-base sm:text-lg text-gray-600 leading-relaxed max-w-xl mb-6">
              Fundora connects creators with backers through transparent
              campaign goals, verified INR payments, and instant downloadable
              donation receipts.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/explore"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-green-600 hover:bg-green-700 text-white text-sm sm:text-base font-semibold active:scale-[0.98] transition-all duration-200 shadow-sm hover:shadow-md"
              >
                <span>Explore Campaigns</span>
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2.2"
                    d="M13 7l5 5m0 0l-5 5m5-5H6"
                  />
                </svg>
              </Link>
              <Link
                to={startCampaignPath}
                className="px-6 py-3 rounded-xl bg-white hover:bg-gray-50 text-gray-800 border border-gray-300 text-sm sm:text-base font-semibold active:scale-[0.98] transition-all duration-200"
              >
                Start a Campaign
              </Link>
            </div>

            {/* Quick Category Browse Links */}
            <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-gray-500 mr-1">Popular:</span>
              {["Education", "Health", "Environment", "Technology"].map(
                (cat) => (
                  <Link
                    key={cat}
                    to={`/explore?category=${encodeURIComponent(cat)}`}
                    className="px-2.5 py-1 rounded-md bg-white border border-gray-200 text-gray-700 hover:border-green-300 hover:text-green-700 font-medium transition-colors"
                  >
                    {cat}
                  </Link>
                )
              )}
            </div>

            {/* Live Hero Metrics Strip */}
            <div className="mt-7 pt-5 border-t border-gray-200/80 grid grid-cols-3 divide-x divide-gray-200 max-w-lg">
              <div className="pr-4">
                <p className="text-xl sm:text-2xl font-extrabold text-gray-950 tabular-nums">
                  {loading || error ? (
                    "—"
                  ) : (
                    <CountUpNumber
                      value={metrics.totalRaised}
                      prefix="₹"
                      startImmediately
                    />
                  )}
                </p>
                <p className="text-xs font-medium text-gray-500 mt-0.5">
                  Total raised
                </p>
              </div>
              <div className="px-4">
                <p className="text-xl sm:text-2xl font-extrabold text-gray-950 tabular-nums">
                  {loading || error ? (
                    "—"
                  ) : (
                    <CountUpNumber
                      value={metrics.totalCampaigns}
                      startImmediately
                    />
                  )}
                </p>
                <p className="text-xs font-medium text-gray-500 mt-0.5">
                  Campaigns listed
                </p>
              </div>
              <div className="pl-4">
                <p className="text-xl sm:text-2xl font-extrabold text-gray-950 tabular-nums">
                  {loading || error ? (
                    "—"
                  ) : (
                    <CountUpNumber
                      value={metrics.uniqueSupporters}
                      startImmediately
                    />
                  )}
                </p>
                <p className="text-xs font-medium text-gray-500 mt-0.5">
                  Unique backers
                </p>
              </div>
            </div>

            {/* Live Highlights Row (balances left hero column with real data) */}
            {!loading && !error && (
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
                <Link
                  to="/explore?status=active"
                  className="group p-4 rounded-xl bg-white border border-gray-200/90 hover:border-green-300 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-all flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                      Funding Momentum
                    </p>
                    <p className="text-sm font-bold text-gray-950 mt-0.5 tabular-nums">
                      {metrics.activeCount} active · {metrics.halfwayFunded}{" "}
                      halfway+
                    </p>
                    <div className="mt-2 h-1.5 w-36 max-w-full bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-green-600 rounded-full"
                        style={{
                          width: `${
                            metrics.totalCampaigns > 0
                              ? Math.max(
                                  Math.round(
                                    (metrics.halfwayFunded /
                                      metrics.totalCampaigns) *
                                      100
                                  ),
                                  8
                                )
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-green-700 group-hover:translate-x-0.5 transition-transform shrink-0">
                    →
                  </span>
                </Link>

                {populatedCategories[0] ? (
                  <Link
                    to={`/explore?category=${encodeURIComponent(
                      populatedCategories[0].name
                    )}`}
                    className="group p-4 rounded-xl bg-white border border-gray-200/90 hover:border-green-300 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-all flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                        Leading Cause
                      </p>
                      <p className="text-sm font-bold text-gray-950 mt-0.5 truncate">
                        {populatedCategories[0].name}
                      </p>
                      <p className="text-xs font-medium text-green-700 mt-1 tabular-nums">
                        ₹
                        {populatedCategories[0].raised.toLocaleString("en-IN")}{" "}
                        raised · {populatedCategories[0].count} projects
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-green-700 group-hover:translate-x-0.5 transition-transform shrink-0">
                      →
                    </span>
                  </Link>
                ) : (
                  <Link
                    to="/how-it-works"
                    className="group p-4 rounded-xl bg-white border border-gray-200/90 hover:border-green-300 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-all flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                        How It Works
                      </p>
                      <p className="text-sm font-bold text-gray-950 mt-0.5">
                        Verified INR checkout
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        Instant receipts &amp; live updates
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-green-700 group-hover:translate-x-0.5 transition-transform shrink-0">
                      →
                    </span>
                  </Link>
                )}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 animate-fade-in-up anim-delay-100">
            {loading ? (
              <CampaignSkeleton />
            ) : spotlightCampaign ? (
              <div className="bg-white border border-gray-200/90 rounded-2xl overflow-hidden shadow-xl shadow-gray-900/[0.06]">
                {/* Window Header */}
                <div className="px-4 py-2.5 bg-gray-50 border-b border-gray-200/80 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isCampaignActive(spotlightCampaign)
                          ? "bg-green-500"
                          : "bg-gray-400"
                      }`}
                    />
                    <span className="text-[11px] font-bold uppercase tracking-wider text-gray-600">
                      Featured Snapshot
                    </span>
                  </div>
                  <Link
                    to="/explore"
                    className="text-xs font-semibold text-green-700 hover:underline"
                  >
                    View all →
                  </Link>
                </div>

                {/* Featured Campaign Main Preview */}
                {(() => {
                  const raised = Number(spotlightCampaign.raisedAmount) || 0;
                  const goal = Number(spotlightCampaign.goalAmount) || 0;
                  const pct =
                    goal > 0
                      ? Math.min(Math.round((raised / goal) * 100), 100)
                      : 0;
                  const isActive = isCampaignActive(spotlightCampaign);

                  return (
                    <div className="p-4">
                      <Link
                        to={`/campaign/${spotlightCampaign._id}`}
                        className="group relative block aspect-[16/7] w-full rounded-xl overflow-hidden bg-gray-100 mb-3"
                      >
                        <img
                          src={spotlightCampaign.image}
                          alt={spotlightCampaign.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/50 to-transparent pointer-events-none" />
                        <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-md bg-white/95 text-[10px] font-bold uppercase tracking-wider text-green-700 shadow-sm">
                          {spotlightCampaign.category || "General"}
                        </span>
                        <span
                          className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md text-[10px] font-semibold shadow-sm ${
                            isActive
                              ? "bg-green-600 text-white"
                              : "bg-gray-900/75 text-white"
                          }`}
                        >
                          {isActive ? "Active" : "Ended"}
                        </span>
                      </Link>

                      <Link
                        to={`/campaign/${spotlightCampaign._id}`}
                        className="block font-bold text-base sm:text-lg text-gray-950 hover:text-green-700 transition-colors line-clamp-1"
                      >
                        {spotlightCampaign.title}
                      </Link>
                      <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">
                        {spotlightCampaign.description}
                      </p>

                      <div className="mt-3">
                        <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden mb-1.5">
                          <div
                            className="h-full bg-gradient-to-r from-green-500 to-emerald-600 rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="flex items-baseline justify-between text-xs">
                          <span className="font-bold text-gray-950 tabular-nums">
                            ₹{raised.toLocaleString("en-IN")}
                            <span className="font-normal text-gray-500 ml-1">
                              of ₹{goal.toLocaleString("en-IN")}
                            </span>
                          </span>
                          <span className="font-bold text-green-700 tabular-nums">
                            {pct}%
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 mt-3.5">
                        <Link
                          to={`/campaign/${spotlightCampaign._id}`}
                          className={`text-center px-3 py-2 rounded-lg text-xs font-semibold border border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-800 transition-colors ${
                            isActive ? "flex-1" : "w-full"
                          }`}
                        >
                          View Details
                        </Link>
                        {isActive && (
                          <Link
                            to={`/support/${spotlightCampaign._id}`}
                            className="flex-1 text-center px-3 py-2 rounded-lg text-xs font-semibold bg-green-600 hover:bg-green-700 text-white transition-colors"
                          >
                            Support Now
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* Also Trending Mini Queue */}
                {heroQueue.length > 0 && (
                  <div className="border-t border-gray-100 bg-gray-50/60 divide-y divide-gray-100">
                    {heroQueue.map((item) => {
                      const raised = Number(item.raisedAmount) || 0;
                      const goal = Number(item.goalAmount) || 0;
                      const pct =
                        goal > 0
                          ? Math.min(Math.round((raised / goal) * 100), 100)
                          : 0;
                      return (
                        <Link
                          key={item._id}
                          to={`/campaign/${item._id}`}
                          className="group flex items-center gap-3 px-4 py-2.5 hover:bg-white transition-colors"
                        >
                          <img
                            src={item.image}
                            alt={item.title}
                            className="w-12 h-9 rounded-lg object-cover bg-gray-200 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-gray-900 group-hover:text-green-700 truncate transition-colors">
                              {item.title}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              <div className="flex-1 h-1.5 bg-gray-200/80 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-green-600 rounded-full"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <span className="text-[11px] font-bold text-green-700 tabular-nums shrink-0">
                                {pct}%
                              </span>
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-green-700 mb-2">
                  Platform Overview
                </p>
                <h2 className="text-xl font-bold text-gray-950 mb-2">
                  Launch or back a verified project
                </h2>
                <p className="text-sm text-gray-600 leading-relaxed mb-6">
                  Campaigns include clear funding targets, target deadlines, and
                  direct Razorpay checkout with instant PDF invoices.
                </p>
                <Link
                  to="/explore"
                  className="inline-flex items-center text-sm font-semibold text-green-700 hover:text-green-800"
                >
                  Browse active campaigns →
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Full-Width Anchored Capabilities Bar */}
        <div className="relative border-t border-gray-200/80 bg-white/80 backdrop-blur-sm">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 py-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-lg bg-green-50 border border-green-100 text-green-700 flex items-center justify-center shrink-0">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-gray-950 truncate">Verified INR Payments</p>
                <p className="text-[11px] text-gray-500 truncate">Razorpay HMAC-checked pledges</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-lg bg-green-50 border border-green-100 text-green-700 flex items-center justify-center shrink-0">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-gray-950 truncate">Instant PDF Receipts</p>
                <p className="text-[11px] text-gray-500 truncate">Download anytime in Dashboard</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-lg bg-green-50 border border-green-100 text-green-700 flex items-center justify-center shrink-0">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-gray-950 truncate">Live Backing &amp; Updates</p>
                <p className="text-[11px] text-gray-500 truncate">Persisted real-time notifications</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-lg bg-green-50 border border-green-100 text-green-700 flex items-center justify-center shrink-0">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-gray-950 truncate">Creator Analytics &amp; CSV</p>
                <p className="text-[11px] text-gray-500 truncate">Track momentum &amp; export pledges</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Explore by Cause — Editorial Photo Bento Grid */}
      <section className="py-12 sm:py-16 bg-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10">
          <SectionHeading
            kicker="Categories"
            title="Explore by Cause"
            description="Browse funded initiatives by focus area, ranked by community support."
            rightSlot={
              <Link
                to="/explore"
                className="inline-flex items-center px-4 py-2 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 text-sm font-semibold text-green-700 hover:text-green-800 whitespace-nowrap transition-colors"
              >
                All categories →
              </Link>
            }
          />

          {loading ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 animate-pulse">
              <div className="lg:col-span-6 h-[380px] lg:h-[440px] rounded-2xl bg-gray-200" />
              <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="sm:col-span-2 h-[210px] rounded-2xl bg-gray-200" />
                <div className="h-[210px] rounded-2xl bg-gray-200" />
                <div className="h-[210px] rounded-2xl bg-gray-200" />
              </div>
            </div>
          ) : populatedCategories.length >= 4 ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Featured Top Category */}
              <CategoryTile
                cat={populatedCategories[0]}
                featured
                sharePct={
                  metrics.totalRaised > 0
                    ? Math.round(
                        (populatedCategories[0].raised / metrics.totalRaised) *
                          100
                      )
                    : 0
                }
                className="lg:col-span-6 min-h-[340px] lg:min-h-[440px]"
              />

              {/* Secondary Categories */}
              <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
                <CategoryTile
                  cat={populatedCategories[1]}
                  sharePct={
                    metrics.totalRaised > 0
                      ? Math.round(
                          (populatedCategories[1].raised /
                            metrics.totalRaised) *
                            100
                        )
                      : 0
                  }
                  className="sm:col-span-2 min-h-[210px]"
                />
                {populatedCategories.slice(2, 4).map((cat) => (
                  <CategoryTile
                    key={cat.name}
                    cat={cat}
                    sharePct={
                      metrics.totalRaised > 0
                        ? Math.round((cat.raised / metrics.totalRaised) * 100)
                        : 0
                    }
                    className="min-h-[210px]"
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {(populatedCategories.length > 0
                ? populatedCategories
                : CATEGORY_META.map((c) => ({
                    ...c,
                    count: 0,
                    raised: 0,
                    coverImage: "",
                  }))
              ).map((cat) => (
                <CategoryTile
                  key={cat.name}
                  cat={cat}
                  sharePct={
                    metrics.totalRaised > 0
                      ? Math.round((cat.raised / metrics.totalRaised) * 100)
                      : 0
                  }
                  className="min-h-[230px]"
                />
              ))}
            </div>
          )}

          {/* Additional Open Categories Strip */}
          {!loading &&
            (emptyCategories.length > 0 || populatedCategories.length > 4) && (
              <div className="mt-6 pt-5 border-t border-gray-100 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2.5 text-sm">
                  <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 mr-1">
                    More categories:
                  </span>
                  {[...populatedCategories.slice(4), ...emptyCategories].map(
                    (cat) => (
                      <Link
                        key={cat.name}
                        to={`/explore?category=${encodeURIComponent(cat.name)}`}
                        className="px-3.5 py-1.5 rounded-full bg-gray-50 hover:bg-green-50 border border-gray-200 hover:border-green-300 text-xs sm:text-sm font-medium text-gray-700 hover:text-green-800 transition-colors"
                      >
                        {cat.name}
                        {cat.count > 0 && (
                          <span className="ml-1.5 text-gray-400 tabular-nums">
                            ({cat.count})
                          </span>
                        )}
                      </Link>
                    )
                  )}
                  <Link
                    to="/explore?category=Other"
                    className="px-3.5 py-1.5 rounded-full bg-gray-50 hover:bg-green-50 border border-gray-200 hover:border-green-300 text-xs sm:text-sm font-medium text-gray-700 hover:text-green-800 transition-colors"
                  >
                    Other
                  </Link>
                </div>

                <Link
                  to={startCampaignPath}
                  className="text-xs sm:text-sm font-semibold text-green-700 hover:text-green-800 whitespace-nowrap"
                >
                  Start a campaign in any cause →
                </Link>
              </div>
            )}
        </div>
      </section>

      {/* Our Impact (Bento Grid with Live Platform Data) */}
      <section className="py-12 sm:py-16 bg-gray-50 border-y border-gray-200/80">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10">
          <SectionHeading
            kicker="Live Platform Totals"
            title="Our Impact"
            description="Aggregated directly from campaigns currently hosted on Fundora."
            rightSlot={
              error ? (
                <span className="text-xs text-amber-700 font-medium">
                  Live database metrics unavailable
                </span>
              ) : null
            }
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Dark Featured Metric Card */}
            <div className="lg:col-span-5 relative overflow-hidden p-7 sm:p-8 rounded-2xl bg-[#0d1f16] text-white flex flex-col justify-between">
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(34,197,94,0.22),_transparent_60%)] pointer-events-none"
              />
              <div className="relative z-10">
                <span className="text-xs font-bold uppercase tracking-widest text-green-300">
                  Total Funds Raised
                </span>
                <p className="text-4xl sm:text-5xl font-extrabold mt-3 tabular-nums">
                  {loading ? (
                    "—"
                  ) : error ? (
                    "Unavailable"
                  ) : (
                    <CountUpNumber value={metrics.totalRaised} prefix="₹" />
                  )}
                </p>
                <p className="text-sm text-green-100/80 mt-3 leading-relaxed max-w-sm">
                  Every rupee shown here reflects verified contributions logged
                  against campaigns in the live database.
                </p>
              </div>
              <div className="relative z-10 pt-6 mt-6 border-t border-white/10 flex items-center justify-between text-xs text-green-200/90">
                <span>Currency: INR (₹)</span>
                <Link
                  to="/explore"
                  className="font-semibold text-white hover:text-green-300 transition-colors"
                >
                  View all projects →
                </Link>
              </div>
            </div>

            {/* 2x2 Metric Grid */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="p-6 rounded-2xl bg-white border border-gray-200 hover:border-green-200 hover:shadow-sm transition-all">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
                  Campaigns Listed
                </p>
                <p className="text-3xl font-extrabold text-gray-950 tabular-nums">
                  {loading ? (
                    "—"
                  ) : error ? (
                    "Unavailable"
                  ) : (
                    <CountUpNumber value={metrics.totalCampaigns} />
                  )}
                </p>
                <p className="text-xs text-gray-500 mt-1.5">
                  Across education, health, climate &amp; more
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-white border border-gray-200 hover:border-green-200 hover:shadow-sm transition-all">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
                  Unique Backers
                </p>
                <p className="text-3xl font-extrabold text-gray-950 tabular-nums">
                  {loading ? (
                    "—"
                  ) : error ? (
                    "Unavailable"
                  ) : (
                    <CountUpNumber value={metrics.uniqueSupporters} />
                  )}
                </p>
                <p className="text-xs text-gray-500 mt-1.5">
                  Distinct community supporters contributing
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-white border border-gray-200 hover:border-green-200 hover:shadow-sm transition-all">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
                  50%+ Goal Reached
                </p>
                <p className="text-3xl font-extrabold text-green-700 tabular-nums">
                  {loading ? (
                    "—"
                  ) : error ? (
                    "Unavailable"
                  ) : (
                    <CountUpNumber value={metrics.halfwayFunded} />
                  )}
                </p>
                <p className="text-xs text-gray-500 mt-1.5">
                  Campaigns halfway or further to their goal
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-white border border-gray-200 hover:border-green-200 hover:shadow-sm transition-all">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
                  Total Campaign Backings
                </p>
                <p className="text-3xl font-extrabold text-gray-950 tabular-nums">
                  {loading ? (
                    "—"
                  ) : error ? (
                    "Unavailable"
                  ) : (
                    <CountUpNumber value={metrics.totalBackingsCount} />
                  )}
                </p>
                <p className="text-xs text-gray-500 mt-1.5">
                  {loading || error
                    ? "Live backing records"
                    : `${metrics.activeCount} currently active`}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trending Campaigns */}
      <section className="py-12 sm:py-16 bg-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10">
          <SectionHeading
            kicker="Discover"
            title="Trending Campaigns"
            description="Top-funded and active initiatives backed by the Fundora community."
            rightSlot={
              <Link
                to="/explore"
                className="inline-flex items-center px-4 py-2 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 text-sm font-semibold text-green-700 hover:text-green-800 whitespace-nowrap transition-colors"
              >
                View all campaigns →
              </Link>
            }
          />

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <CampaignSkeleton key={n} />
              ))}
            </div>
          ) : error ? (
            <div className="p-8 rounded-2xl border border-red-200 bg-red-50/70 text-center">
              <p className="text-sm font-medium text-red-800 mb-4">{error}</p>
              <button
                type="button"
                onClick={fetchCampaigns}
                className="px-4 py-2 rounded-lg bg-white border border-red-200 text-sm font-medium text-red-700 hover:bg-red-50 transition-colors"
              >
                Try Again
              </button>
            </div>
          ) : trendingCampaigns.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
              {trendingCampaigns.map((campaign) => (
                <CampaignCard key={campaign._id} campaign={campaign} />
              ))}
            </div>
          ) : (
            <div className="p-10 rounded-2xl border border-dashed border-gray-300 bg-gray-50 text-center">
              <h3 className="text-lg font-bold text-gray-900 mb-2">
                No campaigns published yet
              </h3>
              <p className="text-sm text-gray-600 max-w-md mx-auto mb-6">
                Once creators launch campaigns, trending projects and funding
                progress will appear here.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/explore"
                  className="px-4 py-2 rounded-lg border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Explore Directory
                </Link>
                <Link
                  to={startCampaignPath}
                  className="px-4 py-2 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 transition-colors"
                >
                  Start a Campaign
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Why Choose Fundora */}
      <section className="py-12 sm:py-16 bg-gray-50 border-t border-gray-200/80">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10">
          <SectionHeading
            kicker="Built for Trust"
            title="Why Choose Fundora"
            description="Every workflow is engineered for clarity—from publishing a project to verifying contributions."
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 sm:p-7 rounded-2xl border border-gray-200 bg-white hover:border-green-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-gray-900/5 transition-all duration-300">
              <div className="flex items-center justify-between mb-5">
                <div className="w-11 h-11 rounded-xl bg-green-50 text-green-700 flex items-center justify-center">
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
                      d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                    />
                  </svg>
                </div>
                <span className="text-xs font-bold text-gray-300">01</span>
              </div>
              <h3 className="text-lg font-bold text-gray-950 mb-2">
                Straightforward Setup
              </h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Define your funding goal, deadline, category, and cover image
                from a single form with a live card preview.
              </p>
            </div>

            <div className="p-6 sm:p-7 rounded-2xl border border-gray-200 bg-white hover:border-green-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-gray-900/5 transition-all duration-300">
              <div className="flex items-center justify-between mb-5">
                <div className="w-11 h-11 rounded-xl bg-green-50 text-green-700 flex items-center justify-center">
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
                      d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                    />
                  </svg>
                </div>
                <span className="text-xs font-bold text-gray-300">02</span>
              </div>
              <h3 className="text-lg font-bold text-gray-950 mb-2">
                Verified INR Payments
              </h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Every contribution is processed via Razorpay, verified
                server-side, and paired with a downloadable PDF invoice.
              </p>
            </div>

            <div className="p-6 sm:p-7 rounded-2xl border border-gray-200 bg-white hover:border-green-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-gray-900/5 transition-all duration-300">
              <div className="flex items-center justify-between mb-5">
                <div className="w-11 h-11 rounded-xl bg-green-50 text-green-700 flex items-center justify-center">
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
                </div>
                <span className="text-xs font-bold text-gray-300">03</span>
              </div>
              <h3 className="text-lg font-bold text-gray-950 mb-2">
                Real-Time Updates
              </h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Campaign owners receive live backing notifications and can track
                funding milestones from their dashboard.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How Fundora Works */}
      <section
        id="how-it-works"
        className="py-12 sm:py-16 bg-white border-t border-gray-200/80 scroll-mt-20"
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10">
          <SectionHeading
            kicker="Process"
            title="How Fundora Works"
            description="A transparent workflow from project creation to verified support."
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 sm:p-7 rounded-2xl bg-gray-50/70 border border-gray-200 hover:bg-white hover:border-green-200 hover:-translate-y-1 transition-all duration-300">
              <span className="inline-block px-2.5 py-1 rounded-md bg-green-100/80 text-xs font-bold tracking-wider text-green-800 uppercase">
                Step 01
              </span>
              <h3 className="text-lg font-bold text-gray-950 mt-3 mb-2">
                Create or Request Access
              </h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Register as a campaign owner or request an account upgrade from
                your backer dashboard to publish your project.
              </p>
            </div>

            <div className="p-6 sm:p-7 rounded-2xl bg-gray-50/70 border border-gray-200 hover:bg-white hover:border-green-200 hover:-translate-y-1 transition-all duration-300">
              <span className="inline-block px-2.5 py-1 rounded-md bg-green-100/80 text-xs font-bold tracking-wider text-green-800 uppercase">
                Step 02
              </span>
              <h3 className="text-lg font-bold text-gray-950 mt-3 mb-2">
                Contribute Securely
              </h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Backers support active campaigns in INR through Razorpay with
                optional encouragement messages visible on the campaign page.
              </p>
            </div>

            <div className="p-6 sm:p-7 rounded-2xl bg-gray-50/70 border border-gray-200 hover:bg-white hover:border-green-200 hover:-translate-y-1 transition-all duration-300">
              <span className="inline-block px-2.5 py-1 rounded-md bg-green-100/80 text-xs font-bold tracking-wider text-green-800 uppercase">
                Step 03
              </span>
              <h3 className="text-lg font-bold text-gray-950 mt-3 mb-2">
                Track &amp; Download Invoices
              </h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Both creators and backers can review contribution history and
                download PDF invoices anytime from their dashboard.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Ripple of Impact */}
      <section className="py-14 sm:py-20 bg-gradient-to-br from-green-50/70 via-white to-emerald-50/50 border-t border-green-100 overflow-hidden">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-5">
            <div className="flex items-center gap-2.5 mb-2.5">
              <span className="h-0.5 w-6 bg-green-600 rounded-full" />
              <span className="text-xs font-bold uppercase tracking-widest text-green-700">
                Community Momentum
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-950 mb-4 leading-tight">
              Every single backing ripples forward.
            </h2>
            <p className="text-gray-600 leading-relaxed mb-6">
              Individual contributions compound into measurable progress. Every
              verified payment updates the campaign total immediately, alerts
              the creator in real time, and generates a permanent receipt.
            </p>
            {!loading && !error && (
              <p className="text-sm font-medium text-gray-700 mb-6 pb-5 border-b border-green-100">
                <span className="font-bold text-green-700 tabular-nums">
                  ₹{metrics.totalRaised.toLocaleString("en-IN")}
                </span>{" "}
                already mobilized across{" "}
                <span className="font-bold text-gray-900 tabular-nums">
                  {metrics.totalCampaigns}
                </span>{" "}
                listed campaigns.
              </p>
            )}
            <Link
              to="/explore"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-sm font-semibold active:scale-[0.98] transition-all duration-200 shadow-sm"
            >
              <span>Find a Cause to Support</span>
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.2"
                  d="M13 7l5 5m0 0l-5 5m5-5H6"
                />
              </svg>
            </Link>
          </div>

          <div className="lg:col-span-7">
            <div className="bg-white border border-gray-200/90 rounded-2xl p-6 sm:p-8 shadow-sm">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
                {/* Delicate Hairline Ripple Centerpiece */}
                <div className="sm:col-span-5 flex flex-col items-center justify-center py-4">
                  <div className="relative flex items-center justify-center w-36 h-36">
                    <div className="absolute inset-0 rounded-full border border-green-400/50 animate-ripple pointer-events-none" />
                    <div className="absolute inset-3 rounded-full border border-green-400/60 animate-ripple delay-300 pointer-events-none" />
                    <div className="w-20 h-20 rounded-full bg-green-50 border border-green-200 flex items-center justify-center relative z-10">
                      <div className="w-14 h-14 rounded-full bg-green-600 text-white flex items-center justify-center shadow-md shadow-green-600/25">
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
                            d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                          />
                        </svg>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs font-bold uppercase tracking-wider text-green-700 mt-1">
                    One Verified Backing
                  </p>
                </div>

                {/* Connected Outcome Flow */}
                <div className="sm:col-span-7 relative pl-7 space-y-5 before:content-[''] before:absolute before:left-[11px] before:top-3 before:bottom-3 before:w-px before:bg-green-200">
                  <div className="relative p-4 rounded-xl bg-gray-50 border border-gray-100 hover:border-green-200 transition-colors">
                    <span className="absolute -left-7 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-white border-2 border-green-600 text-[10px] font-bold text-green-700 flex items-center justify-center">
                      1
                    </span>
                    <h3 className="text-sm font-bold text-gray-950">
                      Instant Verification
                    </h3>
                    <p className="text-xs text-gray-600 mt-0.5 leading-relaxed">
                      Razorpay signature is verified server-side before recording
                      the pledge.
                    </p>
                  </div>

                  <div className="relative p-4 rounded-xl bg-gray-50 border border-gray-100 hover:border-green-200 transition-colors">
                    <span className="absolute -left-7 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-white border-2 border-green-600 text-[10px] font-bold text-green-700 flex items-center justify-center">
                      2
                    </span>
                    <h3 className="text-sm font-bold text-gray-950">
                      Real-Time Momentum
                    </h3>
                    <p className="text-xs text-gray-600 mt-0.5 leading-relaxed">
                      Campaign progress updates immediately and the creator gets
                      a live notification.
                    </p>
                  </div>

                  <div className="relative p-4 rounded-xl bg-gray-50 border border-gray-100 hover:border-green-200 transition-colors">
                    <span className="absolute -left-7 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-white border-2 border-green-600 text-[10px] font-bold text-green-700 flex items-center justify-center">
                      3
                    </span>
                    <h3 className="text-sm font-bold text-gray-950">
                      Transparent Record
                    </h3>
                    <p className="text-xs text-gray-600 mt-0.5 leading-relaxed">
                      A downloadable PDF invoice is issued and stored in the
                      backer&apos;s dashboard.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Fundora Galaxy */}
      <section className="relative px-4 sm:px-8 lg:px-10 py-16 sm:py-20 bg-[#0d1f16] text-white overflow-hidden">
        <div className="absolute inset-0 z-0 pointer-events-none" aria-hidden="true">
          {GALAXY_STARS.map((star, i) => (
            <div
              key={i}
              className={`absolute ${star.size} bg-green-200 rounded-full opacity-50 animate-float-star`}
              style={{
                top: star.top,
                left: star.left,
                animationDelay: star.delay,
              }}
            />
          ))}
        </div>

        <div className="relative z-10 max-w-2xl mx-auto text-center">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-4">
            Ready to bring your project to life?
          </h2>
          <p className="text-base sm:text-lg text-green-100/85 mb-8 leading-relaxed">
            Whether you are raising funds for a community initiative or backing
            someone else&apos;s idea, start directly on Fundora.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3.5">
            <Link
              to={startCampaignPath}
              className="px-6 py-3 rounded-xl bg-green-600 hover:bg-green-500 text-white text-sm sm:text-base font-semibold active:scale-[0.98] transition-all duration-200"
            >
              Launch Your Campaign
            </Link>
            <Link
              to="/explore"
              className="px-6 py-3 rounded-xl border border-green-300/30 bg-white/5 hover:bg-white/10 text-white text-sm sm:text-base font-semibold active:scale-[0.98] transition-all duration-200"
            >
              Explore Projects
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
