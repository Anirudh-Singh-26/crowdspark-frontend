import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import axios from "../utils/axiosInstance";
import PageHeader from "../components/PageHeader";
import PageSkeleton from "../components/PageSkeleton";

const PRINCIPLES = [
  {
    title: "Transparent Funding Goals",
    text: "Every campaign clearly displays its INR target, deadline, live funding progress, and contributor list so backers always know where things stand.",
  },
  {
    title: "Verified INR Payments",
    text: "Contributions run through Razorpay and are cryptographically verified server-side before updating any campaign total.",
  },
  {
    title: "Direct Milestone Updates",
    text: "Creators post progress updates straight to their campaign page and trigger real-time notifications for supporters following the project.",
  },
  {
    title: "Instant PDF Receipts",
    text: "Every completed contribution generates a downloadable PDF invoice tied strictly to your account inside the Dashboard.",
  },
];

export default function AboutPage() {
  const user = useSelector((state) => state.auth.user);
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const loadStats = async () => {
      try {
        const res = await axios.get("/campaigns");
        if (active) {
          setCampaigns(Array.isArray(res.data) ? res.data : []);
        }
      } catch {
        if (active) {
          setError("Live figures are temporarily unavailable.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadStats();
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const totalRaised = campaigns.reduce(
      (sum, c) => sum + (Number(c.raisedAmount) || 0),
      0
    );
    const uniqueBackers = new Set();
    let activeCount = 0;
    const now = Date.now();
    for (const c of campaigns) {
      if (
        c.status === "active" &&
        c.deadline &&
        new Date(c.deadline).getTime() > now
      ) {
        activeCount += 1;
      }
      if (Array.isArray(c.supporters)) {
        for (const s of c.supporters) {
          if (s) uniqueBackers.add(String(s._id || s));
        }
      }
    }
    return {
      totalRaised,
      campaignCount: campaigns.length,
      activeCount,
      uniqueBackers: uniqueBackers.size,
    };
  }, [campaigns]);

  if (loading) {
    return <PageSkeleton variant="dashboard" />;
  }

  const startPath =
    user?.role === "campaignOwner" || user?.role === "admin"
      ? "/create"
      : user
      ? "/dashboard"
      : "/register";

  return (
    <div className="bg-gray-50 min-h-screen">
      <PageHeader
        navProps={{
          backTo: "/",
          backLabel: "Home",
          items: [{ label: "Home", to: "/" }, { label: "About" }],
        }}
        kicker="About Fundora"
        title="Clear, accountable crowdfunding built for real communities."
        description="Fundora connects project creators with supporters through straightforward campaign pages, verified INR checkout, instant donation invoices, and live progress notifications—without clutter or hidden tracking."
      />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 py-8 sm:py-10 space-y-10 animate-fade-in-up">
        {/* Live Platform Snapshot */}
        {!error && (
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-gray-200 rounded-2xl p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Total Raised
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold text-gray-950 mt-1 tabular-nums">
                ₹{stats.totalRaised.toLocaleString("en-IN")}
              </p>
            </div>
            <div className="bg-white border border-gray-200 rounded-2xl p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Campaigns Listed
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold text-gray-950 mt-1 tabular-nums">
                {stats.campaignCount}
              </p>
            </div>
            <div className="bg-white border border-gray-200 rounded-2xl p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Active Right Now
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold text-green-700 mt-1 tabular-nums">
                {stats.activeCount}
              </p>
            </div>
            <div className="bg-white border border-gray-200 rounded-2xl p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Unique Backers
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold text-gray-950 mt-1 tabular-nums">
                {stats.uniqueBackers}
              </p>
            </div>
          </section>
        )}

        {/* Core Principles */}
        <section>
          <div className="mb-5">
            <h2 className="text-xl sm:text-2xl font-extrabold text-gray-950">
              How we build trust
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              Every feature in Fundora focuses on clarity between creators and
              backers.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {PRINCIPLES.map((item, idx) => (
              <div
                key={item.title}
                className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-7"
              >
                <p className="text-xs font-bold text-green-700 tabular-nums mb-2">
                  0{idx + 1}
                </p>
                <h3 className="text-lg font-bold text-gray-950 mb-2">
                  {item.title}
                </h3>
                <p className="text-sm text-gray-600 leading-relaxed">
                  {item.text}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Action Band */}
        <section className="bg-[#0d1f16] text-white rounded-2xl p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl font-extrabold">
              Ready to explore or launch a cause?
            </h2>
            <p className="text-sm text-green-100/80 mt-1.5 max-w-xl">
              Browse live community campaigns, meet creators, or start building
              your next fundraiser.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/explore"
              className="px-5 py-2.5 rounded-xl bg-green-600 hover:bg-green-500 text-white text-sm font-semibold transition-colors"
            >
              Explore Campaigns
            </Link>
            <Link
              to={startPath}
              className="px-5 py-2.5 rounded-xl border border-green-400/30 bg-white/10 hover:bg-white/15 text-white text-sm font-semibold transition-colors"
            >
              Start a Campaign
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

