import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ScrollReveal } from "./ScrollReveal";

const PILLARS = [
  {
    id: "setup",
    index: "01",
    title: "Straightforward Setup",
    short: "Goal, deadline, tiers & live card preview",
    description:
      "Define your funding target, deadline, category, reward tiers, and milestones in one guided workspace—with a real-time card preview before publishing.",
    ctaLabel: "Try the builder",
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.9" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
      </svg>
    ),
  },
  {
    id: "payments",
    index: "02",
    title: "Verified INR Payments",
    short: "Protected Razorpay checkout & official PDF receipt",
    description:
      "Every contribution is authenticated through Razorpay before campaign balances update, and paired with an official downloadable PDF receipt.",
    ctaLabel: "Explore Trust & Safety",
    ctaTo: "/trust-safety",
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.9" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
      </svg>
    ),
  },
  {
    id: "updates",
    index: "03",
    title: "Real-Time Updates",
    short: "Instant notifications & milestone tracking",
    description:
      "Campaign organizers receive immediate pledge alerts, backers follow milestones seamlessly, and every update stays saved in your inbox.",
    ctaLabel: "View Analytics",
    ctaTo: "/analytics",
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.9" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
      </svg>
    ),
  },
];

const CYCLE_MS = 6000;

function SetupPreview({ campaign }) {
  const [preset, setPreset] = useState(1);
  const options = [
    {
      label: "Tiered",
      pct: 42,
      target: 50000,
      badge: "3 Reward Tiers",
      checks: [
        { name: "Cover & story ready", done: true },
        { name: "Supporter perks configured", done: true },
        { name: "Funding goal set", done: true },
      ],
    },
    {
      label: "Milestone",
      pct: 68,
      target: 120000,
      badge: "Milestone Roadmap",
      checks: [
        { name: "Goal & target date verified", done: true },
        { name: "3 delivery milestones added", done: true },
        { name: "Live preview synced", done: true },
      ],
    },
    {
      label: "Closing Soon",
      pct: 91,
      target: 80000,
      badge: "Final Days",
      checks: [
        { name: "Auto-close at deadline", done: true },
        { name: "Receipts enabled", done: true },
        { name: "Creator CSV export ready", done: true },
      ],
    },
  ];
  const current = options[preset];
  const raised = Math.round((current.target * current.pct) / 100);
  const realCategory = campaign?.category || "Community";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-300">
          Campaign Builder Preview
        </span>
        <div className="inline-flex rounded-lg bg-white/10 p-1 gap-1">
          {options.map((opt, idx) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => setPreset(idx)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                preset === idx
                  ? "bg-emerald-500 text-white shadow-sm"
                  : "text-green-100/75 hover:text-white"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Horizontal compact preview card — guaranteed zero clipping inside stage */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 text-gray-900 shadow-2xl grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
        <div className="sm:col-span-5">
          <div className="relative h-32 sm:h-36 rounded-xl overflow-hidden bg-gray-100">
            {campaign?.image ? (
              <img
                src={campaign.image}
                alt={campaign.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-emerald-100 to-green-200" />
            )}
            <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-white/95 text-[10px] font-bold uppercase tracking-wider text-green-700 shadow-sm">
              {realCategory}
            </span>
          </div>
        </div>

        <div className="sm:col-span-7 min-w-0 space-y-2.5">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-700">
              {current.badge}
            </span>
            <span className="text-[10px] font-semibold text-gray-400">
              Live Preview
            </span>
          </div>

          <p className="font-bold text-sm sm:text-base text-gray-950 line-clamp-2 leading-snug">
            {campaign?.title || "Community Clean Energy Initiative"}
          </p>

          <div>
            <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-green-500 to-emerald-500 transition-all duration-700 ease-out"
                style={{ width: `${current.pct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs mt-1.5 gap-2">
              <span className="font-bold text-gray-900 tabular-nums truncate">
                ₹{raised.toLocaleString("en-IN")}{" "}
                <span className="font-normal text-gray-500">
                  of ₹{current.target.toLocaleString("en-IN")}
                </span>
              </span>
              <span className="font-extrabold text-green-700 tabular-nums shrink-0">
                {current.pct}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Compact readiness strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {current.checks.map((item) => (
          <div
            key={item.name}
            className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/[0.06] border border-white/10"
          >
            <span className="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
              <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
              </svg>
            </span>
            <span className="text-[11px] font-medium text-green-50/90 truncate">
              {item.name}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function PaymentsPreview() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setStep((s) => (s + 1) % 4);
    }, 1350);
    return () => clearInterval(timer);
  }, []);

  const stages = [
    { label: "Checkout Initialized", detail: "INR contribution order locked via Razorpay", badge: "1" },
    { label: "Payment Authenticated", detail: "Payment gateway signature verified automatically", badge: "2" },
    { label: "Balance Updated", detail: "Campaign total and perk limits updated instantly", badge: "3" },
    { label: "Official Receipt Ready", detail: "Downloadable PDF receipt saved to your account", badge: "✓" },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-300">
          Verification Pipeline
        </span>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-[10px] font-bold text-emerald-200">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          Protected
        </span>
      </div>

      <div className="space-y-2.5">
        {stages.map((st, idx) => {
          const active = idx === step;
          const done = idx < step;
          return (
            <button
              key={st.label}
              type="button"
              onClick={() => setStep(idx)}
              className={`w-full text-left flex items-center gap-3.5 p-3.5 rounded-xl border transition-all duration-300 ${
                active
                  ? "bg-white text-gray-950 border-white shadow-lg translate-x-1"
                  : done
                  ? "bg-emerald-500/15 text-white border-emerald-400/40"
                  : "bg-white/[0.04] text-green-100/75 border-white/10 hover:bg-white/[0.08]"
              }`}
            >
              <span
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 transition-colors ${
                  active
                    ? "bg-green-600 text-white"
                    : done
                    ? "bg-emerald-400 text-[#0d1f16]"
                    : "bg-white/10 text-green-100/80"
                }`}
              >
                {done ? "✓" : st.badge}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold truncate">{st.label}</p>
                <p
                  className={`text-xs truncate ${
                    active ? "text-gray-600" : "text-green-100/65"
                  }`}
                >
                  {st.detail}
                </p>
              </div>
              {active && (
                <span className="text-[10px] font-bold uppercase tracking-wider text-green-700 shrink-0">
                  Active
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function UpdatesPreview({ campaigns = [] }) {
  const sampleItems = useMemo(() => {
    const picked = campaigns.slice(0, 3);
    if (picked.length === 0) {
      return [
        { id: "f1", tag: "Live Backing", title: "New contribution verified", meta: "Delivered instantly" },
        { id: "f2", tag: "Milestone", title: "Halfway funding threshold reached", meta: "Saved to inbox" },
        { id: "f3", tag: "Update", title: "Creator posted progress note", meta: "Backers notified" },
      ];
    }
    const labels = ["Campaign Live", "Milestone Watch", "Inbox Synced"];
    return picked.map((c, idx) => {
      const pct =
        c.goalAmount > 0
          ? Math.min(Math.round(((Number(c.raisedAmount) || 0) / c.goalAmount) * 100), 100)
          : 0;
      return {
        id: c._id,
        tag: labels[idx % labels.length],
        title: c.title,
        meta: `${pct}% funded · ₹${(Number(c.raisedAmount) || 0).toLocaleString("en-IN")}`,
        to: `/campaign/${c._id}`,
      };
    });
  }, [campaigns]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-300">
          Live Activity
        </span>
        <span className="text-[11px] text-green-100/70">Instant delivery</span>
      </div>

      <div className="space-y-3">
        {sampleItems.map((item, idx) => {
          const content = (
            <div
              className="animate-slide-in-feed flex items-start gap-3 p-3.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/10 hover:border-emerald-400/40 transition-colors"
              style={{ animationDelay: `${idx * 110}ms` }}
            >
              <span className="mt-1 w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.75)] shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    {item.tag}
                  </span>
                  <span className="text-[10px] text-green-100/60 tabular-nums shrink-0">
                    real-time
                  </span>
                </div>
                <p className="text-sm font-semibold text-white truncate mt-0.5">
                  {item.title}
                </p>
                <p className="text-xs text-green-100/70 mt-0.5 tabular-nums">
                  {item.meta}
                </p>
              </div>
            </div>
          );

          return item.to ? (
            <Link key={item.id} to={item.to} className="block">
              {content}
            </Link>
          ) : (
            <div key={item.id}>{content}</div>
          );
        })}
      </div>

      <p className="text-xs text-green-100/70">
        Every backing alert is safely stored in your inbox so you never miss a milestone.
      </p>
    </div>
  );
}

export default function TrustSpotlightShowcase({
  campaigns = [],
  startCampaignPath = "/register",
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [cycleKey, setCycleKey] = useState(0);
  const stageRef = useRef(null);
  const [spot, setSpot] = useState({ x: 50, y: 30, active: false });

  useEffect(() => {
    if (paused) return undefined;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return undefined;

    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % PILLARS.length);
      setCycleKey((k) => k + 1);
    }, CYCLE_MS);

    return () => clearInterval(timer);
  }, [paused]);

  const handleSelect = (idx) => {
    setActiveIndex(idx);
    setCycleKey((k) => k + 1);
  };

  const handlePointerMove = (e) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setSpot({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
      active: true,
    });
  };

  const active = PILLARS[activeIndex];
  const primaryCampaign = campaigns[0] || null;

  return (
    <section
      className="py-14 sm:py-20 bg-gray-50 border-t border-gray-200/80"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10">
        <ScrollReveal variant="up">
          <div className="max-w-2xl mb-9">
            <div className="flex items-center gap-2.5 mb-2">
              <span className="h-0.5 w-6 bg-green-600 rounded-full" />
              <span className="text-xs font-bold uppercase tracking-widest text-green-700">
                Built for Trust
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-950">
              Why Choose Fundora
            </h2>
            <p className="text-sm sm:text-base text-gray-600 mt-1.5 leading-relaxed">
              Select any pillar to inspect how Fundora handles launches, payments, and live alerts.
            </p>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Left Selectable Pillars */}
          <ScrollReveal variant="right" delay={60} className="lg:col-span-5 flex flex-col justify-between gap-3">
            {PILLARS.map((pillar, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={pillar.id}
                  type="button"
                  onClick={() => handleSelect(idx)}
                  onFocus={() => setPaused(true)}
                  onBlur={() => setPaused(false)}
                  aria-pressed={isSelected}
                  className={`relative overflow-hidden text-left p-5 rounded-2xl border transition-all duration-300 ${
                    isSelected
                      ? "bg-white border-green-300 shadow-lg shadow-green-900/[0.06] translate-x-0 lg:translate-x-1"
                      : "bg-white/70 border-gray-200 hover:bg-white hover:border-gray-300"
                  }`}
                >
                  {/* Active side rail */}
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 top-3 bottom-3 w-1 rounded-r-full bg-green-600 transition-transform duration-300 origin-center ${
                      isSelected ? "scale-y-100" : "scale-y-0"
                    }`}
                  />

                  <div className="flex items-start gap-4 pl-1.5">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors duration-300 ${
                        isSelected
                          ? "bg-green-600 text-white shadow-sm"
                          : "bg-green-50 text-green-700"
                      }`}
                    >
                      {pillar.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-bold text-gray-950">
                          {pillar.title}
                        </h3>
                        <span
                          className={`text-xs font-extrabold tabular-nums ${
                            isSelected ? "text-green-600" : "text-gray-300"
                          }`}
                        >
                          {pillar.index}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-gray-600 mt-1 leading-relaxed">
                        {isSelected ? pillar.description : pillar.short}
                      </p>
                      {isSelected && (
                        <div className="mt-3 flex items-center gap-4">
                          <Link
                            to={pillar.ctaTo || startCampaignPath}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-green-700 hover:text-green-800"
                          >
                            {pillar.ctaLabel} →
                          </Link>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Auto-advance hairline progress bar */}
                  {isSelected && !paused && (
                    <div
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-[2px] bg-green-100"
                    >
                      <div
                        key={cycleKey}
                        className="h-full bg-green-600 animate-progress-fill-x"
                        style={{ animationDuration: `${CYCLE_MS}ms` }}
                      />
                    </div>
                  )}
                </button>
              );
            })}
          </ScrollReveal>

          {/* Right Live Interactive Preview Stage */}
          <ScrollReveal variant="left" delay={120} className="lg:col-span-7 flex">
            <div
              ref={stageRef}
              onMouseMove={handlePointerMove}
              onMouseLeave={() => setSpot((s) => ({ ...s, active: false }))}
              className="relative w-full min-h-[430px] sm:min-h-[440px] lg:h-[450px] overflow-hidden rounded-3xl bg-[#0d1f16] border border-emerald-900/60 p-5 sm:p-7 flex flex-col justify-between shadow-xl shadow-gray-900/10"
            >
              {/* Cursor-tracked radial spotlight glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                style={{
                  opacity: spot.active ? 1 : 0.45,
                  background: `radial-gradient(460px circle at ${spot.x}% ${spot.y}%, rgba(16, 185, 129, 0.22), transparent 65%)`,
                }}
              />

              {/* Subtle grid texture */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-[0.06] bg-[linear-gradient(to_right,#a7f3d0_1px,transparent_1px),linear-gradient(to_bottom,#a7f3d0_1px,transparent_1px)] [background-size:32px_32px]"
              />

              <div key={active.id} className="relative z-10 animate-stage-swap flex-1 flex flex-col justify-center">
                {active.id === "setup" && <SetupPreview campaign={primaryCampaign} />}
                {active.id === "payments" && <PaymentsPreview />}
                {active.id === "updates" && <UpdatesPreview campaigns={campaigns} />}
              </div>

              {/* Bottom Stage Step Indicator */}
              <div className="relative z-10 mt-6 pt-4 border-t border-white/10 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  {PILLARS.map((p, idx) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelect(idx)}
                      aria-label={`View ${p.title}`}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        idx === activeIndex
                          ? "w-8 bg-emerald-400"
                          : "w-2 bg-white/25 hover:bg-white/45"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[11px] font-semibold text-green-100/70 tabular-nums">
                  {active.index} / 0{PILLARS.length}
                </span>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}

