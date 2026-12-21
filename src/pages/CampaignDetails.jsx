import { useEffect, useState } from "react";
import { useParams, Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import axios from "../utils/axiosInstance";
import { setUser } from "../redux/slices/authSlice";
import PageNav from "../components/PageNav";
import PageSkeleton from "../components/PageSkeleton";
import { useToast } from "../context/ToastContext";

function getDaysRemaining(deadline) {
  if (!deadline) return null;
  const diff = new Date(deadline).getTime() - Date.now();
  if (Number.isNaN(diff)) return null;
  if (diff <= 0) return 0;
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export default function CampaignDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const toast = useToast();
  const user = useSelector((state) => state.auth.user);

  const originFrom = location.state?.from;
  const backTo =
    typeof originFrom?.to === "string" && originFrom.to.startsWith("/")
      ? originFrom.to
      : "/explore";

  const [campaign, setCampaign] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [updates, setUpdates] = useState([]);
  const [messages, setMessages] = useState([]);
  const [activeTab, setActiveTab] = useState("about");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [imgFailed, setImgFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savingBookmark, setSavingBookmark] = useState(false);

  // Post milestone update state (owner/admin only)
  const [updateForm, setUpdateForm] = useState({ title: "", body: "" });
  const [postingUpdate, setPostingUpdate] = useState(false);
  const [updateFeedback, setUpdateFeedback] = useState({ type: "", text: "" });

  // Discussion comment state (authenticated users)
  const [commentText, setCommentText] = useState("");
  const [postingComment, setPostingComment] = useState(false);
  const [commentError, setCommentError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setImgFailed(false);

    const fetchDetails = async () => {
      try {
        const [campRes, txRes, updRes, msgRes] = await Promise.all([
          axios.get(`/campaigns/${id}`, { signal: controller.signal }),
          axios
            .get(`/campaigns/${id}/transactions`, { signal: controller.signal })
            .catch(() => ({ data: [] })),
          axios
            .get(`/campaigns/${id}/updates`, { signal: controller.signal })
            .catch(() => ({ data: [] })),
          axios
            .get(`/campaigns/${id}/messages`, { signal: controller.signal })
            .catch(() => ({ data: [] })),
        ]);

        if (campRes.data && campRes.data._id) {
          setCampaign(campRes.data);
          setTransactions(Array.isArray(txRes.data) ? txRes.data : []);
          setUpdates(Array.isArray(updRes.data) ? updRes.data : []);
          setMessages(Array.isArray(msgRes.data) ? msgRes.data : []);
        } else {
          setCampaign(null);
        }
      } catch (err) {
        if (err?.name === "CanceledError" || err?.code === "ERR_CANCELED") {
          return;
        }
        console.error("Failed to fetch campaign:", err.message);
        if (err.response?.status === 404 || err.response?.status === 400) {
          setCampaign(null);
        } else {
          setError("Unable to load campaign details right now.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchDetails();
    return () => controller.abort();
  }, [id]);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      toast.success("Campaign link copied to clipboard.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Unable to copy link in this browser.");
    }
  };

  const handleToggleBookmark = async () => {
    if (!user) {
      navigate("/login");
      return;
    }
    if (savingBookmark) return;
    setSavingBookmark(true);
    try {
      const res = await axios.post(`/campaigns/${id}/save`);
      const nextSaved = res.data.savedCampaigns || [];
      dispatch(
        setUser({
          ...user,
          savedCampaigns: nextSaved,
        })
      );
      toast.success(
        res.data.saved
          ? "Saved to your bookmarks."
          : "Removed from saved campaigns."
      );
    } catch (err) {
      console.warn("Bookmark error:", err.message);
      toast.error(err.response?.data?.message || "Failed to update bookmark.");
    } finally {
      setSavingBookmark(false);
    }
  };

  const handlePostUpdate = async (e) => {
    e.preventDefault();
    if (postingUpdate) return;
    setUpdateFeedback({ type: "", text: "" });
    if (!updateForm.title.trim() || !updateForm.body.trim()) {
      setUpdateFeedback({
        type: "error",
        text: "Both title and update details are required.",
      });
      return;
    }
    setPostingUpdate(true);
    try {
      const res = await axios.post(`/campaigns/${id}/updates`, {
        title: updateForm.title.trim(),
        body: updateForm.body.trim(),
      });
      if (res.data?.update) {
        setUpdates((prev) => [res.data.update, ...prev]);
      }
      setUpdateForm({ title: "", body: "" });
      setUpdateFeedback({
        type: "success",
        text: "Milestone update published and supporters notified.",
      });
    } catch (err) {
      setUpdateFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to post update.",
      });
    } finally {
      setPostingUpdate(false);
    }
  };

  const handleDeleteUpdate = async (updateId) => {
    try {
      await axios.delete(`/campaigns/${id}/updates/${updateId}`);
      setUpdates((prev) => prev.filter((u) => u._id !== updateId));
    } catch (err) {
      setUpdateFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to delete update.",
      });
    }
  };

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (postingComment) return;
    setCommentError("");
    if (!commentText.trim()) return;

    setPostingComment(true);
    try {
      const res = await axios.post(`/campaigns/${id}/messages`, {
        content: commentText.trim(),
      });
      if (res.data?.comment) {
        setMessages((prev) => [res.data.comment, ...prev]);
      }
      setCommentText("");
    } catch (err) {
      setCommentError(
        err.response?.data?.message || "Failed to post comment."
      );
    } finally {
      setPostingComment(false);
    }
  };

  const handleDeleteComment = async (messageId) => {
    try {
      await axios.delete(`/campaigns/${id}/messages/${messageId}`);
      setMessages((prev) => prev.filter((m) => m._id !== messageId));
    } catch (err) {
      setCommentError(
        err.response?.data?.message || "Failed to delete comment."
      );
    }
  };

  if (loading) {
    return <PageSkeleton variant="detail" />;
  }

  if (error) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="p-6 rounded-2xl border border-red-200 bg-red-50">
          <p className="text-sm font-medium text-red-800 mb-4">{error}</p>
          <Link
            to="/explore"
            className="inline-block px-4 py-2 rounded-lg bg-white border border-red-200 text-sm font-medium text-red-700 hover:bg-red-50"
          >
            Back to Explore
          </Link>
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
          This campaign may have been removed or the link is invalid.
        </p>
        <Link
          to="/explore"
          className="inline-block px-5 py-2.5 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 transition-colors"
        >
          Browse All Campaigns
        </Link>
      </div>
    );
  }

  const raised = Number(campaign.raisedAmount) || 0;
  const goal = Number(campaign.goalAmount) || 0;
  const progress =
    goal > 0 ? Math.min(Math.round((raised / goal) * 100), 100) : 0;
  const daysLeft = getDaysRemaining(campaign.deadline);
  const isClosed = campaign.status !== "active" || daysLeft === 0;
  const supporterCount = Array.isArray(campaign.supporters)
    ? campaign.supporters.length
    : 0;

  const ownerId =
    typeof campaign.owner === "object" ? campaign.owner?._id : campaign.owner;
  const canEdit =
    Boolean(user?._id) &&
    (String(ownerId) === String(user._id) || user.role === "admin");

  const isSaved =
    Array.isArray(user?.savedCampaigns) &&
    user.savedCampaigns.map(String).includes(String(campaign._id));

  return (
    <div className="bg-gray-50 min-h-screen pt-4 sm:pt-5 pb-10 sm:pb-12">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 animate-fade-in-up">
        <PageNav
          backTo={backTo}
          backLabel="Explore"
          items={[
            { label: "Home", to: "/" },
            { label: "Explore", to: "/explore" },
            {
              label: campaign.category || "Campaign",
              to: `/explore?category=${encodeURIComponent(campaign.category || "Other")}`,
            },
            { label: campaign.title },
          ]}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Column */}
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
              <div className="aspect-[16/9] w-full bg-gray-100">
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
              </div>

              <div className="p-6 sm:p-8 pb-0">
                <div className="flex flex-wrap items-center gap-2.5 mb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-green-700 bg-green-50 px-2.5 py-1 rounded-md">
                    {campaign.category || "General"}
                  </span>
                  <span
                    className={`text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-md ${
                      isClosed
                        ? "bg-gray-100 text-gray-700"
                        : "bg-emerald-50 text-emerald-700"
                    }`}
                  >
                    {isClosed && campaign.status === "active"
                      ? "Deadline Passed"
                      : campaign.status}
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 mb-3">
                  {campaign.title}
                </h1>

                <p className="text-sm text-gray-600 mb-6">
                  Created by{" "}
                  {ownerId ? (
                    <Link
                      to={`/creator/${ownerId}`}
                      className="font-semibold text-gray-950 hover:text-green-700 hover:underline"
                    >
                      {campaign.owner?.username || "Campaign Creator"}
                    </Link>
                  ) : (
                    <span className="font-semibold text-gray-950">
                      {campaign.owner?.username || "Campaign Creator"}
                    </span>
                  )}
                </p>

                {/* Tabs */}
                <div
                  role="tablist"
                  className="flex items-center gap-4 sm:gap-6 border-t border-gray-100 pt-2 overflow-x-auto no-scrollbar"
                >
                  {[
                    { id: "about", label: "About" },
                    { id: "updates", label: `Updates (${updates.length})` },
                    { id: "discussion", label: `Discussion (${messages.length})` },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={activeTab === tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
                        activeTab === tab.id
                          ? "border-green-600 text-green-700"
                          : "border-transparent text-gray-500 hover:text-gray-900"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tab Content */}
              <div className="p-4 sm:p-8 border-t border-gray-100">
                {activeTab === "about" && (
                  <div className="space-y-8">
                    <div>
                      <h2 className="text-lg font-bold text-gray-950 mb-3">
                        About This Campaign
                      </h2>
                      <p className="text-gray-700 leading-relaxed whitespace-pre-line">
                        {campaign.description}
                      </p>
                    </div>

                    {Array.isArray(campaign.milestones) &&
                      campaign.milestones.length > 0 && (
                        <div className="pt-6 border-t border-gray-100">
                          <h3 className="text-base font-bold text-gray-950 mb-4">
                            Funding Milestones
                          </h3>
                          <ol className="space-y-3">
                            {[...campaign.milestones]
                              .sort(
                                (a, b) =>
                                  (Number(a.targetAmount) || 0) -
                                  (Number(b.targetAmount) || 0)
                              )
                              .map((m, idx) => {
                                const target = Number(m.targetAmount) || 0;
                                const funded = target > 0 && raised >= target;
                                const done = Boolean(m.completed);
                                return (
                                  <li
                                    key={m._id || idx}
                                    className={`p-4 rounded-xl border flex items-start gap-3.5 ${
                                      done || funded
                                        ? "bg-green-50/60 border-green-200"
                                        : "bg-gray-50/70 border-gray-200"
                                    }`}
                                  >
                                    <span
                                      aria-hidden="true"
                                      className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${
                                        done || funded
                                          ? "bg-green-600 text-white"
                                          : "bg-white border border-gray-300 text-gray-500"
                                      }`}
                                    >
                                      {done || funded ? "✓" : idx + 1}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <p className="text-sm font-bold text-gray-950">
                                          {m.title}
                                        </p>
                                        <span className="text-xs font-semibold tabular-nums text-green-700">
                                          ₹{target.toLocaleString("en-IN")}
                                        </span>
                                      </div>
                                      {m.description && (
                                        <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                                          {m.description}
                                        </p>
                                      )}
                                      <p className="text-[11px] font-medium mt-1.5 text-gray-500">
                                        {done
                                          ? `Completed${
                                              m.completedAt
                                                ? ` · ${new Date(
                                                    m.completedAt
                                                  ).toLocaleDateString("en-IN", {
                                                    day: "numeric",
                                                    month: "short",
                                                    year: "numeric",
                                                  })}`
                                                : ""
                                            }`
                                          : funded
                                          ? "Funding target reached"
                                          : `${Math.round(
                                              Math.min(
                                                (raised / Math.max(target, 1)) *
                                                  100,
                                                100
                                              )
                                            )}% funded toward milestone`}
                                      </p>
                                    </div>
                                  </li>
                                );
                              })}
                          </ol>
                        </div>
                      )}
                  </div>
                )}

                {activeTab === "updates" && (
                  <div className="space-y-6">
                    {canEdit && (
                      <form
                        onSubmit={handlePostUpdate}
                        className="p-5 rounded-xl bg-gray-50 border border-gray-200 space-y-3"
                      >
                        <h3 className="text-sm font-bold text-gray-950">
                          Post a Milestone Update
                        </h3>
                        <p className="text-xs text-gray-600">
                          All backers who supported this campaign will receive a
                          notification.
                        </p>
                        <input
                          type="text"
                          value={updateForm.title}
                          onChange={(e) =>
                            setUpdateForm((p) => ({ ...p, title: e.target.value }))
                          }
                          maxLength={140}
                          placeholder="Update headline (e.g., First batch delivered)"
                          className="w-full px-3.5 py-2 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 focus:border-green-600 focus:ring-1 focus:ring-green-600"
                          required
                        />
                        <textarea
                          rows="3"
                          value={updateForm.body}
                          onChange={(e) =>
                            setUpdateForm((p) => ({ ...p, body: e.target.value }))
                          }
                          maxLength={2500}
                          placeholder="Share progress details with your supporters..."
                          className="w-full px-3.5 py-2 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 resize-y focus:border-green-600 focus:ring-1 focus:ring-green-600"
                          required
                        />
                        {updateFeedback.text && (
                          <p
                            className={`text-xs font-medium ${
                              updateFeedback.type === "success"
                                ? "text-green-700"
                                : "text-red-600"
                            }`}
                          >
                            {updateFeedback.text}
                          </p>
                        )}
                        <button
                          type="submit"
                          disabled={postingUpdate}
                          className="px-4 py-2 rounded-lg bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white text-xs font-semibold"
                        >
                          {postingUpdate ? "Posting..." : "Publish Update"}
                        </button>
                      </form>
                    )}

                    {updates.length === 0 ? (
                      <p className="text-sm text-gray-500 py-4">
                        No milestone updates have been posted yet.
                      </p>
                    ) : (
                      <ul className="space-y-4">
                        {updates.map((upd) => (
                          <li
                            key={upd._id}
                            className="p-5 rounded-xl border border-gray-200 bg-white"
                          >
                            <div className="flex items-start justify-between gap-3 mb-2">
                              <div>
                                <h3 className="text-base font-bold text-gray-950">
                                  {upd.title}
                                </h3>
                                <p className="text-xs text-gray-500 mt-0.5">
                                  {upd.author?.username || "Creator"} ·{" "}
                                  {new Date(upd.createdAt).toLocaleDateString(
                                    "en-IN",
                                    {
                                      day: "numeric",
                                      month: "short",
                                      year: "numeric",
                                    }
                                  )}
                                </p>
                              </div>
                              {canEdit && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteUpdate(upd._id)}
                                  className="text-xs font-medium text-red-600 hover:underline shrink-0"
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                            <p className="text-sm text-gray-700 whitespace-pre-line leading-relaxed">
                              {upd.body}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                {activeTab === "discussion" && (
                  <div className="space-y-6">
                    {user ? (
                      <form onSubmit={handlePostComment} className="space-y-3">
                        <textarea
                          rows="3"
                          maxLength={1000}
                          value={commentText}
                          onChange={(e) => setCommentText(e.target.value)}
                          placeholder="Ask a question or leave a comment for the creator..."
                          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 bg-gray-50/50 text-sm text-gray-900 resize-none focus:bg-white focus:border-green-600 focus:ring-1 focus:ring-green-600"
                          required
                        />
                        {commentError && (
                          <p className="text-xs text-red-600 font-medium">
                            {commentError}
                          </p>
                        )}
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-gray-400 tabular-nums">
                            {commentText.length}/1000
                          </span>
                          <button
                            type="submit"
                            disabled={postingComment || !commentText.trim()}
                            className="px-4 py-2 rounded-lg bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white text-xs font-semibold"
                          >
                            {postingComment ? "Posting..." : "Post Comment"}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-between gap-3">
                        <p className="text-sm text-gray-600">
                          Sign in to ask a question or join the discussion.
                        </p>
                        <Link
                          to="/login"
                          className="px-4 py-1.5 rounded-lg bg-green-600 text-white text-xs font-semibold hover:bg-green-700 whitespace-nowrap"
                        >
                          Sign In
                        </Link>
                      </div>
                    )}

                    {messages.length === 0 ? (
                      <p className="text-sm text-gray-500 py-4">
                        No comments yet. Start the conversation!
                      </p>
                    ) : (
                      <ul className="divide-y divide-gray-100">
                        {messages.map((msg) => {
                          const canDel =
                            user?._id &&
                            (String(msg.sender?._id) === String(user._id) ||
                              canEdit);
                          const isCreatorAuthor =
                            ownerId &&
                            String(msg.sender?._id) === String(ownerId);

                          return (
                            <li key={msg._id} className="py-4">
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex items-start gap-3 min-w-0">
                                  {msg.sender?.avatar ? (
                                    <img
                                      src={msg.sender.avatar}
                                      alt={msg.sender.username || "User"}
                                      className="w-8 h-8 rounded-full object-cover border border-gray-200 shrink-0"
                                    />
                                  ) : (
                                    <span className="w-8 h-8 rounded-full bg-gray-100 border border-gray-200 text-xs font-bold text-gray-700 flex items-center justify-center uppercase shrink-0">
                                      {msg.sender?.username?.charAt(0) || "U"}
                                    </span>
                                  )}
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="text-sm font-semibold text-gray-950">
                                        {msg.sender?.username || "User"}
                                      </span>
                                      {isCreatorAuthor && (
                                        <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-green-50 text-green-700 border border-green-200">
                                          Creator
                                        </span>
                                      )}
                                      <span className="text-xs text-gray-400">
                                        {new Date(
                                          msg.createdAt
                                        ).toLocaleDateString("en-IN", {
                                          day: "numeric",
                                          month: "short",
                                          year: "numeric",
                                        })}
                                      </span>
                                    </div>
                                    <p className="text-sm text-gray-700 mt-1 whitespace-pre-line break-words">
                                      {msg.content}
                                    </p>
                                  </div>
                                </div>
                                {canDel && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteComment(msg._id)}
                                    className="text-xs font-medium text-red-600 hover:underline shrink-0"
                                  >
                                    Delete
                                  </button>
                                )}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Recent Backers */}
            <div className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-gray-950">
                  Recent Contributions
                </h2>
                <span className="text-xs font-medium text-gray-500">
                  {transactions.length}{" "}
                  {transactions.length === 1 ? "record" : "records"}
                </span>
              </div>

              {transactions.length === 0 ? (
                <p className="text-sm text-gray-500 py-4">
                  No contributions recorded yet.
                </p>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {transactions.slice(0, 10).map((tx, idx) => (
                    <li
                      key={tx._id || idx}
                      className="py-3.5 flex items-start justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900">
                          {tx.provider || "Supporter"}
                        </p>
                        {tx.message && (
                          <p className="text-sm text-gray-600 mt-0.5 break-words">
                            &ldquo;{tx.message}&rdquo;
                          </p>
                        )}
                        {tx.createdAt && (
                          <p className="text-xs text-gray-400 mt-1">
                            {new Date(tx.createdAt).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </p>
                        )}
                      </div>
                      <span className="text-sm font-bold text-green-700 whitespace-nowrap tabular-nums">
                        ₹{Number(tx.amount || 0).toLocaleString("en-IN")}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Sticky Sidebar Summary + Optional Reward Tiers */}
          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
          <div className="bg-white border border-gray-200 rounded-2xl p-6 space-y-6">
            <div>
              <p className="text-3xl font-extrabold text-gray-950 tabular-nums">
                ₹{raised.toLocaleString("en-IN")}
              </p>
              <p className="text-sm text-gray-600 mt-1">
                raised of ₹{goal.toLocaleString("en-IN")} goal
              </p>

              <div className="h-2.5 w-full bg-gray-100 rounded-full overflow-hidden mt-4">
                <div
                  className="h-full bg-green-600 rounded-full transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <div className="grid grid-cols-3 gap-2 pt-4 mt-4 border-t border-gray-100 text-center">
                <div>
                  <p className="text-lg font-extrabold text-gray-950 tabular-nums">
                    {progress}%
                  </p>
                  <p className="text-xs text-gray-500">Funded</p>
                </div>
                <div>
                  <p className="text-lg font-extrabold text-gray-950 tabular-nums">
                    {supporterCount}
                  </p>
                  <p className="text-xs text-gray-500">
                    {supporterCount === 1 ? "Backer" : "Backers"}
                  </p>
                </div>
                <div>
                  <p className="text-lg font-extrabold text-gray-950 tabular-nums">
                    {daysLeft !== null ? daysLeft : "—"}
                  </p>
                  <p className="text-xs text-gray-500">Days Left</p>
                </div>
              </div>
            </div>

            <div className="text-xs text-gray-600 bg-gray-50 rounded-xl p-3.5 border border-gray-100">
              Target deadline:{" "}
              <span className="font-semibold text-gray-800">
                {new Date(campaign.deadline).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </span>
            </div>

            <div className="space-y-2.5">
              {isClosed ? (
                <button
                  type="button"
                  disabled
                  className="w-full py-3 rounded-xl bg-gray-200 text-gray-600 text-sm font-semibold cursor-not-allowed"
                >
                  Campaign Closed for Contributions
                </button>
              ) : (
                <Link
                  to={`/support/${campaign._id}`}
                  className="block w-full text-center py-3 rounded-xl bg-green-600 hover:bg-green-700 text-white text-sm font-semibold transition-colors"
                >
                  Support This Campaign
                </Link>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleToggleBookmark}
                  disabled={savingBookmark}
                  className={`py-2.5 rounded-xl border text-sm font-medium transition-colors ${
                    isSaved
                      ? "border-green-300 bg-green-50 text-green-800"
                      : "border-gray-300 bg-white hover:bg-gray-50 text-gray-700"
                  }`}
                >
                  {isSaved ? "Saved" : "Save"}
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  className="py-2.5 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 text-sm font-medium transition-colors"
                >
                  {copied ? "Copied!" : "Share"}
                </button>
              </div>

              {canEdit && (
                <Link
                  to={`/campaign/${campaign._id}/edit`}
                  state={{
                    from: { to: `/campaign/${campaign._id}`, label: "Campaign" },
                  }}
                  className="block w-full text-center py-2.5 rounded-xl border border-gray-300 bg-gray-50 hover:bg-gray-100 text-gray-800 text-sm font-semibold transition-colors"
                >
                  Edit Campaign
                </Link>
              )}
            </div>
          </div>

          {Array.isArray(campaign.rewardTiers) &&
            campaign.rewardTiers.length > 0 && (
              <div className="space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 px-1">
                  Reward Tiers
                </h2>
                {campaign.rewardTiers.map((tier) => {
                  const claimed = Number(tier.claimedCount) || 0;
                  const cap =
                    tier.maxBackers !== null && tier.maxBackers !== undefined
                      ? Number(tier.maxBackers)
                      : null;
                  const remaining = cap !== null ? Math.max(cap - claimed, 0) : null;
                  const soldOut = remaining === 0;
                  return (
                    <div
                      key={tier._id}
                      className="bg-white border border-gray-200 rounded-2xl p-5 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-bold text-gray-950">
                          {tier.title}
                        </h3>
                        <span className="text-sm font-extrabold text-green-700 tabular-nums shrink-0">
                          ₹{Number(tier.amount).toLocaleString("en-IN")}+
                        </span>
                      </div>
                      {tier.description && (
                        <p className="text-xs text-gray-600 leading-relaxed">
                          {tier.description}
                        </p>
                      )}
                      {Array.isArray(tier.perks) && tier.perks.length > 0 && (
                        <ul className="space-y-1 text-xs text-gray-700">
                          {tier.perks.map((perk, pIdx) => (
                            <li key={pIdx} className="flex items-start gap-2">
                              <span className="text-green-600 font-bold">•</span>
                              <span>{perk}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      <div className="pt-2 border-t border-gray-100 flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-gray-500">
                          {cap === null
                            ? `${claimed} claimed`
                            : soldOut
                            ? "Sold out"
                            : `${remaining} of ${cap} left`}
                        </span>
                        {!isClosed && !soldOut ? (
                          <Link
                            to={`/support/${campaign._id}?tier=${tier._id}&amount=${tier.amount}`}
                            className="px-3 py-1.5 rounded-lg bg-green-50 hover:bg-green-100 border border-green-200 text-xs font-semibold text-green-800 transition-colors"
                          >
                            Select Tier →
                          </Link>
                        ) : (
                          <span className="text-[11px] font-semibold text-gray-400">
                            {isClosed ? "Closed" : "Unavailable"}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
