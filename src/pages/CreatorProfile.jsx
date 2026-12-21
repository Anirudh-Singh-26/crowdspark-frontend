import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "../utils/axiosInstance";
import CampaignCard from "../components/CampaignCard";
import PageNav from "../components/PageNav";
import PageSkeleton from "../components/PageSkeleton";

const ROLE_LABELS = {
  admin: "Administrator",
  campaignOwner: "Campaign Creator",
  backer: "Community Member",
};

export default function CreatorProfile() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchCreator = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await axios.get(`/creators/${id}`);
        setData(res.data);
      } catch (err) {
        if (err.response?.status === 404 || err.response?.status === 400) {
          setData(null);
        } else {
          setError("Unable to load creator profile right now.");
        }
      } finally {
        setLoading(false);
      }
    };
    fetchCreator();
  }, [id]);

  if (loading) {
    return <PageSkeleton variant="creator" />;
  }

  if (error) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <div className="p-6 rounded-2xl border border-red-200 bg-red-50">
          <p className="text-sm font-medium text-red-800 mb-4">{error}</p>
          <Link
            to="/explore"
            className="inline-block px-4 py-2 rounded-lg bg-white border border-red-200 text-sm font-medium text-red-700"
          >
            Back to Explore
          </Link>
        </div>
      </div>
    );
  }

  if (!data?.creator) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Creator not found
        </h1>
        <p className="text-sm text-gray-600 mb-6">
          This profile does not exist or may have been removed.
        </p>
        <Link
          to="/explore"
          className="inline-block px-5 py-2.5 rounded-lg bg-green-600 text-white text-sm font-semibold hover:bg-green-700"
        >
          Browse Campaigns
        </Link>
      </div>
    );
  }

  const { creator, stats, campaigns } = data;

  return (
    <div className="bg-gray-50 min-h-screen">
      {/* Creator Header */}
      <section className="bg-gradient-to-br from-emerald-50/80 via-white to-green-50/40 border-b border-gray-200/80">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 pt-4 sm:pt-5 pb-8 sm:pb-10 animate-fade-in-up">
          <PageNav
            backTo="/creators"
            backLabel="Creators"
            items={[
              { label: "Home", to: "/" },
              { label: "Creators", to: "/creators" },
              { label: creator.username },
            ]}
          />
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="flex items-start sm:items-center gap-5">
              {creator.avatar ? (
                <img
                  src={creator.avatar}
                  alt={creator.username}
                  className="w-20 h-20 rounded-2xl object-cover border border-gray-200 shrink-0"
                />
              ) : (
                <div className="w-20 h-20 rounded-2xl bg-[#0d1f16] text-green-300 text-3xl font-extrabold flex items-center justify-center uppercase shrink-0">
                  {creator.username?.charAt(0) || "C"}
                </div>
              )}

              <div>
                <div className="flex flex-wrap items-center gap-2.5 mb-1">
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950">
                    {creator.username}
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-md bg-green-50 border border-green-200 text-xs font-semibold text-green-700">
                    {ROLE_LABELS[creator.role] || "Creator"}
                  </span>
                </div>
                {creator.createdAt && (
                  <p className="text-xs text-gray-500">
                    Member since{" "}
                    {new Date(creator.createdAt).toLocaleDateString("en-IN", {
                      month: "long",
                      year: "numeric",
                    })}
                  </p>
                )}
                {creator.bio && (
                  <p className="text-sm text-gray-600 mt-2 max-w-2xl leading-relaxed">
                    {creator.bio}
                  </p>
                )}
              </div>
            </div>

            {/* Stats Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-gray-200 border border-gray-200 rounded-2xl overflow-hidden w-full lg:w-auto shrink-0">
              <div className="bg-white/95 px-4 sm:px-5 py-3.5 text-center">
                <p className="text-lg sm:text-xl font-extrabold text-gray-950 tabular-nums">
                  ₹{Number(stats.totalRaised || 0).toLocaleString("en-IN")}
                </p>
                <p className="text-[11px] font-medium text-gray-500 mt-0.5">
                  Raised
                </p>
              </div>
              <div className="bg-white/95 px-4 sm:px-5 py-3.5 text-center">
                <p className="text-lg sm:text-xl font-extrabold text-gray-950 tabular-nums">
                  {stats.totalCampaigns}
                </p>
                <p className="text-[11px] font-medium text-gray-500 mt-0.5">
                  Campaigns
                </p>
              </div>
              <div className="bg-white/95 px-4 sm:px-5 py-3.5 text-center">
                <p className="text-lg sm:text-xl font-extrabold text-green-700 tabular-nums">
                  {stats.activeCampaigns}
                </p>
                <p className="text-[11px] font-medium text-gray-500 mt-0.5">
                  Active
                </p>
              </div>
              <div className="bg-white/95 px-4 sm:px-5 py-3.5 text-center">
                <p className="text-lg sm:text-xl font-extrabold text-gray-950 tabular-nums">
                  {stats.uniqueSupporters}
                </p>
                <p className="text-[11px] font-medium text-gray-500 mt-0.5">
                  Backers
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 py-8 sm:py-10">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
          <h2 className="text-xl font-bold text-gray-950">
            Campaigns by {creator.username} ({campaigns.length})
          </h2>
          <Link
            to="/explore"
            className="text-sm font-semibold text-green-700 hover:underline"
          >
            Explore all →
          </Link>
        </div>

        {campaigns.length === 0 ? (
          <div className="bg-white border border-dashed border-gray-300 rounded-2xl p-12 text-center">
            <p className="text-sm text-gray-600">
              {creator.username} has not launched any campaigns yet.
            </p>
          </div>
        ) : (
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3 animate-fade-in-up">
            {campaigns.map((camp) => (
              <CampaignCard key={camp._id} campaign={camp} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

