import { BrowserRouter, Routes, Route, Navigate, useParams, useLocation, Link } from "react-router-dom";
import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { setUser } from "./redux/slices/authSlice";
import axios from "./utils/axiosInstance"; // ✅ Use central axios instance

import socket from "./components/Socket";

import Layout from "./layouts/Layout";
import Home from "./pages/Home";
import PageSkeleton from "./components/PageSkeleton";
import { NavHistoryProvider } from "./context/NavHistoryContext";

const CampaignDetails = lazy(() => import("./pages/CampaignDetails"));
const Explore = lazy(() => import("./pages/Explore"));
const CreateCampaign = lazy(() => import("./pages/CreateCampaign"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const SupportPage = lazy(() => import("./pages/SupportPage"));
const UserDashboard = lazy(() => import("./pages/Dashboard/UserDashboard"));
const AdminDashboard = lazy(() => import("./pages/Dashboard/AdminDashboard"));
const EditCampaign = lazy(() => import("./pages/EditCampaign"));
const ProfileSettings = lazy(() => import("./pages/ProfileSettings"));
const CreatorProfile = lazy(() => import("./pages/CreatorProfile"));
const CreatorsPage = lazy(() => import("./pages/CreatorsPage"));
const SavedCampaigns = lazy(() => import("./pages/SavedCampaigns"));
const NotificationsPage = lazy(() => import("./pages/NotificationsPage"));
const AnalyticsPage = lazy(() => import("./pages/AnalyticsPage"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
const HowItWorksPage = lazy(() => import("./pages/HowItWorksPage"));
const FaqPage = lazy(() => import("./pages/FaqPage"));
const TrustSafetyPage = lazy(() => import("./pages/TrustSafetyPage"));
const PrivacyPage = lazy(() => import("./pages/PrivacyPage"));
const TermsPage = lazy(() => import("./pages/TermsPage"));

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const targetId = hash.slice(1);
      const scrollToTarget = () => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: "smooth" });
          return true;
        }
        return false;
      };
      if (!scrollToTarget()) {
        const timer = setTimeout(scrollToTarget, 120);
        return () => clearTimeout(timer);
      }
      return undefined;
    }

    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    return undefined;
  }, [pathname, hash]);

  return null;
}

function getSkeletonVariant(pathname = "") {
  if (pathname === "/explore" || pathname === "/creators") return "directory";
  if (pathname === "/saved") return "cards";
  if (pathname.startsWith("/creator/")) return "creator";
  if (pathname === "/create" || /^\/campaign\/[^/]+\/edit\/?$/.test(pathname)) {
    return "form";
  }
  if (pathname.startsWith("/campaign/") || pathname.startsWith("/campaigns/")) {
    return "detail";
  }
  if (
    pathname === "/profile" ||
    pathname === "/notifications" ||
    pathname === "/faq" ||
    pathname === "/privacy" ||
    pathname === "/terms"
  ) {
    return "list";
  }
  return "dashboard";
}

function PageLoader() {
  const { pathname } = useLocation();
  return <PageSkeleton variant={getSkeletonVariant(pathname)} />;
}

function CampaignRedirect() {
  const { id } = useParams();
  return <Navigate to={`/campaign/${id}`} replace />;
}

function NotFound() {
  return (
    <div className="max-w-xl mx-auto px-4 py-24 text-center">
      <p className="text-sm font-semibold uppercase tracking-wider text-green-600 mb-2">
        404
      </p>
      <h1 className="text-3xl font-bold text-gray-900 mb-3">Page not found</h1>
      <p className="text-gray-600 mb-8">
        The page you are looking for does not exist or may have been moved.
      </p>
      <div className="flex items-center justify-center gap-3">
        <Link
          to="/"
          className="px-4 py-2.5 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 transition-colors"
        >
          Go Home
        </Link>
        <Link
          to="/explore"
          className="px-4 py-2.5 rounded-lg border border-gray-200 text-gray-700 text-sm font-medium hover:bg-gray-50 transition-colors"
        >
          Explore Campaigns
        </Link>
      </div>
    </div>
  );
}

