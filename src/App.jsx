import { BrowserRouter, Routes, Route, Navigate, useParams } from "react-router-dom";
import { Suspense, lazy, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { setUser } from "./redux/slices/authSlice";
import axios from "./utils/axiosInstance"; // ✅ Use central axios instance

import socket from "./components/Socket";

import Layout from "./layouts/Layout";
import Home from "./pages/Home";

const CampaignDetails = lazy(() => import("./pages/CampaignDetails"));
const Explore = lazy(() => import("./pages/Explore"));
const CreateCampaign = lazy(() => import("./pages/CreateCampaign"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const SupportPage = lazy(() => import("./pages/SupportPage"));
const UserDashboard = lazy(() => import("./pages/Dashboard/UserDashboard"));
const AdminDashboard = lazy(() => import("./pages/Dashboard/AdminDashboard"));

function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-[60vh] text-green-700 font-medium">
      Loading...
    </div>
  );
}

function CampaignRedirect() {
  const { id } = useParams();
  return <Navigate to={`/campaign/${id}`} replace />;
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
      return;
    }

    if (user.role === "campaignOwner" || user.role === "admin") {
      if (!socket.connected) {
        socket.connect();
      }
    }
  }, [user]);

  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route element={<Layout />}>
            {/* Public Routes */}
            <Route path="/" element={<Home />} />
            <Route path="/campaign/:id" element={<CampaignDetails />} />
            <Route path="/campaigns/:id" element={<CampaignRedirect />} />
            <Route path="/explore" element={<Explore />} />
            <Route path="/support/:id" element={<SupportPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Protected Routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute isAuthChecked={isAuthChecked} allowed={Boolean(user)}>
                  <UserDashboard />
                </ProtectedRoute>
              }
            />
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
            <Route
              path="/create"
              element={
                <ProtectedRoute
                  isAuthChecked={isAuthChecked}
                  allowed={isCampaignOwner || isAdmin}
                >
                  <CreateCampaign />
                </ProtectedRoute>
              }
            />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
