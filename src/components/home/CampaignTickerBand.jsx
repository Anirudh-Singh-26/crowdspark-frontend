import { useMemo } from "react";
import { Link } from "react-router-dom";

function getPct(campaign) {
  const goal = Number(campaign?.goalAmount) || 0;
  const raised = Number(campaign?.raisedAmount) || 0;
  if (goal <= 0) return 0;
  return Math.min(Math.round((raised / goal) * 100), 100);
}

function TickerChip({ campaign }) {
  const pct = getPct(campaign);
  const raised = Number(campaign?.raisedAmount) || 0;
  const active =
    campaign?.status === "active" &&
    (!campaign?.deadline || new Date(campaign.deadline).getTime() > Date.now());

  return (
    <Link
      to={`/campaign/${campaign._id}`}
      className="group flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.10] hover:border-green-400/50 transition-all duration-300 shrink-0 w-[265px] sm:w-[295px]"
    >
      <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-white/10 shrink-0">
        {campaign.image ? (
          <img
            src={campaign.image}
            alt={campaign.title}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full bg-green-900/60" />
        )}
        <span
          className={`absolute bottom-1 right-1 w-2 h-2 rounded-full ring-2 ring-[#0d1f16] ${
            active ? "bg-emerald-400" : "bg-gray-400"
          }`}
        />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300/90 truncate">
            {campaign.category || "General"}
          </span>
          <span className="text-[11px] font-bold text-white tabular-nums shrink-0">
            {pct}%
          </span>
        </div>
        <p className="text-sm font-semibold text-white group-hover:text-emerald-200 truncate transition-colors mt-0.5">
          {campaign.title}
        </p>
        <div className="flex items-center gap-2 mt-1.5">
          <div className="flex-1 h-1 rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-green-300 transition-all duration-500"
              style={{ width: `${Math.max(pct, 4)}%` }}
            />
          </div>
          <span className="text-[11px] font-medium text-green-100/75 tabular-nums shrink-0">
            ₹{raised.toLocaleString("en-IN")}
          </span>
        </div>
      </div>
    </Link>
  );
}

export default function CampaignTickerBand({ campaigns = [] }) {
  const { rowA, rowB, durationA, durationB } = useMemo(() => {
    const valid = campaigns.filter((c) => c && c._id && c.title);
    if (valid.length === 0) {
      return { rowA: [], rowB: [], durationA: "90s", durationB: "105s" };
    }

    const isActive = (c) =>
      c.status === "active" &&
      (!c.deadline || new Date(c.deadline).getTime() > Date.now());

    // Curate top campaigns (active first, then highest raised) for calm readable velocity
    const sorted = [...valid].sort((a, b) => {
      const aAct = isActive(a) ? 1 : 0;
      const bAct = isActive(b) ? 1 : 0;
      if (aAct !== bAct) return bAct - aAct;
      return (Number(b.raisedAmount) || 0) - (Number(a.raisedAmount) || 0);
    });

    const curated = sorted.slice(0, 16);
    const padded = [...curated];
    while (padded.length < 8) {
      padded.push(...curated);
    }

    const firstHalf = padded.filter((_, i) => i % 2 === 0);
    const secondHalf = padded.filter((_, i) => i % 2 === 1);

    const buildBase = (arr) => (arr.length >= 6 ? arr.slice(0, 8) : padded.slice(0, 8));
    const baseA = buildBase(firstHalf);
    const baseB = buildBase(secondHalf);

    // ~11s per card keeps pixel speed steady & effortless (~27-29 px/sec)
    const secA = Math.max(baseA.length * 11, 88);
    const secB = Math.max(baseB.length * 13, 104);

    return {
      rowA: [...baseA, ...baseA],
      rowB: [...baseB, ...baseB],
      durationA: `${secA}s`,
      durationB: `${secB}s`,
    };
  }, [campaigns]);

  if (rowA.length === 0) return null;

  return (
    <section
      aria-label="Live campaign momentum ticker"
      className="relative py-8 sm:py-10 bg-[#0d1f16] border-y border-emerald-900/60 overflow-hidden"
    >
      {/* Subtle radial depth */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(16,185,129,0.12),_transparent_68%)] pointer-events-none"
      />

      <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400" />
          </span>
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-300">
            Live Directory Stream
          </span>
          <span className="hidden sm:inline text-xs text-green-100/60">
            · Hover any card to pause &amp; explore
          </span>
        </div>

        <Link
          to="/explore"
          className="text-xs font-semibold text-emerald-300 hover:text-white transition-colors"
        >
          Browse all {campaigns.length} campaigns →
        </Link>
      </div>

      {/* Edge gradient fade masks */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-24 bg-gradient-to-r from-[#0d1f16] to-transparent z-20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-24 bg-gradient-to-l from-[#0d1f16] to-transparent z-20"
      />

      <div className="marquee-track relative z-10 space-y-3.5">
        {/* Row 1 */}
        <div className="flex overflow-hidden">
          <div
            className="flex gap-3.5 pr-3.5 w-max animate-marquee-left"
            style={{ animationDuration: durationA }}
          >
            {rowA.map((camp, idx) => (
              <TickerChip key={`a-${camp._id}-${idx}`} campaign={camp} />
            ))}
          </div>
        </div>

        {/* Row 2 (hidden on extra-narrow phones to keep vertical flow compact) */}
        <div className="hidden sm:flex overflow-hidden">
          <div
            className="flex gap-3.5 pr-3.5 w-max animate-marquee-right"
            style={{ animationDuration: durationB }}
          >
            {rowB.map((camp, idx) => (
              <TickerChip key={`b-${camp._id}-${idx}`} campaign={camp} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

