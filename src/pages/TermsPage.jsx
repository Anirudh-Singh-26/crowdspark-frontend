import { Link } from "react-router-dom";
import PageHeader from "../components/PageHeader";

const TERMS = [
  {
    title: "1. Accounts & Roles",
    body: "You are responsible for keeping your login credentials confidential and ensuring account details are accurate. Accounts operate under Backer, Campaign Owner, or Administrator roles with permissions enforced server-side.",
  },
  {
    title: "2. Creator Responsibilities",
    body: "Creators must publish accurate campaign goals, clear descriptions, valid deadlines, and lawful media they have rights to use. Creators should keep backers informed through milestone updates whenever progress changes.",
  },
  {
    title: "3. Contributions & Checkout",
    body: "Contributions are processed in Indian Rupees (INR) via Razorpay. Only payments verified by the server are counted toward a campaign total and issued a PDF receipt. Ended or past-deadline campaigns do not accept new contributions.",
  },
  {
    title: "4. Community Discussion",
    body: "Comments posted on campaign pages must remain respectful and relevant. Campaign owners and administrators may remove spam or abusive messages.",
  },
  {
    title: "5. Moderation & Enforcement",
    body: "Fundora administrators may review upgrade requests, edit or remove campaigns that violate platform standards, or suspend accounts engaging in fraud, spam, or abuse.",
  },
  {
    title: "6. Service Availability",
    body: "We work to keep campaign data, real-time notifications, and invoice downloads reliable, though scheduled maintenance or third-party outages (such as payment or media providers) may temporarily affect availability.",
  },
];

export default function TermsPage() {
  return (
    <div className="bg-gray-50 min-h-screen">
      <PageHeader
        navProps={{
          backTo: "/",
          backLabel: "Home",
          items: [{ label: "Home", to: "/" }, { label: "Terms of Service" }],
        }}
        kicker="Legal"
        title="Terms of Service"
        description="Guidelines governing use of Fundora for backing projects, running campaigns, and participating in community discussions."
      />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 py-8 sm:py-10 space-y-8 animate-fade-in-up">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 bg-white border border-gray-200 rounded-2xl p-6 sm:p-10 space-y-7">
            {TERMS.map((term) => (
              <section key={term.title} className="space-y-2">
                <h2 className="text-lg font-bold text-gray-950">
                  {term.title}
                </h2>
                <p className="text-sm text-gray-600 leading-relaxed">
                  {term.body}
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
                    to="/privacy"
                    className="text-green-700 hover:underline font-medium"
                  >
                    Privacy Policy →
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
