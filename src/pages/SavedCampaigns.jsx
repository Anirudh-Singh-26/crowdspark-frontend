import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "../utils/axiosInstance";
import CampaignCard from "../components/CampaignCard";
import PageHeader from "../components/PageHeader";
import PageSkeleton from "../components/PageSkeleton";

export default function SavedCampaigns() {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchSaved = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await axios.get("/saved-campaigns");
      setCampaigns(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load saved campaigns.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSaved();
  }, [fetchSaved]);

  const handleSaveToggle = (campaignId, isNowSaved) => {
    if (!isNowSaved) {
      setCampaigns((prev) => prev.filter((c) => c._id !== campaignId));
    }
  };

  if (loading) {
    return <PageSkeleton variant="cards" />;
  }

  return (
    <div className="bg-gray-50 min-h-screen">
      <PageHeader
        navProps={{
          backTo: "/",
          backLabel: "Home",
          items: [{ label: "Home", to: "/" }, { label: "Saved Campaigns" }],
        }}
        kicker="Bookmarks"
        title="Saved Campaigns"
        description="Keep track of projects you want to revisit or support later."
        actions={
          <Link
            to="/explore"
            className="px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-sm font-medium text-gray-700 transition-colors"
          >
            Explore More →
          </Link>
        }
      />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 py-7 sm:py-8 animate-fade-in-up">
        {error ? (
          <div className="p-8 rounded-2xl border border-red-200 bg-red-50 text-center">
            <p className="text-sm font-medium text-red-800 mb-4">{error}</p>
            <button
              type="button"
              onClick={fetchSaved}
              className="px-4 py-2 rounded-lg bg-white border border-red-200 text-sm font-medium text-red-700"
            >
              Retry
            </button>
          </div>
        ) : campaigns.length === 0 ? (
          <div className="bg-white border border-dashed border-gray-300 rounded-2xl p-12 text-center">
            <h2 className="text-lg font-bold text-gray-900 mb-2">
              No saved campaigns yet
            </h2>
            <p className="text-sm text-gray-600 max-w-md mx-auto mb-6">
              Tap the bookmark icon on any campaign card or detail page to save
              it here for quick access.
            </p>
            <Link
              to="/explore"
              className="inline-block px-5 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-sm font-semibold transition-colors"
            >
              Browse Campaigns
            </Link>
          </div>
        ) : (
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {campaigns.map((camp) => (
              <CampaignCard
                key={camp._id}
                campaign={camp}
                onSaveToggle={handleSaveToggle}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

