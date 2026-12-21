import { useParams, Link, useSearchParams } from "react-router-dom";
import { useState, useEffect, useCallback } from "react";
import { useSelector } from "react-redux";
import axios from "../utils/axiosInstance";
import RazorpayCheckout from "../components/RazorpayCheckout";
import PageNav from "../components/PageNav";
import { useToast } from "../context/ToastContext";
import { downloadAuthenticatedFile } from "../utils/downloadFile";

const PRESET_AMOUNTS = [100, 500, 1000, 2500];
const MAX_MESSAGE_LENGTH = 240;

function getDaysRemaining(deadline) {
  if (!deadline) return null;
  const diff = new Date(deadline).getTime() - Date.now();
  if (Number.isNaN(diff)) return null;
  if (diff <= 0) return 0;
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export default function SupportPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const toast = useToast();
  const user = useSelector((state) => state.auth.user);

  const [campaign, setCampaign] = useState(null);
  const [selectedTierId, setSelectedTierId] = useState(
    () => searchParams.get("tier") || ""
  );
  const [amount, setAmount] = useState(() => searchParams.get("amount") || "");
  const [message, setMessage] = useState("");
  const [loadingCampaign, setLoadingCampaign] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [imgFailed, setImgFailed] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const [hasAttempted, setHasAttempted] = useState(false);
  const [lastTxId, setLastTxId] = useState("");
  const [downloadingReceipt, setDownloadingReceipt] = useState(false);

  const handleDownloadLastReceipt = async () => {
    if (!lastTxId || downloadingReceipt) return;
    setDownloadingReceipt(true);
    try {
      await downloadAuthenticatedFile(
        `/invoice/${lastTxId}`,
        `fundora-receipt-${lastTxId}.pdf`
      );
      toast.success("Official PDF receipt downloaded.");
    } catch (err) {
      toast.error(err.message || "Unable to download PDF receipt.");
    } finally {
      setDownloadingReceipt(false);
    }
  };

  const fetchCampaign = useCallback(async () => {
    setLoadingCampaign(true);
    setLoadError("");
    setImgFailed(false);
    try {
      const res = await axios.get(`/campaigns/${id}`);
      setCampaign(res.data && res.data._id ? res.data : null);
    } catch (err) {
      console.error("Error fetching campaign:", err);
      if (err.response?.status === 404 || err.response?.status === 400) {
        setCampaign(null);
      } else {
        setLoadError("Unable to load campaign details.");
      }
    } finally {
      setLoadingCampaign(false);
    }
  }, [id]);

  useEffect(() => {
    fetchCampaign();
  }, [fetchCampaign]);

  if (loadingCampaign) {
    return (
      <div className="min-h-[calc(100vh-4rem)] w-full grid grid-cols-1 lg:grid-cols-12 animate-pulse">
        <div className="lg:col-span-6 bg-gray-100 p-8 sm:p-12 lg:p-16 space-y-5">
          <div className="h-4 w-32 bg-gray-200 rounded" />
          <div className="aspect-[16/9] bg-gray-200 rounded-2xl" />
          <div className="h-8 w-2/3 bg-gray-200 rounded" />
          <div className="h-4 w-full bg-gray-200 rounded" />
        </div>
        <div className="lg:col-span-6 bg-white p-8 sm:p-12 lg:p-16 space-y-6">
          <div className="h-8 w-1/2 bg-gray-200 rounded" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="h-12 bg-gray-100 rounded-xl" />
            <div className="h-12 bg-gray-100 rounded-xl" />
            <div className="h-12 bg-gray-100 rounded-xl" />
            <div className="h-12 bg-gray-100 rounded-xl" />
          </div>
          <div className="h-14 bg-gray-100 rounded-xl" />
          <div className="h-28 bg-gray-100 rounded-xl" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="p-6 rounded-2xl border border-red-200 bg-red-50">
          <p className="text-sm font-medium text-red-800 mb-4">{loadError}</p>
          <button
            type="button"
            onClick={fetchCampaign}
            className="px-4 py-2 rounded-lg bg-white border border-red-200 text-sm font-medium text-red-700 hover:bg-red-50"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Campaign not found
        </h1>
        <p className="text-gray-600 mb-6">
          This campaign does not exist or may have been removed.
        </p>
        <Link
          to="/explore"
          className="inline-block px-5 py-2.5 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700"
        >
          Explore Campaigns
        </Link>
      </div>
    );
  }

  const raised = Number(campaign.raisedAmount) || 0;
  const goal = Number(campaign.goalAmount) || 0;
  const currentProgress =
    goal > 0 ? Math.min((raised / goal) * 100, 100) : 0;
  const roundedProgress = Math.round(currentProgress);

  const daysLeft = getDaysRemaining(campaign.deadline);
  const isClosed = campaign.status !== "active" || daysLeft === 0;
  const supporterCount = Array.isArray(campaign.supporters)
    ? campaign.supporters.length
    : 0;

  const tiers = Array.isArray(campaign.rewardTiers) ? campaign.rewardTiers : [];
  const selectedTier = tiers.find(
    (t) => String(t._id) === String(selectedTierId)
  );
  const selectedTierSoldOut =
    selectedTier &&
    selectedTier.maxBackers !== null &&
    selectedTier.maxBackers !== undefined &&
    (Number(selectedTier.claimedCount) || 0) >= Number(selectedTier.maxBackers);

  const numericAmount = Number(amount);
  const minRequiredAmount = selectedTier ? Number(selectedTier.amount) : 1;
  const isValidAmount =
    Number.isFinite(numericAmount) &&
    numericAmount >= minRequiredAmount &&
    !selectedTierSoldOut;

  // Live projected total when user enters an amount
  const projectedTotal = isValidAmount && !isClosed ? raised + numericAmount : raised;
  const projectedProgress =
    goal > 0 ? Math.min((projectedTotal / goal) * 100, 100) : 0;
  const addedProgress = Math.max(projectedProgress - currentProgress, 0);

  return (
    <div className="min-h-[calc(100vh-4rem)] w-full grid grid-cols-1 lg:grid-cols-12 bg-white">
      {/* Left Column: Campaign Showcase & Live Funding Impact */}
      <section className="lg:col-span-6 bg-gray-50 lg:border-r border-b lg:border-b-0 border-gray-200 px-4 sm:px-10 lg:px-12 xl:px-16 pt-4 sm:pt-5 pb-8 lg:pb-12 flex flex-col justify-between">
        <div className="max-w-2xl w-full mx-auto lg:ml-auto lg:mr-0 animate-fade-in-up">
          <PageNav
            backTo={`/campaign/${campaign._id}`}
            backLabel="Campaign"
            items={[
              { label: "Home", to: "/" },
              { label: "Explore", to: "/explore" },
              { label: campaign.title, to: `/campaign/${campaign._id}` },
              { label: "Support" },
            ]}
          />

          {/* Cover Image */}
          <div className="relative aspect-[16/9] w-full rounded-2xl overflow-hidden bg-gray-200 shadow-sm mb-6">
            {campaign.image && !imgFailed ? (
              <img
                src={campaign.image}
                alt={campaign.title}
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">
                Cover image unavailable
              </div>
            )}

            <span className="absolute top-3.5 left-3.5 px-2.5 py-1 rounded-md bg-white/95 backdrop-blur-sm text-[11px] font-bold uppercase tracking-wider text-green-700 shadow-sm">
              {campaign.category || "Campaign"}
            </span>

            {daysLeft !== null && (
              <span
                className={`absolute top-3.5 right-3.5 px-2.5 py-1 rounded-md text-[11px] font-semibold backdrop-blur-sm shadow-sm ${
                  isClosed
                    ? "bg-gray-900/75 text-white"
                    : "bg-white/95 text-gray-800"
                }`}
              >
                {isClosed
                  ? "Ended"
                  : daysLeft === 1
                  ? "1 day left"
                  : `${daysLeft} days left`}
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 leading-tight mb-2">
            {campaign.title}
          </h1>

          <p className="text-sm text-gray-600 mb-4">
            Organized by{" "}
            <span className="font-semibold text-gray-900">
              {campaign.owner?.username || "Campaign Creator"}
            </span>
          </p>

          <p className="text-sm text-gray-600 leading-relaxed line-clamp-3 mb-7">
            {campaign.description}
          </p>

          {/* Live Projected Progress */}
          <div className="pt-6 border-t border-gray-200">
            <div className="flex items-baseline justify-between gap-3 mb-2">
              <div>
                <span className="text-2xl sm:text-3xl font-extrabold text-gray-950 tabular-nums">
                  ₹{projectedTotal.toLocaleString("en-IN")}
                </span>
                <span className="text-sm text-gray-500 ml-2">
                  of ₹{goal.toLocaleString("en-IN")} goal
                </span>
              </div>
              <span className="text-xs font-bold text-green-700 bg-green-100/80 px-2 py-0.5 rounded tabular-nums">
                {Math.round(projectedProgress)}%
              </span>
            </div>

            {/* Dual-segment bar showing current + live preview addition */}
            <div className="h-3 w-full bg-gray-200/80 rounded-full overflow-hidden flex">
              <div
                className="h-full bg-green-600 transition-all duration-500"
                style={{ width: `${currentProgress}%` }}
              />
              {addedProgress > 0 && (
                <div
                  className="h-full bg-emerald-400 transition-all duration-300"
                  style={{ width: `${addedProgress}%` }}
                />
              )}
            </div>

            {isValidAmount && !isClosed ? (
              <p className="text-xs font-medium text-green-700 mt-2.5">
                Your ₹{numericAmount.toLocaleString("en-IN")} pledge adds to the
                current ₹{raised.toLocaleString("en-IN")} raised ({roundedProgress}%
                → {Math.round(projectedProgress)}%).
              </p>
            ) : (
              <div className="flex items-center justify-between text-xs text-gray-500 mt-3">
                <span className="tabular-nums">
                  {supporterCount}{" "}
                  {supporterCount === 1 ? "backer" : "backers"}
                </span>
                {campaign.deadline && (
                  <span>
                    Target:{" "}
                    {new Date(campaign.deadline).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Right Column: Clean Interactive Checkout Form */}
      <section className="lg:col-span-6 bg-white px-4 sm:px-10 lg:px-12 xl:px-16 py-8 lg:py-12 flex items-center">
        <div className="max-w-xl w-full mx-auto lg:mx-0 animate-fade-in-up anim-delay-100">
          <div className="mb-7">
            <div className="flex items-center gap-2.5 mb-2">
              <span className="h-0.5 w-6 bg-green-600 rounded-full" />
              <span className="text-xs font-bold uppercase tracking-widest text-green-700">
                Secure Pledge
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-950">
              Choose your contribution
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              Payments are processed in INR via Razorpay and verified
              server-side.
            </p>
          </div>

          {!user && (
            <div className="mb-6 p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm text-amber-900">
                Sign in to complete your pledge and receive a PDF invoice.
              </p>
              <Link
                to="/login"
                className="px-4 py-2 rounded-lg bg-green-600 text-white text-sm font-semibold hover:bg-green-700 whitespace-nowrap text-center transition-colors"
              >
                Sign In
              </Link>
            </div>
          )}

          {isClosed && (
            <div className="mb-6 p-4 rounded-xl bg-gray-100 border border-gray-200 text-sm text-gray-700">
              This campaign has ended and is no longer accepting contributions.
            </div>
          )}

          <div className="space-y-6">
            {/* Optional Reward Tier Selector */}
            {tiers.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="block text-sm font-semibold text-gray-800">
                    Reward tier{" "}
                    <span className="font-normal text-gray-400">(optional)</span>
                  </span>
                  {selectedTier && (
                    <button
                      type="button"
                      onClick={() => setSelectedTierId("")}
                      className="text-xs font-medium text-gray-500 hover:text-gray-900 cursor-pointer"
                    >
                      Clear selection
                    </button>
                  )}
                </div>
                <div className="space-y-2">
                  {tiers.map((tier) => {
                    const claimed = Number(tier.claimedCount) || 0;
                    const cap =
                      tier.maxBackers !== null && tier.maxBackers !== undefined
                        ? Number(tier.maxBackers)
                        : null;
                    const remaining =
                      cap !== null ? Math.max(cap - claimed, 0) : null;
                    const soldOut = remaining === 0;
                    const active = String(selectedTierId) === String(tier._id);
                    return (
                      <button
                        key={tier._id}
                        type="button"
                        disabled={isClosed || soldOut}
                        onClick={() => {
                          setSelectedTierId(active ? "" : tier._id);
                          if (!active && Number(amount) < Number(tier.amount)) {
                            setAmount(String(tier.amount));
                          }
                          setHasAttempted(true);
                          setFeedback({ type: "", text: "" });
                        }}
                        className={`w-full text-left p-3.5 rounded-xl border transition-colors ${
                          active
                            ? "border-green-500 bg-green-50/70"
                            : "border-gray-200 bg-gray-50/50 hover:border-green-300"
                        } disabled:opacity-55 disabled:cursor-not-allowed`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-gray-950">
                            {tier.title}
                          </span>
                          <span className="text-xs font-extrabold text-green-700 tabular-nums">
                            ₹{Number(tier.amount).toLocaleString("en-IN")}+
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-1">
                          <span className="text-xs text-gray-600 line-clamp-1">
                            {tier.description || "Includes tier rewards"}
                          </span>
                          <span className="text-[11px] font-medium text-gray-500 shrink-0">
                            {soldOut
                              ? "Sold out"
                              : cap !== null
                              ? `${remaining} left`
                              : "Available"}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Amount Selector */}
            <div>
              <label
                htmlFor="support-amount"
                className="block text-sm font-semibold text-gray-800 mb-2.5"
              >
                Select an amount
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-3">
                {PRESET_AMOUNTS.map((preset) => {
                  const active = Number(amount) === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      disabled={isClosed}
                      onClick={() => {
                        setAmount(String(preset));
                        setHasAttempted(true);
                        setFeedback({ type: "", text: "" });
                      }}
                      className={`py-2.5 rounded-xl text-sm font-bold tabular-nums border transition-all duration-200 active:scale-[0.98] ${
                        active
                          ? "bg-green-600 text-white border-green-600 shadow-sm"
                          : "bg-gray-50 text-gray-800 border-gray-200 hover:border-green-300 hover:bg-green-50/40"
                      }`}
                    >
                      ₹{preset.toLocaleString("en-IN")}
                    </button>
                  );
                })}
              </div>

              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl font-bold text-gray-400 pointer-events-none">
                  ₹
                </span>
                <input
                  id="support-amount"
                  type="number"
                  min="1"
                  step="1"
                  disabled={isClosed}
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    setHasAttempted(true);
                    setFeedback({ type: "", text: "" });
                  }}
                  placeholder="Enter custom amount"
                  className="w-full pl-10 pr-4 py-3.5 rounded-xl border border-gray-300 bg-gray-50/50 text-xl font-extrabold text-gray-950 placeholder-gray-400 placeholder:font-normal placeholder:text-base tabular-nums focus:bg-white focus:border-green-600 focus:ring-1 focus:ring-green-600 transition-colors"
                  required
                />
              </div>
              {hasAttempted && amount !== "" && !isValidAmount && (
                <p className="mt-1.5 text-xs font-medium text-red-600">
                  {selectedTierSoldOut
                    ? "This reward tier is sold out. Please clear your selection or choose another tier."
                    : `Please enter an amount of at least ₹${minRequiredAmount.toLocaleString("en-IN")}.`}
                </p>
              )}
            </div>

            {/* Encouragement Note */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="support-message"
                  className="block text-sm font-semibold text-gray-800"
                >
                  Note of support{" "}
                  <span className="font-normal text-gray-400">(optional)</span>
                </label>
                <span className="text-xs text-gray-400 tabular-nums">
                  {message.length}/{MAX_MESSAGE_LENGTH}
                </span>
              </div>
              <textarea
                id="support-message"
                disabled={isClosed}
                maxLength={MAX_MESSAGE_LENGTH}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share a quick word of encouragement with the creator..."
                className="w-full px-4 py-3 rounded-xl border border-gray-300 bg-gray-50/50 text-sm text-gray-900 placeholder-gray-400 resize-none focus:bg-white focus:border-green-600 focus:ring-1 focus:ring-green-600 transition-colors"
                rows="3"
              />
            </div>

            {/* Inline Pledge Summary */}
            <div className="pt-4 border-t border-gray-200 space-y-2 text-sm">
              <div className="flex items-center justify-between text-gray-600">
                <span>Pledge amount</span>
                <span className="font-semibold text-gray-900 tabular-nums">
                  ₹{isValidAmount ? numericAmount.toLocaleString("en-IN") : "0"}
                </span>
              </div>
              <div className="flex items-center justify-between text-gray-600">
                <span>Receipt</span>
                <span className="text-gray-800 font-medium">
                  Instant PDF invoice
                </span>
              </div>
              <div className="flex items-center justify-between pt-2.5 border-t border-gray-100">
                <span className="font-bold text-gray-950">Total due</span>
                <span className="text-lg font-extrabold text-gray-950 tabular-nums">
                  ₹{isValidAmount ? numericAmount.toLocaleString("en-IN") : "0"}
                </span>
              </div>
            </div>

            {feedback.text && (
              <div
                className={`p-4 rounded-xl text-sm border ${
                  feedback.type === "success"
                    ? "bg-green-50 border-green-200 text-green-800"
                    : "bg-red-50 border-red-200 text-red-800"
                }`}
              >
                <p className="font-medium">{feedback.text}</p>
                {feedback.type === "success" && (
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs font-semibold">
                    {lastTxId && (
                      <button
                        type="button"
                        disabled={downloadingReceipt}
                        onClick={handleDownloadLastReceipt}
                        className="px-3.5 py-1.5 rounded-lg bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white transition-colors"
                      >
                        {downloadingReceipt
                          ? "Preparing PDF..."
                          : "Download PDF Receipt"}
                      </button>
                    )}
                    <Link to="/dashboard" className="text-green-700 underline">
                      View in Dashboard
                    </Link>
                    <Link
                      to={`/campaign/${campaign._id}`}
                      className="text-gray-700 underline"
                    >
                      Return to Campaign
                    </Link>
                  </div>
                )}
              </div>
            )}

            {/* Pay CTA */}
            <div>
              {user && !isClosed && isValidAmount ? (
                <RazorpayCheckout
                  amount={numericAmount}
                  campaignId={id}
                  message={message}
                  tierId={selectedTier?._id || undefined}
                  onError={(errMsg) => {
                    setFeedback(
                      errMsg
                        ? { type: "error", text: errMsg }
                        : { type: "", text: "" }
                    );
                    if (errMsg) toast.error(errMsg);
                  }}
                  onSuccess={(result) => {
                    const txId = result?.transaction?._id || "";
                    setLastTxId(txId);
                    setAmount("");
                    setMessage("");
                    setSelectedTierId("");
                    setHasAttempted(false);
                    setFeedback({
                      type: "success",
                      text: "Contribution verified and recorded. Thank you for supporting this campaign.",
                    });
                    toast.success("Contribution verified! Thank you for your support.");
                    fetchCampaign();
                  }}
                />
              ) : (
                <button
                  type="button"
                  disabled
                  className="w-full py-3.5 px-6 rounded-xl bg-gray-200 text-gray-500 text-sm font-semibold cursor-not-allowed"
                >
                  {!user
                    ? "Sign in to Contribute"
                    : isClosed
                    ? "Campaign Closed"
                    : "Enter an amount to continue"}
                </button>
              )}

              <p className="text-xs text-center text-gray-400 mt-3">
                Secured by Razorpay · Verified automatically before recording
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
