import { useState } from "react";
import { Link } from "react-router-dom";
import PageHeader from "../components/PageHeader";

const FAQ_GROUPS = [
  {
    heading: "Backing & Payments",
    items: [
      {
        q: "How are payments processed and verified?",
        a: "All contributions are processed in INR through Razorpay. After checkout completes, the backend verifies the Razorpay HMAC-SHA256 signature and confirms the payment status before recording the transaction and updating the campaign total.",
      },
      {
        q: "Where can I download my donation receipt?",
        a: "Signed-in backers can download a PDF invoice for any completed contribution directly from the Dashboard under the Contributions section. Invoice endpoints strictly restrict access to the backer, the campaign owner, or an administrator.",
      },
      {
        q: "Why does the Support button disappear on some campaigns?",
        a: "Campaigns marked as ended or past their deadline are automatically closed to new contributions both in the interface and on the backend server.",
      },
    ],
  },
  {
    heading: "Creating & Managing Campaigns",
    items: [
      {
        q: "How do I launch a campaign if I signed up as a Backer?",
        a: "Open your Dashboard and submit a role upgrade request to become a Campaign Owner. Once an administrator approves it, you can access Create Campaign, Edit Campaign, and Analytics.",
      },
      {
        q: "Can I edit or close a campaign after publishing it?",
        a: "Yes. Campaign owners and administrators can update the title, description, goal amount, deadline, category, cover image, or active/ended status from the Edit Campaign page.",
      },
      {
        q: "How can I export contribution data for my campaigns?",
        a: "Campaign owners and administrators can open Analytics and click Export Contributions CSV to download a spreadsheet of contributions scoped to their permitted campaigns.",
      },
    ],
  },
  {
    heading: "Accounts, Updates & Notifications",
    items: [
      {
        q: "How do live notifications work?",
        a: "When someone backs a campaign or a creator posts a milestone update, Fundora stores the notification in the database and delivers real-time alerts over Socket.IO. You can review unread or past items anytime on the Notifications page.",
      },
      {
        q: "Can I bookmark campaigns to revisit later?",
        a: "Yes. Click the bookmark button on any campaign card or campaign detail page while signed in to save it to Saved Campaigns.",
      },
      {
        q: "How do I update my avatar, bio, or password?",
        a: "Open Profile Settings from the account dropdown to upload a JPEG, PNG, or WEBP avatar (up to 2 MB), edit your display name and bio, or change your account password.",
      },
    ],
  },
];

export default function FaqPage() {
  const [openKey, setOpenKey] = useState("0-0");

  return (
    <div className="bg-gray-50 min-h-screen">
      <PageHeader
        navProps={{
          backTo: "/",
          backLabel: "Home",
          items: [{ label: "Home", to: "/" }, { label: "FAQ" }],
        }}
        kicker="Help Center"
        title="Frequently Asked Questions"
        description="Clear answers about backing campaigns, Razorpay INR verification, creator tools, and account settings on Fundora."
      />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 py-8 sm:py-10 space-y-8 animate-fade-in-up">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-8">
            {FAQ_GROUPS.map((group, gIdx) => (
              <section key={group.heading} className="space-y-3">
                <h2 className="text-lg font-extrabold text-gray-950">
                  {group.heading}
                </h2>
                <div className="bg-white border border-gray-200 rounded-2xl divide-y divide-gray-100 overflow-hidden">
                  {group.items.map((item, iIdx) => {
                    const key = `${gIdx}-${iIdx}`;
                    const isOpen = openKey === key;
                    return (
                      <div key={key}>
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => setOpenKey(isOpen ? "" : key)}
                          className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-gray-50 transition-colors cursor-pointer"
                        >
                          <span className="text-sm sm:text-base font-semibold text-gray-900">
                            {item.q}
                          </span>
                          <svg
                            className={`w-4 h-4 text-gray-500 shrink-0 transition-transform duration-200 ${
                              isOpen ? "rotate-180 text-green-700" : ""
                            }`}
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                              d="M19 9l-7 7-7-7"
                            />
                          </svg>
                        </button>
                        {isOpen && (
                          <div className="px-6 pb-5 text-sm text-gray-600 leading-relaxed">
                            {item.a}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>

          <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
            <div className="bg-white border border-gray-200 rounded-2xl p-6 space-y-3">
              <h3 className="text-base font-bold text-gray-950">
                Useful Pages
              </h3>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link
                    to="/how-it-works"
                    className="text-green-700 hover:underline font-medium"
                  >
                    How It Works →
                  </Link>
                </li>
                <li>
                  <Link
                    to="/trust-safety"
                    className="text-green-700 hover:underline font-medium"
                  >
                    Trust &amp; Safety →
                  </Link>
                </li>
                <li>
                  <Link
                    to="/privacy"
                    className="text-green-700 hover:underline font-medium"
                  >
                    Privacy Policy →
                  </Link>
                </li>
                <li>
                  <Link
                    to="/terms"
                    className="text-green-700 hover:underline font-medium"
                  >
                    Terms of Service →
                  </Link>
                </li>
              </ul>
            </div>
            <div className="bg-emerald-50/70 border border-green-200/80 rounded-2xl p-6 space-y-2">
              <h3 className="text-sm font-bold text-gray-950">
                Question about a specific campaign?
              </h3>
              <p className="text-xs text-gray-700 leading-relaxed">
                Open the campaign page and post directly in the Discussion tab
                while signed in so the creator and community can respond.
              </p>
              <Link
                to="/explore"
                className="inline-block mt-2 px-4 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white text-xs font-semibold transition-colors"
              >
                Browse Campaigns
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

