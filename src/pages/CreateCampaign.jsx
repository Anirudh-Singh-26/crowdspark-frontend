import { useEffect, useMemo, useState } from "react";
import axios from "../utils/axiosInstance";
import { useNavigate } from "react-router-dom";
import PageHeader from "../components/PageHeader";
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

export default function CreateCampaign() {
  const [form, setForm] = useState({
    title: "",
    description: "",
    goalAmount: "",
    image: "",
    deadline: "",
    category: "Education",
    imageFile: null,
  });

  const [filePreviewUrl, setFilePreviewUrl] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [useFileUpload, setUseFileUpload] = useState(false);
  const [rewardTiers, setRewardTiers] = useState([]);
  const [milestones, setMilestones] = useState([]);

  const navigate = useNavigate();
  const toast = useToast();

  const minDate = useMemo(() => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    return tomorrow.toISOString().split("T")[0];
  }, []);

  useEffect(() => {
    if (!form.imageFile) {
      setFilePreviewUrl("");
      return;
    }
    const objectUrl = URL.createObjectURL(form.imageFile);
    setFilePreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [form.imageFile]);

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
    if (isSubmitting) return;

    setError("");
    setSuccess("");

    if (Number(form.goalAmount) <= 0) {
      setError("Goal amount must be greater than ₹0.");
      return;
    }

    if (useFileUpload && !form.imageFile) {
      setError("Please choose an image file or switch to an image URL.");
      return;
    }

    if (!useFileUpload && !form.image.trim()) {
      setError("Please provide a valid cover image URL.");
      return;
    }

    setIsSubmitting(true);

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

      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        goalAmount: Number(form.goalAmount),
        deadline: form.deadline,
        category: form.category.trim(),
        image: imageUrl,
        rewardTiers: rewardTiers.map((t) => ({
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
          title: m.title.trim(),
          targetAmount: Number(m.targetAmount),
          description: m.description.trim(),
          completed: false,
        })),
      };

      const res = await axios.post("/campaigns", payload);

      setSuccess("Campaign published!");
      toast.success("Campaign published successfully.");
      const createdId = res.data?.campaign?._id;
      navigate(createdId ? `/campaign/${createdId}` : "/dashboard");
    } catch (err) {
      console.error("❌ Campaign launch error:", err);
      const msg = err.response?.data?.message || "Failed to launch campaign";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const previewImage = useFileUpload ? filePreviewUrl : form.image.trim();

  return (
    <div className="bg-gray-50 min-h-screen">
      <PageHeader
        navProps={{
          backTo: "/",
          backLabel: "Home",
          items: [{ label: "Home", to: "/" }, { label: "Create Campaign" }],
        }}
        kicker="Campaign Builder"
        title="Start a New Campaign"
        description="Provide clear goals and project details so backers know how their support helps."
      />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 py-7 sm:py-8 animate-fade-in-up">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 bg-white border border-gray-200 rounded-xl p-6 sm:p-8 space-y-5"
          >
            <div>
              <label
                htmlFor="camp-title"
                className="block text-sm font-medium text-gray-800 mb-1.5"
              >
                Campaign Title
              </label>
              <input
                id="camp-title"
                type="text"
                name="title"
                value={form.title}
                onChange={handleChange}
                required
                placeholder="e.g., Community Solar Lighting Initiative"
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 placeholder-gray-400 focus:border-green-600 focus:ring-1 focus:ring-green-600"
              />
            </div>

            <div>
              <label
                htmlFor="camp-desc"
                className="block text-sm font-medium text-gray-800 mb-1.5"
              >
                Description
              </label>
              <textarea
                id="camp-desc"
                name="description"
                value={form.description}
                onChange={handleChange}
                required
                rows="4"
                placeholder="Explain what you are building, who benefits, and how funds will be used..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 placeholder-gray-400 resize-y focus:border-green-600 focus:ring-1 focus:ring-green-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="camp-goal"
                  className="block text-sm font-medium text-gray-800 mb-1.5"
                >
                  Goal Amount (₹)
                </label>
                <input
                  id="camp-goal"
                  type="number"
                  name="goalAmount"
                  min="1"
                  step="1"
                  value={form.goalAmount}
                  onChange={handleChange}
                  required
                  placeholder="10000"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 placeholder-gray-400 focus:border-green-600 focus:ring-1 focus:ring-green-600"
                />
              </div>

              <div>
                <label
                  htmlFor="camp-deadline"
                  className="block text-sm font-medium text-gray-800 mb-1.5"
                >
                  Deadline
                </label>
                <input
                  id="camp-deadline"
                  type="date"
                  name="deadline"
                  min={minDate}
                  value={form.deadline}
                  onChange={handleChange}
                  required
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 focus:border-green-600 focus:ring-1 focus:ring-green-600"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="camp-category"
                className="block text-sm font-medium text-gray-800 mb-1.5"
              >
                Category
              </label>
              <select
                id="camp-category"
                name="category"
                value={form.category}
                onChange={handleChange}
                required
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 focus:border-green-600 focus:ring-1 focus:ring-green-600"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="camp-image"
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
                <div>
                  <input
                    id="camp-image"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleFileChange}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm text-gray-700 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-gray-200 file:bg-gray-50 file:text-xs file:font-medium file:text-gray-700 hover:file:bg-gray-100"
                  />
                  <p className="text-xs text-gray-500 mt-1.5">
                    JPEG, PNG, WEBP, or GIF up to 5 MB.
                  </p>
                </div>
              ) : (
                <input
                  id="camp-image"
                  type="url"
                  name="image"
                  value={form.image}
                  onChange={handleChange}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 placeholder-gray-400 focus:border-green-600 focus:ring-1 focus:ring-green-600"
                />
              )}
            </div>

            <CampaignExtrasEditor
              rewardTiers={rewardTiers}
              onRewardTiersChange={setRewardTiers}
              milestones={milestones}
              onMilestonesChange={setMilestones}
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

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto px-6 py-2.5 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white text-sm font-semibold rounded-lg transition-colors"
              >
                {isSubmitting ? "Publishing Campaign..." : "Launch Campaign"}
              </button>
            </div>
          </form>

          {/* Live Card Preview */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-3">
              Card Preview
            </p>
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
              <div className="aspect-[16/10] bg-gray-100 flex items-center justify-center overflow-hidden">
                {previewImage ? (
                  <img
                    src={previewImage}
                    alt="Campaign cover preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-xs text-gray-400 font-medium">
                    Cover image preview
                  </span>
                )}
              </div>
              <div className="p-5">
                <span className="text-xs font-semibold uppercase tracking-wide text-green-700">
                  {form.category || "Category"}
                </span>
                <h2 className="text-lg font-semibold text-gray-900 mt-1 mb-1.5 line-clamp-1">
                  {form.title.trim() || "Your Campaign Title"}
                </h2>
                <p className="text-sm text-gray-600 line-clamp-2 mb-4">
                  {form.description.trim() ||
                    "Your campaign description will appear here."}
                </p>
                <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden mb-2">
                  <div className="h-full w-0 bg-green-600 rounded-full" />
                </div>
                <p className="text-sm text-gray-600">
                  <span className="font-semibold text-gray-900">₹0</span> raised
                  of{" "}
                  {form.goalAmount
                    ? `₹${Number(form.goalAmount).toLocaleString("en-IN")}`
                    : "₹0"}
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