function ProtectedRoute({ isAuthChecked, allowed, redirectTo = "/login", children }) {
  if (!isAuthChecked) {
    return <PageLoader />;
  }
  return allowed ? children : <Navigate to={redirectTo} replace />;
}

export default function App() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const [isAuthChecked, setIsAuthChecked] = useState(false);
  const connectedUserIdRef = useRef(null);

  const isAdmin = user?.role === "admin";
  const isCampaignOwner = user?.role === "campaignOwner";

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await axios.get("/me");
        dispatch(setUser(res.data));
      } catch {
        // User is not logged in or backend is unreachable
      } finally {
        setIsAuthChecked(true);
      }
    };

    fetchUser();
  }, [dispatch]);

  useEffect(() => {
    if (!user?._id) {
      if (socket.connected) {
        socket.disconnect();
      }
      connectedUserIdRef.current = null;
      return;
    }

    const onConnectError = (err) => {
      console.warn("Socket connection error:", err.message);
    };

    socket.on("connect_error", onConnectError);

    // Ensure a fresh handshake when switching accounts or logging in
    if (connectedUserIdRef.current && connectedUserIdRef.current !== user._id) {
      socket.disconnect();
    }

    connectedUserIdRef.current = user._id;
    if (!socket.connected) {
      socket.connect();
    }

    return () => {
      socket.off("connect_error", onConnectError);
    };
  }, [user]);

  return (
    <BrowserRouter>
      <NavHistoryProvider>
      <ScrollToTop />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route element={<Layout />}>
            {/* Public Routes */}
            <Route path="/" element={<Home />} />
            <Route path="/campaign/:id" element={<CampaignDetails />} />
            <Route path="/campaigns/:id" element={<CampaignRedirect />} />
            <Route path="/explore" element={<Explore />} />
            <Route path="/creators" element={<CreatorsPage />} />
            <Route path="/creator/:id" element={<CreatorProfile />} />
            <Route path="/support/:id" element={<SupportPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/how-it-works" element={<HowItWorksPage />} />
            <Route path="/faq" element={<FaqPage />} />
            <Route path="/trust-safety" element={<TrustSafetyPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Authenticated User Routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute isAuthChecked={isAuthChecked} allowed={Boolean(user)}>
                  <UserDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute isAuthChecked={isAuthChecked} allowed={Boolean(user)}>
                  <ProfileSettings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/saved"
              element={
                <ProtectedRoute isAuthChecked={isAuthChecked} allowed={Boolean(user)}>
                  <SavedCampaigns />
                </ProtectedRoute>
              }
            />
            <Route
              path="/notifications"
              element={
                <ProtectedRoute isAuthChecked={isAuthChecked} allowed={Boolean(user)}>
                  <NotificationsPage />
                </ProtectedRoute>
              }
            />

            {/* Campaign Owner & Admin Routes */}
            <Route
              path="/create"
              element={
                <ProtectedRoute
                  isAuthChecked={isAuthChecked}
                  allowed={isCampaignOwner || isAdmin}
                  redirectTo={user ? "/dashboard" : "/login"}
                >
                  <CreateCampaign />
                </ProtectedRoute>
              }
            />
            <Route
              path="/campaign/:id/edit"
              element={
                <ProtectedRoute
                  isAuthChecked={isAuthChecked}
                  allowed={isCampaignOwner || isAdmin}
                  redirectTo={user ? "/dashboard" : "/login"}
                >
                  <EditCampaign />
                </ProtectedRoute>
              }
            />
            <Route
              path="/analytics"
              element={
                <ProtectedRoute
                  isAuthChecked={isAuthChecked}
                  allowed={isCampaignOwner || isAdmin}
                  redirectTo={user ? "/dashboard" : "/login"}
                >
                  <AnalyticsPage />
                </ProtectedRoute>
              }
            />

            {/* Admin Only Route */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute
                  isAuthChecked={isAuthChecked}
                  allowed={isAdmin}
                  redirectTo="/"
                >
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
      </NavHistoryProvider>
    </BrowserRouter>
  );
}
