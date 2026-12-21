import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ScrollReveal } from "./ScrollReveal";

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "F";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function CreatorTiltCard({ creator, rank }) {
  const cardRef = useRef(null);
  const [transform, setTransform] = useState("");
  const [glare, setGlare] = useState({ x: 50, y: 50, active: false });
  const [avatarErr, setAvatarErr] = useState(false);

  const canTilt = () => {
    if (typeof window === "undefined") return false;
    return (
      window.matchMedia?.("(pointer: fine)").matches &&
      !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    );
  };

  const onMouseMove = (e) => {
    if (!canTilt()) return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * 9;
    const ry = (px - 0.5) * 9;
    setTransform(
      `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-4px)`
    );
    setGlare({ x: px * 100, y: py * 100, active: true });
  };

  const onMouseLeave = () => {
    setTransform("");
    setGlare((g) => ({ ...g, active: false }));
  };

  const stats = creator.stats || {};
  const showAvatar = Boolean(creator.avatar) && !avatarErr;

  return (
    <Link
      ref={cardRef}
      to={`/creator/${creator._id}`}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      style={{
        transform: transform || undefined,
        transition: glare.active
          ? "transform 110ms ease-out, box-shadow 200ms ease"
          : "transform 420ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 300ms ease",
      }}
      className="group relative flex flex-col h-full rounded-2xl bg-white border border-gray-200 hover:border-green-300 p-6 shadow-sm hover:shadow-xl hover:shadow-emerald-950/[0.08] overflow-hidden will-change-transform"
    >
      {/* Subtle cursor glare reflection */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: glare.active ? 1 : 0,
          background: `radial-gradient(280px circle at ${glare.x}% ${glare.y}%, rgba(16, 185, 129, 0.12), transparent 65%)`,
        }}
      />

      <div className="relative z-10 flex items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="relative w-12 h-12 rounded-2xl overflow-hidden bg-gradient-to-br from-emerald-600 to-green-800 text-white flex items-center justify-center font-extrabold text-sm shadow-sm shrink-0 group-hover:scale-105 transition-transform duration-300">
            {showAvatar ? (
              <img
                src={creator.avatar}
                alt={creator.username}
                loading="lazy"
                onError={() => setAvatarErr(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              getInitials(creator.username)
            )}
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-bold text-gray-950 group-hover:text-green-700 truncate transition-colors">
              {creator.username}
            </h3>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
              {creator.role === "admin" ? "Platform Curator" : "Campaign Creator"}
            </p>
          </div>
        </div>

        <span className="px-2 py-0.5 rounded-md bg-gray-100 group-hover:bg-green-50 text-[11px] font-bold text-gray-500 group-hover:text-green-700 tabular-nums transition-colors shrink-0">
          #{rank}
        </span>
      </div>

      <p className="relative z-10 text-xs sm:text-sm text-gray-600 leading-relaxed line-clamp-2 mb-5 flex-1">
        {creator.bio || "Hosting verified community campaigns on Fundora."}
      </p>

      <div className="relative z-10 pt-4 border-t border-gray-100 grid grid-cols-3 gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
            Raised
          </p>
          <p className="text-xs sm:text-sm font-extrabold text-green-700 tabular-nums truncate mt-0.5">
            ₹{(Number(stats.totalRaised) || 0).toLocaleString("en-IN")}
          </p>
        </div>
        <div className="min-w-0 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
            Projects
          </p>
          <p className="text-xs sm:text-sm font-extrabold text-gray-950 tabular-nums mt-0.5">
            {stats.totalCampaigns || 0}
          </p>
        </div>
        <div className="min-w-0 text-right">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
            Backers
          </p>
          <p className="text-xs sm:text-sm font-extrabold text-gray-950 tabular-nums mt-0.5">
            {stats.uniqueSupporters || 0}
          </p>
        </div>
      </div>

      <div className="relative z-10 mt-4 flex items-center justify-between text-xs font-semibold text-green-700">
        <span>
          {stats.activeCampaigns > 0
            ? `${stats.activeCampaigns} active now`
            : "View creator profile"}
        </span>
        <span className="transition-transform duration-200 group-hover:translate-x-1">
          →
        </span>
      </div>
    </Link>
  );
}

export default function CreatorsSpotlight({ creators = [], loading = false }) {
  const [filter, setFilter] = useState("top");
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    const valid = creators.filter((c) => c && c._id && (c.stats?.totalCampaigns || 0) > 0);
    if (filter === "active") {
      return valid.filter((c) => (c.stats?.activeCampaigns || 0) > 0);
    }
    return valid;
  }, [creators, filter]);

  const pageSize = 4;
  const totalPages = Math.max(Math.ceil(filtered.length / pageSize), 1);
  const safePage = Math.min(page, totalPages - 1);
  const visible = filtered.slice(safePage * pageSize, safePage * pageSize + pageSize);

  if (!loading && creators.length === 0) return null;

  return (
    <section className="py-14 sm:py-20 bg-white border-t border-gray-200/80">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10">
        <ScrollReveal variant="up">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-9">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2.5 mb-2">
                <span className="h-0.5 w-6 bg-green-600 rounded-full" />
                <span className="text-xs font-bold uppercase tracking-widest text-green-700">
                  People Behind the Goals
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-950">
                Featured Creators
              </h2>
              <p className="text-sm sm:text-base text-gray-600 mt-1.5 leading-relaxed">
                Move across any card for interactive depth, or browse every organizer hosting campaigns.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {/* Segmented Filter */}
              <div className="inline-flex p-1 rounded-xl bg-gray-100 border border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    setFilter("top");
                    setPage(0);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    filter === "top"
                      ? "bg-white text-gray-950 shadow-sm"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  Top Raised
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFilter("active");
                    setPage(0);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    filter === "active"
                      ? "bg-white text-gray-950 shadow-sm"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  Active Now
                </button>
              </div>

              {totalPages > 1 && (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPage((p) => (p - 1 + totalPages) % totalPages)}
                    aria-label="Previous creators"
                    className="w-9 h-9 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 hover:border-green-300 text-gray-700 flex items-center justify-center transition-colors"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={() => setPage((p) => (p + 1) % totalPages)}
                    aria-label="Next creators"
                    className="w-9 h-9 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 hover:border-green-300 text-gray-700 flex items-center justify-center transition-colors"
                  >
                    ›
                  </button>
                </div>
              )}

              <Link
                to="/creators"
                className="inline-flex items-center px-3.5 py-2 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 text-xs sm:text-sm font-semibold text-green-700 whitespace-nowrap transition-colors"
              >
                All creators →
              </Link>
            </div>
          </div>
        </ScrollReveal>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 animate-pulse">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-56 rounded-2xl bg-gray-100 border border-gray-200" />
            ))}
          </div>
        ) : visible.length > 0 ? (
          <div
            key={`${filter}-${safePage}`}
            className="animate-stage-swap grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5"
          >
            {visible.map((creator, idx) => (
              <CreatorTiltCard
                key={creator._id}
                creator={creator}
                rank={safePage * pageSize + idx + 1}
              />
            ))}
          </div>
        ) : (
          <div className="p-8 rounded-2xl border border-dashed border-gray-300 bg-gray-50 text-center">
            <p className="text-sm font-medium text-gray-600 mb-3">
              No creators have active campaigns right now.
            </p>
            <button
              type="button"
              onClick={() => setFilter("top")}
              className="px-4 py-2 rounded-lg bg-white border border-gray-200 text-xs font-semibold text-green-700 hover:bg-green-50 transition-colors"
            >
              Show top creators instead
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

