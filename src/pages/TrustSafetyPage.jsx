import { Link } from "react-router-dom";
import PageHeader from "../components/PageHeader";

const SAFEGUARDS = [
  {
    title: "Server-Side Razorpay Verification",
    detail:
      "Fundora never trusts client-reported payment totals alone. Each transaction is checked using HMAC-SHA256 signature verification against the Razorpay order and payment IDs, plus a direct Razorpay payment fetch.",
  },
  {
    title: "Duplicate & Closed-Campaign Protection",
    detail:
      "Atomic database updates prevent replay of the same payment ID and automatically reject contributions once a campaign deadline passes or its status changes to ended.",
  },
  {
    title: "Protected Receipts & Account Sessions",
    detail:
      "Authentication uses HTTP-only cookies and hashed passwords (bcrypt). PDF invoice downloads enforce ownership checks so receipts are accessible only to the backer, the campaign owner, or an administrator.",
  },
  {
    title: "Role-Based Access & Upload Limits",
    detail:
      "Campaign creation, editing, analytics exports, and moderation endpoints require strict role checks. Image uploads are authenticated, MIME-type validated, and size-limited (5 MB for campaign covers, 2 MB for avatars).",
  },
  {
    title: "CSV Export Hardening",
    detail:
      "Contribution spreadsheet exports sanitize formula-injection prefixes and strictly scope rows to the authenticated creator's own campaigns (or platform-wide for administrators).",
  },
  {
    title: "Moderation & Account Integrity",
    detail:
      "Administrators review backer-to-creator upgrade requests and can moderate campaigns or remove abusive accounts while keeping platform data consistent.",
  },
];

export default function TrustSafetyPage() {
  return (
    <div className="bg-gray-50 min-h-screen">
      <PageHeader
        navProps={{
          backTo: "/",
          backLabel: "Home",
          items: [{ label: "Home", to: "/" }, { label: "Trust & Safety" }],
        }}
        kicker="Security & Safeguards"
        title="Trust & Safety"
        description="An overview of the concrete technical and moderation controls built into Fundora to keep campaigns, payments, and user accounts protected."
      />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 py-8 sm:py-10 space-y-8 animate-fade-in-up">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {SAFEGUARDS.map((item) => (
            <div
              key={item.title}
              className="bg-white border border-gray-200 rounded-2xl p-6"
            >
              <h2 className="text-base font-bold text-gray-950 mb-2">
                {item.title}
              </h2>
              <p className="text-sm text-gray-600 leading-relaxed">
                {item.detail}
              </p>
            </div>
          ))}
        </div>

        <section className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-gray-950">
              Backer checklist before contributing
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              Review the creator&apos;s profile history, check active deadlines,
              and read recent milestone updates and discussion messages before
              making a pledge.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/creators"
              className="px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-sm font-medium text-gray-800"
            >
              Browse Creators
            </Link>
            <Link
              to="/privacy"
              className="px-4 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white text-sm font-semibold"
            >
              Privacy Policy
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

