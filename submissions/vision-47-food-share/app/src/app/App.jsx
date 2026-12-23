import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import DashboardLayout from "../layouts/DashboardLayout.jsx";
import PublicLayout from "../layouts/PublicLayout.jsx";
import AdminDashboardPage from "../pages/AdminDashboardPage.jsx";
import AvailableDonationsPage from "../pages/AvailableDonationsPage.jsx";
import DonationDetailsPage from "../pages/DonationDetailsPage.jsx";
import DonorDashboardPage from "../pages/DonorDashboardPage.jsx";
import HomePage from "../pages/HomePage.jsx";
import NotFoundPage from "../pages/NotFoundPage.jsx";
import ProfilePage from "../pages/ProfilePage.jsx";
import ReceiverDashboardPage from "../pages/ReceiverDashboardPage.jsx";

const LoginPage = lazy(() => import("../pages/LoginPage.jsx"));
const RegisterPage = lazy(() => import("../pages/RegisterPage.jsx"));

function AuthPageFallback() {
  return (
    <div
      aria-live="polite"
      className="mx-auto max-w-6xl px-5 py-12 text-sm text-[#526258] sm:px-8"
      role="status"
    >
      Loading account page…
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route
          path="login"
          element={
            <Suspense fallback={<AuthPageFallback />}>
              <LoginPage />
            </Suspense>
          }
        />
        <Route
          path="register"
          element={
            <Suspense fallback={<AuthPageFallback />}>
              <RegisterPage />
            </Suspense>
          }
        />
        <Route path="donations" element={<AvailableDonationsPage />} />
        <Route path="donations/:donationId" element={<DonationDetailsPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      <Route element={<DashboardLayout />}>
        <Route path="donor/dashboard" element={<DonorDashboardPage />} />
        <Route path="receiver/dashboard" element={<ReceiverDashboardPage />} />
        <Route path="admin/dashboard" element={<AdminDashboardPage />} />
      </Route>
    </Routes>
  );
}
