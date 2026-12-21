import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import axios from "../utils/axiosInstance";
import { clearUser, setUser } from "../redux/slices/authSlice";
import socket from "../components/Socket";
import PageHeader from "../components/PageHeader";
import PageSkeleton from "../components/PageSkeleton";
import { useToast } from "../context/ToastContext";
import { downloadAuthenticatedFile } from "../utils/downloadFile";

const ROLE_LABELS = {
  admin: "Administrator",
  campaignOwner: "Campaign Owner",
  backer: "Backer",
};

export default function ProfileSettings() {
  const user = useSelector((state) => state.auth.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState("profile");
  const [exportingFormat, setExportingFormat] = useState("");
  const [deleteForm, setDeleteForm] = useState({
    currentPassword: "",
    confirmText: "",
  });
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [profileForm, setProfileForm] = useState({
    username: "",
    bio: "",
    avatar: "",
  });
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState({ type: "", text: "" });

  const [pwForm, setPwForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwFeedback, setPwFeedback] = useState({ type: "", text: "" });

  useEffect(() => {
    if (!user) return;
    setProfileForm({
      username: user.username || "",
      bio: user.bio || "",
      avatar: user.avatar || "",
    });
  }, [user]);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProfileFeedback({ type: "", text: "" });

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setProfileFeedback({
        type: "error",
        text: "Only JPEG, PNG, and WEBP avatars are allowed.",
      });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setProfileFeedback({
        type: "error",
        text: "Avatar image must be 2 MB or smaller.",
      });
      return;
    }

    setAvatarUploading(true);
    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await axios.post("/upload/avatar", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setProfileForm((prev) => ({ ...prev, avatar: res.data.imageUrl }));
      setProfileFeedback({
        type: "success",
        text: "Avatar uploaded. Click Save Profile to apply changes.",
      });
    } catch (err) {
      setProfileFeedback({
        type: "error",
        text: err.response?.data?.message || "Avatar upload failed.",
      });
    } finally {
      setAvatarUploading(false);
      e.target.value = "";
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (profileSaving) return;
    setProfileFeedback({ type: "", text: "" });

    if (profileForm.username.trim().length < 2) {
      setProfileFeedback({
        type: "error",
        text: "Username must be at least 2 characters.",
      });
      return;
    }

    setProfileSaving(true);
    try {
      const res = await axios.patch("/me", {
        username: profileForm.username.trim(),
        bio: profileForm.bio.trim(),
        avatar: profileForm.avatar.trim(),
      });
      if (res.data?.user) {
        dispatch(setUser(res.data.user));
      }
      setProfileFeedback({
        type: "success",
        text: "Profile updated successfully.",
      });
      toast.success("Profile updated successfully.");
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to update profile.";
      setProfileFeedback({
        type: "error",
        text: msg,
      });
      toast.error(msg);
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwSaving) return;
    setPwFeedback({ type: "", text: "" });

    if (pwForm.newPassword.length < 6) {
      setPwFeedback({
        type: "error",
        text: "New password must be at least 6 characters.",
      });
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwFeedback({
        type: "error",
        text: "New passwords do not match.",
      });
      return;
    }

    setPwSaving(true);
    try {
      await axios.patch("/me/password", {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setPwFeedback({
        type: "success",
        text: "Password updated successfully.",
      });
    } catch (err) {
      setPwFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to update password.",
      });
    } finally {
      setPwSaving(false);
    }
  };

  const handleExportData = async (format) => {
    if (exportingFormat) return;
    setExportingFormat(format);
    try {
      await downloadAuthenticatedFile(
        `/me/export?format=${format}`,
        format === "csv"
          ? "fundora-my-contributions.csv"
          : "fundora-my-data.json"
      );
      toast.success(
        format === "csv"
          ? "Contribution history downloaded (CSV)."
          : "Account data exported (JSON)."
      );
    } catch (err) {
      toast.error(err.message || "Data export failed.");
    } finally {
      setExportingFormat("");
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    if (deletingAccount) return;
    setDeleteError("");

    if (deleteForm.confirmText !== "DELETE") {
      setDeleteError('Please type "DELETE" to confirm account deletion.');
      return;
    }
    if (!deleteForm.currentPassword) {
      setDeleteError("Please enter your current password.");
      return;
    }

    setDeletingAccount(true);
    try {
      await axios.delete("/me", {
        data: {
          currentPassword: deleteForm.currentPassword,
          confirmText: deleteForm.confirmText,
        },
      });
      dispatch(clearUser());
      if (socket.connected) {
        socket.disconnect();
      }
      toast.success("Your account has been permanently deleted.");
      navigate("/", { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to delete account.";
      setDeleteError(msg);
      toast.error(msg);
    } finally {
      setDeletingAccount(false);
    }
  };

  const canManage = user?.role === "campaignOwner" || user?.role === "admin";

  if (!user) {
    return <PageSkeleton variant="list" />;
  }

  return (
    <div className="bg-gray-50 min-h-screen">
      <PageHeader
        navProps={{
          backTo: "/",
          backLabel: "Home",
          items: [{ label: "Home", to: "/" }, { label: "Profile Settings" }],
        }}
        kicker="Account Settings"
        title="Profile & Security"
        description="Manage how you appear across Fundora and keep your account secure."
        actions={
          canManage && user?._id ? (
            <Link
              to={`/creator/${user._id}`}
              className="px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-sm font-medium text-gray-700 transition-colors"
            >
              View My Creator Profile →
            </Link>
          ) : null
        }
      />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 py-7 sm:py-8 animate-fade-in-up">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Sidebar Navigation */}
          <aside className="lg:col-span-3 space-y-1.5">
            <div className="flex lg:flex-col gap-2 overflow-x-auto no-scrollbar lg:overflow-visible pb-1 lg:pb-0">
            <button
              type="button"
              onClick={() => setActiveTab("profile")}
              className={`shrink-0 whitespace-nowrap lg:w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                activeTab === "profile"
                  ? "bg-white text-green-700 border border-gray-200 shadow-sm"
                  : "text-gray-600 hover:text-gray-950 hover:bg-gray-100 border border-transparent"
              }`}
            >
              Profile Details
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("security")}
              className={`shrink-0 whitespace-nowrap lg:w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                activeTab === "security"
                  ? "bg-white text-green-700 border border-gray-200 shadow-sm"
                  : "text-gray-600 hover:text-gray-950 hover:bg-gray-100 border border-transparent"
              }`}
            >
              Password &amp; Security
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("privacy")}
              className={`shrink-0 whitespace-nowrap lg:w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                activeTab === "privacy"
                  ? "bg-white text-green-700 border border-gray-200 shadow-sm"
                  : "text-gray-600 hover:text-gray-950 hover:bg-gray-100 border border-transparent"
              }`}
            >
              Data &amp; Privacy
            </button>
            </div>

            <div className="hidden lg:block mt-6 p-5 rounded-2xl bg-white border border-gray-200 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Account Overview
              </p>
              <p className="text-sm font-bold text-gray-950 truncate">
                {user?.email}
              </p>
              <span className="inline-block px-2.5 py-0.5 rounded-md bg-green-50 border border-green-200 text-xs font-semibold text-green-700">
                {ROLE_LABELS[user?.role] || "Member"}
              </span>
              {user?.createdAt && (
                <p className="text-xs text-gray-500 pt-1">
                  Member since{" "}
                  {new Date(user.createdAt).toLocaleDateString("en-IN", {
                    month: "short",
                    year: "numeric",
                  })}
                </p>
              )}
            </div>
          </aside>

          {/* Main Content */}
          <div className="lg:col-span-9">
            {activeTab === "profile" ? (
              <form
                onSubmit={handleSaveProfile}
                className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 space-y-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-gray-100">
                  {profileForm.avatar ? (
                    <img
                      src={profileForm.avatar}
                      alt={profileForm.username}
                      className="w-20 h-20 rounded-2xl object-cover border border-gray-200 shrink-0"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-2xl bg-green-600 text-white text-2xl font-extrabold flex items-center justify-center uppercase shrink-0">
                      {profileForm.username?.charAt(0) || "U"}
                    </div>
                  )}
                  <div className="space-y-2 flex-1">
                    <p className="text-sm font-semibold text-gray-900">
                      Profile Photo
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="cursor-pointer px-3.5 py-1.5 rounded-lg border border-gray-300 bg-gray-50 hover:bg-gray-100 text-xs font-semibold text-gray-700 transition-colors">
                        {avatarUploading ? "Uploading..." : "Upload Image"}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleAvatarUpload}
                          disabled={avatarUploading}
                          className="sr-only"
                        />
                      </label>
                      {profileForm.avatar && (
                        <button
                          type="button"
                          onClick={() =>
                            setProfileForm((prev) => ({ ...prev, avatar: "" }))
                          }
                          className="text-xs font-medium text-red-600 hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-gray-500">
                      JPEG, PNG, or WEBP up to 2 MB.
                    </p>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="prof-username"
                    className="block text-sm font-medium text-gray-800 mb-1.5"
                  >
                    Display Name
                  </label>
                  <input
                    id="prof-username"
                    type="text"
                    minLength={2}
                    value={profileForm.username}
                    onChange={(e) =>
                      setProfileForm((prev) => ({
                        ...prev,
                        username: e.target.value,
                      }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 bg-white text-sm text-gray-900 focus:border-green-600 focus:ring-1 focus:ring-green-600"
                    required
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="prof-bio"
                      className="block text-sm font-medium text-gray-800"
                    >
                      Bio
                    </label>
                    <span className="text-xs text-gray-400 tabular-nums">
                      {profileForm.bio.length}/400
                    </span>
                  </div>
                  <textarea
                    id="prof-bio"
                    rows="4"
                    maxLength={400}
                    value={profileForm.bio}
                    onChange={(e) =>
                      setProfileForm((prev) => ({
                        ...prev,
                        bio: e.target.value,
                      }))
                    }
                    placeholder="Share a short intro about yourself or the causes you support..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 bg-white text-sm text-gray-900 resize-none focus:border-green-600 focus:ring-1 focus:ring-green-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="prof-avatar-url"
                    className="block text-sm font-medium text-gray-800 mb-1.5"
                  >
                    Avatar URL (optional)
                  </label>
                  <input
                    id="prof-avatar-url"
                    type="url"
                    value={profileForm.avatar}
                    onChange={(e) =>
                      setProfileForm((prev) => ({
                        ...prev,
                        avatar: e.target.value,
                      }))
                    }
                    placeholder="https://..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 bg-white text-sm text-gray-900 focus:border-green-600 focus:ring-1 focus:ring-green-600"
                  />
                </div>

                {profileFeedback.text && (
                  <div
                    className={`p-3.5 rounded-xl text-sm border ${
                      profileFeedback.type === "success"
                        ? "bg-green-50 border-green-200 text-green-800"
                        : "bg-red-50 border-red-200 text-red-700"
                    }`}
                  >
                    {profileFeedback.text}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={profileSaving}
                  className="px-6 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white text-sm font-semibold transition-colors"
                >
                  {profileSaving ? "Saving..." : "Save Profile"}
                </button>
              </form>
            ) : (
              <form
                onSubmit={handleChangePassword}
                className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 space-y-5"
              >
                <div>
                  <h2 className="text-lg font-bold text-gray-950">
                    Change Password
                  </h2>
                  <p className="text-sm text-gray-600 mt-0.5">
                    Enter your current password to set a new one (minimum 6
                    characters).
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="pw-current"
                    className="block text-sm font-medium text-gray-800 mb-1.5"
                  >
                    Current Password
                  </label>
                  <input
                    id="pw-current"
                    type="password"
                    autoComplete="current-password"
                    value={pwForm.currentPassword}
                    onChange={(e) =>
                      setPwForm((prev) => ({
                        ...prev,
                        currentPassword: e.target.value,
                      }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 bg-white text-sm text-gray-900 focus:border-green-600 focus:ring-1 focus:ring-green-600"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="pw-new"
                    className="block text-sm font-medium text-gray-800 mb-1.5"
                  >
                    New Password
                  </label>
                  <input
                    id="pw-new"
                    type="password"
                    autoComplete="new-password"
                    minLength={6}
                    value={pwForm.newPassword}
                    onChange={(e) =>
                      setPwForm((prev) => ({
                        ...prev,
                        newPassword: e.target.value,
                      }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 bg-white text-sm text-gray-900 focus:border-green-600 focus:ring-1 focus:ring-green-600"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="pw-confirm"
                    className="block text-sm font-medium text-gray-800 mb-1.5"
                  >
                    Confirm New Password
                  </label>
                  <input
                    id="pw-confirm"
                    type="password"
                    autoComplete="new-password"
                    value={pwForm.confirmPassword}
                    onChange={(e) =>
                      setPwForm((prev) => ({
                        ...prev,
                        confirmPassword: e.target.value,
                      }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 bg-white text-sm text-gray-900 focus:border-green-600 focus:ring-1 focus:ring-green-600"
                    required
                  />
                </div>

                {pwFeedback.text && (
                  <div
                    className={`p-3.5 rounded-xl text-sm border ${
                      pwFeedback.type === "success"
                        ? "bg-green-50 border-green-200 text-green-800"
                        : "bg-red-50 border-red-200 text-red-700"
                    }`}
                  >
                    {pwFeedback.text}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={pwSaving}
                  className="px-6 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white text-sm font-semibold transition-colors"
                >
                  {pwSaving ? "Updating..." : "Update Password"}
                </button>
              </form>
            )}

            {activeTab === "privacy" && (
              <div className="space-y-6">
                {/* Export Personal Data */}
                <div className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 space-y-4">
                  <div className="pb-4 border-b border-gray-100">
                    <h2 className="text-lg font-bold text-gray-950">
                      Export Your Data
                    </h2>
                    <p className="text-sm text-gray-600 mt-1">
                      Download a copy of your contribution history or your full
                      Fundora account data (profile, campaigns, bookmarks, and
                      notifications).
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={Boolean(exportingFormat)}
                      onClick={() => handleExportData("csv")}
                      className="px-5 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white text-sm font-semibold transition-colors cursor-pointer"
                    >
                      {exportingFormat === "csv"
                        ? "Preparing CSV..."
                        : "Download Contributions (CSV)"}
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(exportingFormat)}
                      onClick={() => handleExportData("json")}
                      className="px-5 py-2.5 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-60 text-gray-800 text-sm font-semibold transition-colors cursor-pointer"
                    >
                      {exportingFormat === "json"
                        ? "Preparing JSON..."
                        : "Download Full Data (JSON)"}
                    </button>
                  </div>
                </div>

                {/* Self-Service Account Deletion */}
                <form
                  onSubmit={handleDeleteAccount}
                  className="bg-white border border-red-200 rounded-2xl p-6 sm:p-8 space-y-4"
                >
                  <div className="pb-4 border-b border-red-100">
                    <h2 className="text-lg font-bold text-red-800">
                      Delete Account
                    </h2>
                    <p className="text-sm text-gray-600 mt-1">
                      Permanently deletes your profile, notifications, comments,
                      and campaigns without completed pledges. Campaigns that
                      already have completed backer contributions are marked as
                      cancelled so supporter receipts remain intact.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="del-password"
                        className="block text-sm font-medium text-gray-800 mb-1.5"
                      >
                        Current Password
                      </label>
                      <input
                        id="del-password"
                        type="password"
                        autoComplete="current-password"
                        value={deleteForm.currentPassword}
                        onChange={(e) =>
                          setDeleteForm((prev) => ({
                            ...prev,
                            currentPassword: e.target.value,
                          }))
                        }
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 bg-white text-sm text-gray-900 focus:border-red-600 focus:ring-1 focus:ring-red-600"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="del-confirm"
                        className="block text-sm font-medium text-gray-800 mb-1.5"
                      >
                        Type <span className="font-bold text-red-700">DELETE</span>{" "}
                        to confirm
                      </label>
                      <input
                        id="del-confirm"
                        type="text"
                        value={deleteForm.confirmText}
                        onChange={(e) =>
                          setDeleteForm((prev) => ({
                            ...prev,
                            confirmText: e.target.value,
                          }))
                        }
                        placeholder="DELETE"
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 bg-white text-sm text-gray-900 focus:border-red-600 focus:ring-1 focus:ring-red-600"
                      />
                    </div>
                  </div>

                  {deleteError && (
                    <div className="p-3.5 rounded-xl text-sm border bg-red-50 border-red-200 text-red-700">
                      {deleteError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={
                      deletingAccount || deleteForm.confirmText !== "DELETE"
                    }
                    className="px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:bg-red-300 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    {deletingAccount
                      ? "Deleting Account..."
                      : "Permanently Delete Account"}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

