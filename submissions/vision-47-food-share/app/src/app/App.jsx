import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import ProtectedRoute from "../components/auth/ProtectedRoute.jsx";
import DashboardLayout from "../layouts/DashboardLayout.jsx";
import PublicLayout from "../layouts/PublicLayout.jsx";
import AuthRedirectPage from "../pages/AuthRedirectPage.jsx";
import AdminDashboardPage from "../pages/AdminDashboardPage.jsx";
import HomePage from "../pages/HomePage.jsx";
import NotFoundPage from "../pages/NotFoundPage.jsx";
import ProfilePage from "../pages/ProfilePage.jsx";
import UnauthorizedPage from "../pages/UnauthorizedPage.jsx";

const LoginPage = lazy(() => import("../pages/LoginPage.jsx"));
const RegisterPage = lazy(() => import("../pages/RegisterPage.jsx"));
const AvailableDonationsPage = lazy(
  () => import("../pages/AvailableDonationsPage.jsx"),
);
const DonationDetailsPage = lazy(() => import("../pages/DonationDetailsPage.jsx"));
const DonorDashboardPage = lazy(() => import("../pages/DonorDashboardPage.jsx"));
const DonorDonationFormPage = lazy(
  () => import("../pages/DonorDonationFormPage.jsx"),
);
const ReceiverDashboardPage = lazy(
  () => import("../pages/ReceiverDashboardPage.jsx"),
);

function AuthPageFallback() {
  return (
    <div
      aria-live="polite"
      className="mx-auto max-w-6xl px-5 pb-16 pt-28 text-sm font-medium text-ink/75 sm:px-8"
      role="status"
    >
      Loading page…
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path="auth/redirect" element={<AuthRedirectPage />} />
        <Route path="unauthorized" element={<UnauthorizedPage />} />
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
        <Route
          path="donations"
          element={
            <Suspense fallback={<AuthPageFallback />}>
              <AvailableDonationsPage />
            </Suspense>
          }
        />
        <Route
          path="donations/:donationId"
          element={
            <Suspense fallback={<AuthPageFallback />}>
              <DonationDetailsPage />
            </Suspense>
          }
        />
        <Route element={<ProtectedRoute />}>
          <Route path="profile" element={<ProfilePage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route
            element={
              <ProtectedRoute allowedRoles={["donor"]}>
                <Suspense fallback={<AuthPageFallback />}>
                  <DonorDashboardPage />
                </Suspense>
              </ProtectedRoute>
            }
            path="donor/dashboard"
          />
          <Route
            element={
              <ProtectedRoute allowedRoles={["donor"]}>
                <Suspense fallback={<AuthPageFallback />}>
                  <DonorDonationFormPage />
                </Suspense>
              </ProtectedRoute>
            }
            path="donor/donations/new"
          />
          <Route
            element={
              <ProtectedRoute allowedRoles={["donor"]}>
                <Suspense fallback={<AuthPageFallback />}>
                  <DonorDonationFormPage />
                </Suspense>
              </ProtectedRoute>
            }
            path="donor/donations/:donationId/edit"
          />
          <Route
            element={
              <ProtectedRoute allowedRoles={["receiver"]}>
                <Suspense fallback={<AuthPageFallback />}>
                  <ReceiverDashboardPage />
                </Suspense>
              </ProtectedRoute>
            }
            path="receiver/dashboard"
          />
          <Route
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
            path="admin/dashboard"
          />
        </Route>
      </Route>
    </Routes>
  );
}
