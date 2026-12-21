import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ScrollReveal } from "./ScrollReveal";

const STEPS = [
  {
    num: "01",
    short: "Launch",
    title: "Create or Request Access",
    description:
      "Register as a campaign owner or submit a quick role upgrade request from your backer dashboard. Once approved, publish your project with goal, deadline, tiers, and milestones.",
    bullets: [
      "Guided campaign builder with live preview",
      "Optional reward tiers & structured milestones",
      "Role requests reviewed directly in Admin Panel",
    ],
  },
  {
    num: "02",
    short: "Back",
    title: "Contribute Securely",
    description:
      "Supporters pledge in INR through Razorpay with optional reward tier selection and messages of encouragement displayed right on the campaign page.",
    bullets: [
      "Protected payment verification on every pledge",
      "Instant balance & progress bar updates",
      "Optional perk tiers with automatic claim limits",
    ],
  },
  {
    num: "03",
    short: "Track",
    title: "Track & Download Invoices",
    description:
      "Creators follow momentum through visual analytics and CSV exports, while backers revisit every pledge and download clean PDF receipts anytime.",
    bullets: [
      "One-click PDF receipt generation",
      "Creator CSV export & funding trend charts",
      "Automated deadline expiry & status sync",
    ],
  },
];

const PLEDGE_PRESETS = [500, 1000, 2500, 5000, 10000];

