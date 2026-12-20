import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import axios from "../utils/axiosInstance";
import { setUser } from "../redux/slices/authSlice";

function getDaysRemaining(deadline) {
  if (!deadline) return null;
  const diff = new Date(deadline).getTime() - Date.now();
  if (Number.isNaN(diff)) return null;
  if (diff <= 0) return 0;
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export default function CampaignCard({ campaign, compact = false, onSaveToggle }) {
  const [imgFailed, setImgFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const user = useSelector((state) => state.auth.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  if (!campaign) return null;

  const raised = Number(campaign.raisedAmount) || 0;
  const goal = Number(campaign.goalAmount) || 0;
  const percentage =
    goal > 0 ? Math.min(Math.round((raised / goal) * 100), 100) : 0;
  const daysLeft = getDaysRemaining(campaign.deadline);
  const isEnded = campaign.status !== "active" || daysLeft === 0;
  const supporterCount = Array.isArray(campaign.supporters)
    ? campaign.supporters.length
    : 0;

  const savedList = Array.isArray(user?.savedCampaigns)
    ? user.savedCampaigns.map(String)
    : [];
  const isSaved = savedList.includes(String(campaign._id));

  const ownerId =
    typeof campaign.owner === "object" ? campaign.owner?._id : null;
  const ownerName =
    typeof campaign.owner === "object"
      ? campaign.owner?.username || "Creator"
      : "Creator";

  const handleToggleSave = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      navigate("/login");
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      const res = await axios.post(`/campaigns/${campaign._id}/save`);
      dispatch(
        setUser({
          ...user,
          savedCampaigns: res.data.savedCampaigns || [],
        })
      );
      onSaveToggle?.(campaign._id, res.data.saved);
    } catch (err) {
      console.warn("Failed to toggle bookmark:", err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className="group flex flex-col bg-white border border-gray-200/90 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl hover:shadow-gray-900/5 hover:border-green-200 hover:-translate-y-1 transition-all duration-300">
      <div
        className={`relative w-full bg-gray-100 overflow-hidden ${
          compact ? "aspect-[2/1]" : "aspect-[16/10]"
        }`}
      >
        <Link to={`/campaign/${campaign._id}`} className="block w-full h-full">
          {campaign.image && !imgFailed ? (
            <img
              src={campaign.image}
              alt={campaign.title}
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 bg-gray-100">
              <svg
                className="w-8 h-8 mb-1.5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.5"
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              <span className="text-xs font-medium">No cover image</span>
            </div>
          )}
        </Link>

        <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/35 to-transparent pointer-events-none" />

        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-white/95 backdrop-blur-sm text-[11px] font-bold uppercase tracking-wider text-green-700 shadow-sm pointer-events-none">
          {campaign.category || "General"}
        </span>

        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          {daysLeft !== null && (
            <span
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold backdrop-blur-sm shadow-sm pointer-events-none ${
                isEnded
                  ? "bg-gray-900/75 text-white"
                  : "bg-white/95 text-gray-700"
              }`}
            >
              {isEnded
                ? "Ended"
                : daysLeft === 1
                ? "1 day left"
                : `${daysLeft} days left`}
            </span>
          )}
          <button
            type="button"
            onClick={handleToggleSave}
            disabled={saving}
            aria-label={isSaved ? "Remove bookmark" : "Save campaign"}
            title={isSaved ? "Saved" : "Save campaign"}
            className={`w-7 h-7 rounded-md backdrop-blur-sm shadow-sm flex items-center justify-center transition-colors ${
              isSaved
                ? "bg-green-600 text-white"
                : "bg-white/95 text-gray-600 hover:text-green-700"
            }`}
          >
            <svg
              className="w-3.5 h-3.5"
              fill={isSaved ? "currentColor" : "none"}
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"
              />
            </svg>
          </button>
        </div>
      </div>

      <div
        className={`flex-1 flex flex-col ${compact ? "p-4 sm:p-5" : "p-5 sm:p-6"}`}
      >
        <Link to={`/campaign/${campaign._id}`} className="block mb-1.5">
          <h3 className="text-lg sm:text-xl font-bold text-gray-950 group-hover:text-green-700 transition-colors line-clamp-1">
            {campaign.title}
          </h3>
        </Link>

        <p
          className={`text-sm text-gray-600 line-clamp-2 flex-1 leading-relaxed ${
            compact ? "mb-3" : "min-h-[2.5rem] mb-4"
          }`}
        >
          {campaign.description}
        </p>

        <div className="flex items-center justify-between text-xs text-gray-500 mb-3">
          <span className="truncate">
            by{" "}
            {ownerId ? (
              <Link
                to={`/creator/${ownerId}`}
                className="font-semibold text-gray-700 hover:text-green-700 hover:underline transition-colors"
              >
                {ownerName}
              </Link>
            ) : (
              <span className="font-semibold text-gray-700">{ownerName}</span>
            )}
          </span>
          <span className="shrink-0 font-medium">
            {supporterCount} {supporterCount === 1 ? "backer" : "backers"}
          </span>
        </div>

        {/* Funding Progress */}
        <div className={compact ? "mb-3" : "mb-4"}>
          <div className="h-2.5 w-full bg-gray-100 rounded-full overflow-hidden mb-2">
            <div
              className="h-full bg-gradient-to-r from-green-500 to-emerald-600 rounded-full transition-all duration-700 ease-out"
              style={{ width: `${percentage}%` }}
            />
          </div>
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-bold text-gray-950 tabular-nums">
              ₹{raised.toLocaleString("en-IN")}
              <span className="font-normal text-gray-500 ml-1 text-xs">
                of ₹{goal.toLocaleString("en-IN")}
              </span>
            </span>
            <span className="text-xs font-bold text-green-700 bg-green-50 px-2 py-0.5 rounded tabular-nums">
              {percentage}%
            </span>
          </div>
        </div>

        {/* Actions */}
        <div
          className={`flex items-center gap-2.5 border-t border-gray-100 ${
            compact ? "pt-3" : "pt-3.5"
          }`}
        >
          <Link
            to={`/campaign/${campaign._id}`}
            className={`text-center px-3.5 text-sm font-semibold rounded-lg active:scale-[0.98] transition-all duration-200 ${
              isEnded
                ? "w-full text-gray-800 bg-gray-100 hover:bg-gray-200 border border-gray-200"
                : "flex-1 text-gray-700 bg-gray-50 hover:bg-gray-100 border border-gray-200"
            } ${compact ? "py-2" : "py-2.5"}`}
          >
            View Details
          </Link>
          {!isEnded && (
            <Link
              to={`/support/${campaign._id}`}
              className={`flex-1 text-center px-3.5 text-sm font-semibold text-white bg-green-600 hover:bg-green-700 rounded-lg shadow-sm active:scale-[0.98] transition-all duration-200 ${
                compact ? "py-2" : "py-2.5"
              }`}
            >
              Support
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
