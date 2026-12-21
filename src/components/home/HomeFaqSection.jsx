import { useState } from "react";
import { Link } from "react-router-dom";
import { ScrollReveal } from "./ScrollReveal";

const HOME_FAQS = [
  {
    id: "payments",
    q: "How are contributions verified and protected?",
    a: "Every contribution is processed in INR through Razorpay and verified automatically before the campaign balance updates or a receipt is issued.",
  },
  {
    id: "receipts",
    q: "Where do I download my official PDF receipt?",
    a: "Right after checkout completes you can download your receipt immediately, or revisit any past contribution in your Dashboard to download the PDF receipt or export CSV history anytime.",
  },
  {
    id: "launch",
    q: "Can I launch a campaign if I signed up as a backer?",
    a: "Yes. Open your Dashboard and submit a quick role upgrade request. Once approved by an administrator, you can publish campaigns, add reward tiers and milestones, and view analytics.",
  },
  {
    id: "deadlines",
    q: "What happens when a campaign reaches its deadline?",
    a: "Past-deadline campaigns are automatically closed to new contributions while remaining visible with their final funding total, supporter notes, and downloadable receipts intact.",
  },
  {
    id: "reports",
    q: "Can campaign creators export contribution reports?",
    a: "Yes. Campaign owners and administrators can open Analytics to download both a formatted PDF performance report and a structured CSV spreadsheet scoped strictly to their campaigns.",
  },
];

export default function HomeFaqSection() {
  const [openId, setOpenId] = useState(HOME_FAQS[0].id);

  return (
    <section className="py-14 sm:py-20 bg-gray-50 border-t border-gray-200/80">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        <ScrollReveal variant="right" className="lg:col-span-4 lg:sticky lg:top-24">
          <div className="flex items-center gap-2.5 mb-2.5">
            <span className="h-0.5 w-6 bg-green-600 rounded-full" />
            <span className="text-xs font-bold uppercase tracking-widest text-green-700">
              Common Questions
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-950 leading-tight mb-3">
            Clarity before you back or launch.
          </h2>
          <p className="text-sm sm:text-base text-gray-600 leading-relaxed mb-6">
            Straightforward answers on verified INR payments, official PDF receipts, campaign management, and reporting.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/faq"
              className="inline-flex items-center px-4 py-2.5 rounded-xl bg-white hover:bg-gray-100 border border-gray-200 text-sm font-semibold text-gray-900 transition-colors"
            >
              View full FAQ →
            </Link>
            <Link
              to="/trust-safety"
              className="inline-flex items-center px-3 py-2 text-sm font-semibold text-green-700 hover:text-green-800 transition-colors"
            >
              Trust &amp; Safety
            </Link>
          </div>
        </ScrollReveal>

        <ScrollReveal variant="left" delay={80} className="lg:col-span-8">
          <div className="bg-white border border-gray-200 rounded-2xl divide-y divide-gray-200/80 shadow-sm overflow-hidden">
            {HOME_FAQS.map((item) => {
              const isOpen = openId === item.id;
              return (
                <div key={item.id} className="transition-colors hover:bg-gray-50/50">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenId(isOpen ? "" : item.id)}
                    className="w-full flex items-center justify-between gap-4 px-5 sm:px-7 py-5 text-left"
                  >
                    <span
                      className={`text-sm sm:text-base font-bold transition-colors ${
                        isOpen ? "text-green-800" : "text-gray-950"
                      }`}
                    >
                      {item.q}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 transition-all duration-300 ${
                        isOpen
                          ? "bg-green-600 border-green-600 text-white rotate-45"
                          : "bg-gray-50 border-gray-200 text-gray-600"
                      }`}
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
                          d="M12 5v14m-7-7h14"
                        />
                      </svg>
                    </span>
                  </button>

                  {/* Smooth CSS grid-row height reveal */}
                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                      isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <p className="px-5 sm:px-7 pb-5 text-sm text-gray-600 leading-relaxed max-w-2xl">
                        {item.a}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
