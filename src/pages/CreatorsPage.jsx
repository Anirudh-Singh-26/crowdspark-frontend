import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import axios from "../utils/axiosInstance";
import PageNav from "../components/PageNav";
import PageSkeleton from "../components/PageSkeleton";

const ROLE_LABELS = {
  admin: "Administrator",
  campaignOwner: "Creator",
  backer: "Member",
};

export default function CreatorsPage() {
  const [creators, setCreators] = useState([]);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("mostRaised");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchCreators = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await axios.get("/creators");
      setCreators(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load creators.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCreators();
  }, [fetchCreators]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = creators.filter((c) => {
      if (!q) return true;
      return (
        (c.username || "").toLowerCase().includes(q) ||
        (c.bio || "").toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "mostCampaigns") {
        return (b.stats?.totalCampaigns || 0) - (a.stats?.totalCampaigns || 0);
      }
      if (sortBy === "newest") {
        return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      }
      return (b.stats?.totalRaised || 0) - (a.stats?.totalRaised || 0);
    });
  }, [creators, search, sortBy]);

  if (loading) {
    return <PageSkeleton variant="directory" />;
  }

  return (
    <div className="bg-gray-50 min-h-screen">
      {/* Header Band */}
      <section className="bg-gradient-to-br from-emerald-50/80 via-white to-green-50/40 border-b border-gray-200/80">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 pt-4 sm:pt-5 pb-8 sm:pb-10">
          <PageNav
            items={[
              { label: "Home", to: "/" },
              { label: "Creators" },
            ]}
            className="mb-5"
          />
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 animate-fade-in-up">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2.5 mb-2.5">
                <span className="h-0.5 w-6 bg-green-600 rounded-full" />
                <span className="text-xs font-bold uppercase tracking-widest text-green-700">
                  Community Directory
                </span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-950 leading-tight mb-2">
                Meet Fundora <span className="text-green-600">creators</span>
              </h1>
              <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
                Explore people launching and managing campaigns on Fundora and
                follow their funding track record.
              </p>
            </div>

            {!loading && !error && (
              <div className="inline-flex items-stretch divide-x divide-gray-200 bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm self-start lg:self-auto">
                <div className="px-5 py-2.5 min-w-[84px] text-center">
                  <p className="text-lg font-extrabold text-gray-950 tabular-nums leading-none">
                    {creators.length}
                  </p>
                  <p className="text-[11px] font-medium text-gray-500 mt-1 leading-none">
                    Creators
                  </p>
                </div>
                <div className="px-5 py-2.5 min-w-[84px] text-center">
                  <p className="text-lg font-extrabold text-green-700 tabular-nums leading-none">
                    {
                      creators.filter((c) => (c.stats?.totalCampaigns || 0) > 0)
                        .length
                    }
                  </p>
                  <p className="text-[11px] font-medium text-gray-500 mt-1 leading-none">
                    Published
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 bg-white border border-gray-200/90 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <label htmlFor="creator-search" className="sr-only">
                Search creators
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
                id="creator-search"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search creators by name or bio..."
                className="w-full h-[42px] pl-10 pr-4 rounded-xl border border-gray-300 bg-gray-50/50 text-sm text-gray-900 placeholder-gray-400 focus:bg-white focus:border-green-600 focus:ring-1 focus:ring-green-600"
              />
            </div>

            <select
              aria-label="Sort creators"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="sm:w-52 h-[42px] px-3.5 rounded-xl border border-gray-300 bg-white text-sm font-medium text-gray-800 focus:border-green-600 focus:ring-1 focus:ring-green-600"
            >
              <option value="mostRaised">Most Raised</option>
              <option value="mostCampaigns">Most Campaigns</option>
              <option value="newest">Newest Members</option>
            </select>
          </div>
        </div>
      </section>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 py-10">
        {error ? (
          <div className="p-8 rounded-2xl border border-red-200 bg-red-50 text-center">
            <p className="text-sm font-medium text-red-800 mb-4">{error}</p>
            <button
              type="button"
              onClick={fetchCreators}
              className="px-4 py-2 rounded-lg bg-white border border-red-200 text-sm font-medium text-red-700"
            >
              Retry
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 rounded-2xl border border-dashed border-gray-300 bg-white text-center">
            <h2 className="text-lg font-bold text-gray-900 mb-1">
              No matching creators
            </h2>
            <p className="text-sm text-gray-600">
              Try a different search keyword.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 animate-fade-in-up">
            {filtered.map((creator) => (
              <Link
                key={creator._id}
                to={`/creator/${creator._id}`}
                className="group bg-white border border-gray-200/90 rounded-2xl p-6 shadow-sm hover:shadow-lg hover:border-green-200 hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-4 mb-4">
                    {creator.avatar ? (
                      <img
                        src={creator.avatar}
                        alt={creator.username}
                        className="w-14 h-14 rounded-xl object-cover border border-gray-200 shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-[#0d1f16] text-green-300 text-xl font-extrabold flex items-center justify-center uppercase shrink-0">
                        {creator.username?.charAt(0) || "C"}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h2 className="text-lg font-bold text-gray-950 group-hover:text-green-700 transition-colors truncate">
                        {creator.username}
                      </h2>
                      <span className="inline-block mt-0.5 px-2 py-0.5 rounded bg-green-50 border border-green-100 text-[11px] font-semibold text-green-700">
                        {ROLE_LABELS[creator.role] || "Creator"}
                      </span>
                    </div>
                  </div>

                  <p className="text-sm text-gray-600 line-clamp-2 min-h-[2.5rem] leading-relaxed mb-5">
                    {creator.bio || "Fundora campaign creator."}
                  </p>
                </div>

                <div>
                  <div className="grid grid-cols-3 gap-2 py-3.5 border-y border-gray-100 text-center">
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-extrabold text-gray-950 tabular-nums truncate">
                        ₹
                        {Number(
                          creator.stats?.totalRaised || 0
                        ).toLocaleString("en-IN")}
                      </p>
                      <p className="text-[11px] text-gray-500">Raised</p>
                    </div>
                    <div>
                      <p className="text-sm font-extrabold text-gray-950 tabular-nums">
                        {creator.stats?.totalCampaigns || 0}
                      </p>
                      <p className="text-[11px] text-gray-500">Campaigns</p>
                    </div>
                    <div>
                      <p className="text-sm font-extrabold text-gray-950 tabular-nums">
                        {creator.stats?.uniqueSupporters || 0}
                      </p>
                      <p className="text-[11px] text-gray-500">Backers</p>
                    </div>
                  </div>

                  <div className="pt-3.5 flex items-center justify-between text-xs font-semibold text-green-700">
                    <span>View profile &amp; campaigns</span>
                    <span className="group-hover:translate-x-1 transition-transform">
                      →
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

