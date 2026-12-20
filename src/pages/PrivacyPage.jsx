import { Link } from "react-router-dom";
import PageHeader from "../components/PageHeader";

const SECTIONS = [
  {
    title: "1. Information we store",
    body: "When you create an account, Fundora stores your username, email address, securely hashed password, role, and optional profile bio or avatar URL. If you create a campaign, post milestone updates, or join a discussion thread, that content is stored to display on the platform.",
  },
  {
    title: "2. Payment & receipt records",
    body: "Card, UPI, and banking credentials are handled directly by Razorpay and are never stored on Fundora servers. We store transaction metadata (amount, Razorpay order/payment IDs, associated campaign, optional support note, and timestamp) to update funding totals and generate PDF receipts.",
  },
  {
    title: "3. Cookies & session handling",
    body: "Fundora uses HTTP-only authentication cookies to maintain your signed-in session across requests and Socket.IO notification connections. We do not embed third-party advertising trackers.",
  },
  {
    title: "4. Public vs. private data",
    body: "Public campaign pages and creator profiles display usernames, avatars, bios, campaign details, and funding progress. Email addresses and password hashes are intentionally excluded from public campaign and creator API responses.",
  },
  {
    title: "5. Media storage",
    body: "Uploaded campaign cover images and user avatars are stored via Cloudinary after server-side file type and size validation.",
  },
  {
    title: "6. Managing your information",
    body: "You can edit your display name, bio, avatar, and password anytime inside Profile Settings. You can also manage saved bookmarks and clear in-app notifications directly from their dedicated pages.",
  },
];

export default function PrivacyPage() {
  return (
    <div className="bg-gray-50 min-h-screen">
      <PageHeader
        navProps={{
          backTo: "/",
          backLabel: "Home",
          items: [{ label: "Home", to: "/" }, { label: "Privacy Policy" }],
        }}
        kicker="Legal"
        title="Privacy Policy"
        description="Summary of how Fundora collects, uses, and protects account, campaign, and payment verification data."
      />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 py-8 sm:py-10 space-y-8 animate-fade-in-up">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 bg-white border border-gray-200 rounded-2xl p-6 sm:p-10 space-y-7">
            {SECTIONS.map((sec) => (
              <section key={sec.title} className="space-y-2">
                <h2 className="text-lg font-bold text-gray-950">{sec.title}</h2>
                <p className="text-sm text-gray-600 leading-relaxed">
                  {sec.body}
                </p>
              </section>
            ))}
          </div>

          <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
            <div className="bg-white border border-gray-200 rounded-2xl p-6 space-y-3">
              <h3 className="text-base font-bold text-gray-950">
                Related Pages
              </h3>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link
                    to="/terms"
                    className="text-green-700 hover:underline font-medium"
                  >
                    Terms of Service →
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
                    to="/faq"
                    className="text-green-700 hover:underline font-medium"
                  >
                    FAQ →
                  </Link>
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
