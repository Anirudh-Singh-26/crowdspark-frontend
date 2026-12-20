import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import PageHeader from "../components/PageHeader";

const BACKER_STEPS = [
  {
    step: "01",
    title: "Discover a campaign",
    detail:
      "Browse Explore by category, funding progress, or active status. Review the campaign story, creator profile, deadline, and posted milestone updates.",
  },
  {
    step: "02",
    title: "Back securely in INR",
    detail:
      "Choose a preset or custom contribution amount, add an optional note for the creator, and complete checkout via Razorpay. Your payment is verified server-side before counting.",
  },
  {
    step: "03",
    title: "Track updates & receipts",
    detail:
      "Download your PDF invoice anytime from your Dashboard and receive in-app notifications whenever the creator shares a new milestone update.",
  },
];

const CREATOR_STEPS = [
  {
    step: "01",
    title: "Activate creator access",
    detail:
      "Register as a Campaign Owner, or request a role upgrade from your Backer Dashboard for administrator approval.",
  },
  {
    step: "02",
    title: "Publish clear project goals",
    detail:
      "Upload a cover image (or image URL), write a focused description, set an INR funding goal and deadline, and launch your live campaign page.",
  },
  {
    step: "03",
    title: "Engage supporters & review analytics",
    detail:
      "Receive real-time backing notifications, post milestone updates, respond in the Discussion tab, and export contribution reports as CSV from Analytics.",
  },
];

export default function HowItWorksPage() {
  const user = useSelector((state) => state.auth.user);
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
          items: [{ label: "Home", to: "/" }, { label: "How It Works" }],
        }}
        kicker="Platform Guide"
        title="How Fundora works for backers and creators"
        description="From discovering a cause to downloading verified PDF invoices or managing live fundraiser analytics, every step is designed to stay transparent."
      />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 py-8 sm:py-10 space-y-10 animate-fade-in-up">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <section className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="pb-4 border-b border-gray-100">
              <span className="text-xs font-bold uppercase tracking-wider text-green-700">
                For Backers
              </span>
              <h2 className="text-2xl font-extrabold text-gray-950 mt-1">
                Support projects you believe in
              </h2>
            </div>
            <ol className="space-y-5">
              {BACKER_STEPS.map((item) => (
                <li key={item.step} className="flex items-start gap-4">
                  <span className="w-9 h-9 rounded-lg bg-green-50 border border-green-200 text-green-700 text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums">
                    {item.step}
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-gray-950">
                      {item.title}
                    </h3>
                    <p className="text-sm text-gray-600 leading-relaxed mt-1">
                      {item.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="pt-2">
              <Link
                to="/explore"
                className="inline-block px-5 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-sm font-semibold transition-colors"
              >
                Explore Campaigns
              </Link>
            </div>
          </section>

          <section className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="pb-4 border-b border-gray-100">
              <span className="text-xs font-bold uppercase tracking-wider text-green-700">
                For Creators
              </span>
              <h2 className="text-2xl font-extrabold text-gray-950 mt-1">
                Turn ideas into funded campaigns
              </h2>
            </div>
            <ol className="space-y-5">
              {CREATOR_STEPS.map((item) => (
                <li key={item.step} className="flex items-start gap-4">
                  <span className="w-9 h-9 rounded-lg bg-gray-900 text-white text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums">
                    {item.step}
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-gray-950">
                      {item.title}
                    </h3>
                    <p className="text-sm text-gray-600 leading-relaxed mt-1">
                      {item.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="pt-2">
              <Link
                to={startPath}
                className="inline-block px-5 py-2.5 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-gray-900 text-sm font-semibold transition-colors"
              >
                {user?.role === "campaignOwner" || user?.role === "admin"
                  ? "Create a Campaign"
                  : "Get Started as Creator"}
              </Link>
            </div>
          </section>
        </div>

        <section className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-gray-950">
              Have questions about payments, receipts, or campaign rules?
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              Check our FAQ or read how Fundora protects transactions and user
              accounts.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/faq"
              className="px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-sm font-medium text-gray-800"
            >
              Read FAQ
            </Link>
            <Link
              to="/trust-safety"
              className="px-4 py-2 rounded-lg border border-green-200 bg-green-50 hover:bg-green-100 text-sm font-semibold text-green-800"
            >
              Trust &amp; Safety
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