export default function FundingJourneyRail({
  campaigns = [],
  startCampaignPath = "/register",
}) {
  const sectionRef = useRef(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeStep, setActiveStep] = useState(0);
  const [previewAmount, setPreviewAmount] = useState(2500);

  const sampleCampaign = useMemo(() => {
    const active = campaigns.filter(
      (c) =>
        c &&
        c.status === "active" &&
        (!c.deadline || new Date(c.deadline).getTime() > Date.now()) &&
        Number(c.goalAmount) > 0
    );
    return active[0] || campaigns.find((c) => c && Number(c.goalAmount) > 0) || null;
  }, [campaigns]);

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const start = vh * 0.85;
      const end = vh * 0.25;
      const raw = (start - rect.top) / (start - end + rect.height * 0.35);
      setScrollProgress(Math.min(Math.max(raw, 0), 1));
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const current = STEPS[activeStep];
  const baseRaised = Number(sampleCampaign?.raisedAmount) || 0;
  const baseGoal = Number(sampleCampaign?.goalAmount) || 25000;
  const currentPct = Math.min(Math.round((baseRaised / baseGoal) * 100), 100);
  const projectedRaised = baseRaised + previewAmount;
  const projectedPct = Math.min(Math.round((projectedRaised / baseGoal) * 100), 100);
  const canBack =
    sampleCampaign &&
    sampleCampaign.status === "active" &&
    (!sampleCampaign.deadline || new Date(sampleCampaign.deadline).getTime() > Date.now());

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      className="py-14 sm:py-20 bg-white border-t border-gray-200/80 scroll-mt-20 overflow-hidden"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10">
        <ScrollReveal variant="up">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2.5 mb-2">
                <span className="h-0.5 w-6 bg-green-600 rounded-full" />
                <span className="text-xs font-bold uppercase tracking-widest text-green-700">
                  Process
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-950">
                How Fundora Works
              </h2>
              <p className="text-sm sm:text-base text-gray-600 mt-1.5 leading-relaxed">
                Follow the funding rail from launch to downloadable receipt—scroll or select any step.
              </p>
            </div>
            <Link
              to="/how-it-works"
              className="inline-flex items-center px-4 py-2 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 text-sm font-semibold text-green-700 whitespace-nowrap transition-colors shrink-0"
            >
              Full guide →
            </Link>
          </div>
        </ScrollReveal>

        {/* Scroll-Drawn Horizontal Step Rail */}
        <div className="relative mb-8">
          <div className="hidden sm:block absolute top-6 left-10 right-10 h-0.5 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full w-full bg-gradient-to-r from-green-500 to-emerald-600 origin-left transition-transform duration-150"
              style={{
                transform: `scaleX(${Math.max(scrollProgress, (activeStep + 0.15) / STEPS.length)})`,
              }}
            />
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-6 relative z-10">
            {STEPS.map((step, idx) => {
              const isSelected = idx === activeStep;
              const reached = idx <= activeStep || scrollProgress >= (idx + 0.25) / STEPS.length;
              return (
                <button
                  key={step.num}
                  type="button"
                  onClick={() => setActiveStep(idx)}
                  className="group flex flex-col items-center text-center focus:outline-none"
                >
                  <span
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center text-sm font-extrabold tabular-nums border-2 transition-all duration-300 ${
                      isSelected
                        ? "bg-green-600 border-green-600 text-white shadow-lg shadow-green-600/25 scale-105"
                        : reached
                        ? "bg-green-50 border-green-500 text-green-700"
                        : "bg-white border-gray-200 text-gray-400 group-hover:border-green-300 group-hover:text-green-700"
                    }`}
                  >
                    {step.num}
                  </span>
                  <span
                    className={`mt-2.5 text-xs sm:text-sm font-bold transition-colors ${
                      isSelected ? "text-gray-950" : "text-gray-500 group-hover:text-gray-800"
                    }`}
                  >
                    {step.short}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Detail Inspector Panel */}
        <div className="rounded-3xl bg-gray-50/90 border border-gray-200 p-6 sm:p-8 lg:p-10 shadow-sm">
          <div
            key={current.num}
            className="animate-stage-swap grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
          >
            <div className="lg:col-span-6 space-y-4">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-green-100/80 text-xs font-bold uppercase tracking-wider text-green-800">
                Step {current.num}
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-gray-950 leading-tight">
                {current.title}
              </h3>
              <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
                {current.description}
              </p>

              <ul className="space-y-2 pt-2">
                {current.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-2.5 text-sm text-gray-700">
                    <span className="mt-1 w-4 h-4 rounded-full bg-green-600 text-white flex items-center justify-center shrink-0">
                      <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                      </svg>
                    </span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-3 flex flex-wrap items-center gap-3">
                {activeStep === 0 && (
                  <Link
                    to={startCampaignPath}
                    className="px-5 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-sm font-semibold transition-colors shadow-sm"
                  >
                    Start a Campaign →
                  </Link>
                )}
                {activeStep === 1 && (
                  <Link
                    to={canBack ? `/support/${sampleCampaign._id}` : "/explore"}
                    className="px-5 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-sm font-semibold transition-colors shadow-sm"
                  >
                    {canBack ? "Back this campaign →" : "Browse Active Campaigns →"}
                  </Link>
                )}
                {activeStep === 2 && (
                  <Link
                    to="/analytics"
                    className="px-5 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-sm font-semibold transition-colors shadow-sm"
                  >
                    Explore Analytics →
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => setActiveStep((s) => (s + 1) % STEPS.length)}
                  className="px-4 py-2.5 rounded-xl bg-white hover:bg-gray-100 border border-gray-200 text-sm font-semibold text-gray-800 transition-colors"
                >
                  Next Step →
                </button>
              </div>
            </div>

            {/* Right Interactive Visual Panel */}
            <div className="lg:col-span-6">
              {activeStep === 0 && (
                <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
                      Creator Checklist
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-green-50 text-green-700 text-[11px] font-bold">
                      Ready in minutes
                    </span>
                  </div>
                  <div className="space-y-3">
                    {[
                      { label: "Campaign title, story & cover image", pct: "100%" },
                      { label: "INR goal & target deadline", pct: "100%" },
                      { label: "Reward tiers & milestone roadmap", pct: "Optional" },
                    ].map((row, idx) => (
                      <div
                        key={row.label}
                        className="animate-slide-in-feed flex items-center justify-between gap-3 p-3.5 rounded-xl bg-gray-50 border border-gray-100"
                        style={{ animationDelay: `${idx * 90}ms` }}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-6 h-6 rounded-full bg-green-100 text-green-700 text-xs font-bold flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <span className="text-sm font-medium text-gray-800 truncate">
                            {row.label}
                          </span>
                        </div>
                        <span className="text-[11px] font-bold text-green-700 shrink-0">
                          {row.pct}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeStep === 1 && (
                <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
                      Impact Preview Calculator
                    </span>
                    <span className="text-[11px] font-semibold text-green-700">
                      Simulation only
                    </span>
                  </div>

                  <div>
                    <p className="font-bold text-gray-950 text-base truncate">
                      {sampleCampaign?.title || "Active Community Campaign"}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5 tabular-nums">
                      Currently ₹{baseRaised.toLocaleString("en-IN")} of ₹
                      {baseGoal.toLocaleString("en-IN")} ({currentPct}%)
                    </p>
                  </div>

                  {/* Dual-layer animated progress bar */}
                  <div>
                    <div className="relative h-3.5 w-full bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="absolute inset-y-0 left-0 bg-emerald-200 rounded-full transition-all duration-500 ease-out"
                        style={{ width: `${projectedPct}%` }}
                      />
                      <div
                        className="absolute inset-y-0 left-0 bg-green-600 rounded-full transition-all duration-500"
                        style={{ width: `${currentPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs mt-2">
                      <span className="text-gray-600">
                        With <strong className="text-gray-950">+₹{previewAmount.toLocaleString("en-IN")}</strong>
                      </span>
                      <span className="font-extrabold text-green-700 tabular-nums">
                        {projectedPct}% funded (+{Math.max(projectedPct - currentPct, 0)}%)
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {PLEDGE_PRESETS.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setPreviewAmount(amt)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold tabular-nums border transition-all ${
                          previewAmount === amt
                            ? "bg-green-600 border-green-600 text-white shadow-sm"
                            : "bg-gray-50 border-gray-200 text-gray-700 hover:border-green-300"
                        }`}
                      >
                        ₹{amt.toLocaleString("en-IN")}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeStep === 2 && (
                <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                        Receipt Snapshot
                      </p>
                      <p className="text-sm font-bold text-gray-950 mt-0.5">
                        Fundora PDF Donation Invoice
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                      Verified
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-gray-50">
                      <p className="text-gray-500">Format</p>
                      <p className="font-bold text-gray-900 mt-0.5">PDF &amp; CSV Export</p>
                    </div>
                    <div className="p-3 rounded-xl bg-gray-50">
                      <p className="text-gray-500">Currency</p>
                      <p className="font-bold text-gray-900 mt-0.5">INR (₹)</p>
                    </div>
                    <div className="p-3 rounded-xl bg-gray-50 col-span-2">
                      <p className="text-gray-500">Accessible From</p>
                      <p className="font-bold text-gray-900 mt-0.5">
                        Dashboard → Contributions → Download Receipt
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

