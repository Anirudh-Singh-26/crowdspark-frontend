import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import axios from "../utils/axiosInstance";
import PageHeader from "../components/PageHeader";
import PageSkeleton from "../components/PageSkeleton";
import CampaignExtrasEditor from "../components/CampaignExtrasEditor";
import { useToast } from "../context/ToastContext";

const CATEGORIES = [
  "Health",
  "Education",
  "Environment",
  "Technology",
  "Community",
  "Arts",
  "Other",
];

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export default function EditCampaign() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const user = useSelector((state) => state.auth.user);

  const [form, setForm] = useState({
    title: "",
    description: "",
    goalAmount: "",
    deadline: "",
    category: "Education",
    image: "",
    status: "active",
    imageFile: null,
  });
  const [raisedAmount, setRaisedAmount] = useState(0);
  const [rewardTiers, setRewardTiers] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [filePreviewUrl, setFilePreviewUrl] = useState("");
  const [useFileUpload, setUseFileUpload] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const fetchCampaign = async () => {
      setLoading(true);
      setLoadError("");
      setForbidden(false);
      try {
        const res = await axios.get(`/campaigns/${id}`);
        const camp = res.data;
        const ownerId =
          typeof camp.owner === "object" ? camp.owner?._id : camp.owner;
        const isOwner = user?._id && String(ownerId) === String(user._id);
        const isAdmin = user?.role === "admin";

        if (!isOwner && !isAdmin) {
          setForbidden(true);
          return;
        }

        const formattedDeadline = camp.deadline
          ? new Date(camp.deadline).toISOString().split("T")[0]
          : "";

        setForm({
          title: camp.title || "",
          description: camp.description || "",
          goalAmount: String(camp.goalAmount ?? ""),
          deadline: formattedDeadline,
          category: camp.category || "Education",
          image: camp.image || "",
          status: camp.status || "active",
          imageFile: null,
        });
        setRaisedAmount(Number(camp.raisedAmount) || 0);
        setRewardTiers(
          Array.isArray(camp.rewardTiers)
            ? camp.rewardTiers.map((t) => ({
                _id: t._id,
                title: t.title || "",
                amount: String(t.amount ?? ""),
                maxBackers:
                  t.maxBackers === null || t.maxBackers === undefined
                    ? ""
                    : String(t.maxBackers),
                description: t.description || "",
                perksText: Array.isArray(t.perks) ? t.perks.join("\n") : "",
                claimedCount: Number(t.claimedCount) || 0,
              }))
            : []
        );
        setMilestones(
          Array.isArray(camp.milestones)
            ? camp.milestones.map((m) => ({
                _id: m._id,
                title: m.title || "",
                targetAmount: String(m.targetAmount ?? ""),
                description: m.description || "",
                completed: Boolean(m.completed),
              }))
            : []
        );
      } catch (err) {
        setLoadError(
          err.response?.data?.message || "Failed to load campaign details."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchCampaign();
  }, [id, user?._id, user?.role]);

  useEffect(() => {
    if (!form.imageFile) {
      setFilePreviewUrl("");
      return;
    }
    const url = URL.createObjectURL(form.imageFile);
    setFilePreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [form.imageFile]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape" && showDeleteModal && !isDeleting) {
        setShowDeleteModal(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [showDeleteModal, isDeleting]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    setError("");
    const file = e.target.files?.[0];
    if (!file) {
      setForm((prev) => ({ ...prev, imageFile: null }));
      return;
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      setError("Please select a JPEG, PNG, WEBP, or GIF image.");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError("Image file must be 5 MB or smaller.");
      e.target.value = "";
      return;
    }
    setForm((prev) => ({ ...prev, imageFile: file }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSaving) return;
    setError("");
    setSuccess("");

    if (Number(form.goalAmount) <= 0) {
      setError("Goal amount must be greater than ₹0.");
      return;
    }

    setIsSaving(true);
    try {
      let imageUrl = form.image.trim();
      if (useFileUpload && form.imageFile) {
        const imageData = new FormData();
        imageData.append("image", form.imageFile);
        const uploadRes = await axios.post("/upload", imageData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        imageUrl = uploadRes.data.imageUrl;
      }

      const res = await axios.patch(`/campaigns/${id}`, {
        title: form.title.trim(),
        description: form.description.trim(),
        goalAmount: Number(form.goalAmount),
        deadline: form.deadline,
        category: form.category.trim(),
        image: imageUrl,
        status: form.status,
        rewardTiers: rewardTiers.map((t) => ({
          ...(t._id ? { _id: t._id } : {}),
          title: t.title.trim(),
          amount: Number(t.amount),
          description: t.description.trim(),
          perks: (t.perksText || "")
            .split("\n")
            .map((p) => p.trim())
            .filter(Boolean),
          maxBackers:
            t.maxBackers === "" || t.maxBackers === null
              ? null
              : Number(t.maxBackers),
        })),
        milestones: milestones.map((m) => ({
          ...(m._id ? { _id: m._id } : {}),
          title: m.title.trim(),
          targetAmount: Number(m.targetAmount),
          description: m.description.trim(),
          completed: Boolean(m.completed),
        })),
      });

      const updated = res.data?.campaign;
      if (updated) {
        setRewardTiers(
          Array.isArray(updated.rewardTiers)
            ? updated.rewardTiers.map((t) => ({
                _id: t._id,
                title: t.title || "",
                amount: String(t.amount ?? ""),
                maxBackers:
                  t.maxBackers === null || t.maxBackers === undefined
                    ? ""
                    : String(t.maxBackers),
                description: t.description || "",
                perksText: Array.isArray(t.perks) ? t.perks.join("\n") : "",
                claimedCount: Number(t.claimedCount) || 0,
              }))
            : []
        );
        setMilestones(
          Array.isArray(updated.milestones)
            ? updated.milestones.map((m) => ({
                _id: m._id,
                title: m.title || "",
                targetAmount: String(m.targetAmount ?? ""),
                description: m.description || "",
                completed: Boolean(m.completed),
              }))
            : []
        );
      }

      setForm((prev) => ({ ...prev, image: imageUrl, imageFile: null }));
      setUseFileUpload(false);
      setSuccess("Campaign changes saved.");
      toast.success("Campaign changes saved.");
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to update campaign.";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (isDeleting) return;
    setIsDeleting(true);
    setError("");
    try {
      await axios.delete(`/campaigns/${id}`);
      toast.success("Campaign deleted.");
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete campaign.");
      setShowDeleteModal(false);
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading) {
    return <PageSkeleton variant="form" />;
  }

  if (forbidden) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <h1 className="text-2xl font-extrabold text-gray-950 mb-2">
          Access restricted
        </h1>
        <p className="text-sm text-gray-600 mb-6">
          Only the campaign owner or an administrator can edit this campaign.
        </p>
        <Link
          to={`/campaign/${id}`}
          className="inline-block px-5 py-2.5 rounded-xl bg-green-600 text-white text-sm font-semibold hover:bg-green-700"
        >
          Back to Campaign
        </Link>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <div className="p-6 rounded-2xl border border-red-200 bg-red-50">
          <p className="text-sm font-medium text-red-800 mb-4">{loadError}</p>
          <Link
            to="/dashboard"
            className="inline-block px-4 py-2 rounded-lg bg-white border border-red-200 text-sm font-medium text-red-700 hover:bg-red-50"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const previewImage = useFileUpload ? filePreviewUrl : form.image.trim();
  const goalNum = Number(form.goalAmount) || 0;
  const pct =
    goalNum > 0 ? Math.min(Math.round((raisedAmount / goalNum) * 100), 100) : 0;

  const breadcrumbItems = [
    { label: "Home", to: "/" },
    { label: "Explore", to: "/explore" },
    { label: form.title || "Campaign", to: `/campaign/${id}` },
    { label: "Edit" },
  ];

  return (
    <div className="bg-gray-50 min-h-screen">
      <PageHeader
        navProps={{
          backTo: `/campaign/${id}`,
          backLabel: "Campaign",
          items: breadcrumbItems,
        }}
        kicker="Manage Campaign"
        title="Edit Campaign"
        description="Update campaign details, adjust the deadline, or change its funding status."
        actions={
          <Link
            to={`/campaign/${id}`}
            className="px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-sm font-medium text-gray-700 transition-colors"
          >
            View Live Page →
          </Link>
        }
      />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 py-7 sm:py-8 animate-fade-in-up">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-6">
            <form
              onSubmit={handleSubmit}
              className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 space-y-5"
            >
              <div>
                <label
                  htmlFor="edit-title"
                  className="block text-sm font-medium text-gray-800 mb-1.5"
                >
                  Campaign Title
                </label>
                <input
                  id="edit-title"
                  type="text"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  required
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 focus:border-green-600 focus:ring-1 focus:ring-green-600"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-desc"
                  className="block text-sm font-medium text-gray-800 mb-1.5"
                >
                  Description
                </label>
                <textarea
                  id="edit-desc"
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  required
                  rows="5"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 resize-y focus:border-green-600 focus:ring-1 focus:ring-green-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="edit-goal"
                    className="block text-sm font-medium text-gray-800 mb-1.5"
                  >
                    Goal Amount (₹)
                  </label>
                  <input
                    id="edit-goal"
                    type="number"
                    name="goalAmount"
                    min="1"
                    step="1"
                    value={form.goalAmount}
                    onChange={handleChange}
                    required
                    className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 focus:border-green-600 focus:ring-1 focus:ring-green-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-deadline"
                    className="block text-sm font-medium text-gray-800 mb-1.5"
                  >
                    Deadline
                  </label>
                  <input
                    id="edit-deadline"
                    type="date"
                    name="deadline"
                    value={form.deadline}
                    onChange={handleChange}
                    required
                    className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 focus:border-green-600 focus:ring-1 focus:ring-green-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-status"
                    className="block text-sm font-medium text-gray-800 mb-1.5"
                  >
                    Status
                  </label>
                  <select
                    id="edit-status"
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 focus:border-green-600 focus:ring-1 focus:ring-green-600"
                  >
                    <option value="active">Active</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="edit-category"
                  className="block text-sm font-medium text-gray-800 mb-1.5"
                >
                  Category
                </label>
                <select
                  id="edit-category"
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 focus:border-green-600 focus:ring-1 focus:ring-green-600"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  {!CATEGORIES.includes(form.category) && form.category && (
                    <option value={form.category}>{form.category}</option>
                  )}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="edit-image"
                    className="block text-sm font-medium text-gray-800"
                  >
                    Cover Image
                  </label>
                  <div className="inline-flex rounded-lg border border-gray-200 p-0.5 bg-gray-50 text-xs font-medium">
                    <button
                      type="button"
                      onClick={() => setUseFileUpload(false)}
                      className={`px-2.5 py-1 rounded-md transition-colors ${
                        !useFileUpload
                          ? "bg-white text-gray-900 shadow-sm"
                          : "text-gray-600 hover:text-gray-900"
                      }`}
                    >
                      Image URL
                    </button>
                    <button
                      type="button"
                      onClick={() => setUseFileUpload(true)}
                      className={`px-2.5 py-1 rounded-md transition-colors ${
                        useFileUpload
                          ? "bg-white text-gray-900 shadow-sm"
                          : "text-gray-600 hover:text-gray-900"
                      }`}
                    >
                      Upload File
                    </button>
                  </div>
                </div>

                {useFileUpload ? (
                  <input
                    id="edit-image"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleFileChange}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm text-gray-700 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-gray-200 file:bg-gray-50 file:text-xs file:font-medium file:text-gray-700 hover:file:bg-gray-100"
                  />
                ) : (
                  <input
                    id="edit-image"
                    type="url"
                    name="image"
                    value={form.image}
                    onChange={handleChange}
                    required
                    className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 focus:border-green-600 focus:ring-1 focus:ring-green-600"
                  />
                )}
              </div>

              <CampaignExtrasEditor
                rewardTiers={rewardTiers}
                onRewardTiersChange={setRewardTiers}
                milestones={milestones}
                onMilestonesChange={setMilestones}
                isEdit
              />

              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                  {error}
                </div>
              )}
              {success && (
                <div className="p-3 rounded-lg bg-green-50 border border-green-200 text-sm text-green-800">
                  {success}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2.5 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white text-sm font-semibold rounded-lg transition-colors"
                >
                  {isSaving ? "Saving..." : "Save Changes"}
                </button>
                <Link
                  to={`/campaign/${id}`}
                  className="px-5 py-2.5 border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 text-sm font-medium rounded-lg transition-colors"
                >
                  Cancel
                </Link>
              </div>
            </form>

            {/* Danger Zone */}
            <div className="bg-white border border-red-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-red-800">
                  Delete Campaign
                </h2>
                <p className="text-xs text-gray-600 mt-0.5">
                  Permanently removes this campaign along with its updates,
                  comments, and bookmarks.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDeleteModal(true)}
                className="px-4 py-2 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-sm font-semibold whitespace-nowrap transition-colors"
              >
                Delete Campaign
              </button>
            </div>
          </div>

          {/* Live Preview */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24">
            <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-3">
              Live Card Preview
            </p>
            <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
              <div className="relative aspect-[16/10] bg-gray-100 flex items-center justify-center overflow-hidden">
                {previewImage ? (
                  <img
                    src={previewImage}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-xs text-gray-400">No cover image</span>
                )}
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-white/95 text-[11px] font-bold uppercase tracking-wider text-green-700 shadow-sm">
                  {form.category || "Category"}
                </span>
                <span className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-white/95 text-[11px] font-semibold text-gray-700 capitalize shadow-sm">
                  {form.status}
                </span>
              </div>
              <div className="p-6">
                <h2 className="text-lg font-bold text-gray-950 line-clamp-1 mb-1.5">
                  {form.title.trim() || "Campaign Title"}
                </h2>
                <p className="text-sm text-gray-600 line-clamp-2 mb-4">
                  {form.description.trim() || "Campaign description"}
                </p>
                <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden mb-2">
                  <div
                    className="h-full bg-green-600 rounded-full"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex items-baseline justify-between text-sm">
                  <span className="font-bold text-gray-950 tabular-nums">
                    ₹{raisedAmount.toLocaleString("en-IN")}
                    <span className="font-normal text-gray-500 ml-1 text-xs">
                      of ₹{goalNum.toLocaleString("en-IN")}
                    </span>
                  </span>
                  <span className="text-xs font-bold text-green-700 tabular-nums">
                    {pct}%
                  </span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {showDeleteModal && (
        <div
          className="fixed inset-0 z-50 bg-gray-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="animate-fade-in bg-white border border-gray-200 rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 shadow-xl">
            <h3 className="text-lg font-bold text-gray-950 mb-2">
              Delete this campaign?
            </h3>
            <p className="text-sm text-gray-600 mb-6">
              This will permanently remove{" "}
              <span className="font-semibold text-gray-900">{form.title}</span>.
              This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-sm font-medium text-gray-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDelete}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white text-sm font-semibold"
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

