import { Routes, Route, Navigate, Outlet } from "react-router-dom";

import Layout from "./components/layouts/Layout.jsx";
import Signup from "./pages/auth/Signup.jsx";
import Login from "./pages/auth/Login.jsx";
import ForgotPassword from "./pages/auth/ForgotPassword.jsx";
import { getLoginResponse } from "./services/authStorage.js";
import "./app.css";
import Home from "./pages/Home.jsx";
import GlobalOverview from "./pages/GlobalOverview.jsx";
import CountryAnalysis from "./pages/CountryAnalysis.jsx";
import HistoricalTrends from "./pages/HistoricalTrends.jsx";
import USAAnalysis from "./pages/USAAnalysis.jsx";
import AdminPanel from "./pages/AdminPanel.jsx";
import NotFound from "./pages/NotFound.jsx";
const ProtectedRoute = () => {
  return getLoginResponse() ? <Outlet /> : <Navigate to="/login" replace />;
};
const AdminRoute = () => {
  return getLoginResponse()?.userResponseDto?.role === "ADMIN"
    ? <AdminPanel />
    : <Navigate to="/" replace />;
};
const PublicRoute = () => {
  const isLoggedIn = !!getLoginResponse();

  return isLoggedIn ? <Navigate to="/" replace /> : <Outlet />;
};
const App = () => {
  return (
    <Routes>
      {/* Public routes */}
      <Route element={<PublicRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/404" element={<NotFound/>} />
      </Route>

      {/* Protected routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/global-overview" element={<GlobalOverview />} />
          <Route path="/country-analysis" element={<CountryAnalysis />} />
          <Route path="/historical-trends" element={<HistoricalTrends />} />
          <Route path="/usa-analysis" element={<USAAnalysis />} />
          <Route path="/admin" element={<AdminRoute />} />
        </Route>
      </Route>

      {/* Unknown route */}
      <Route path="*" element={<Navigate to="/404" replace />} />
    </Routes>
  );
};

export default App;
