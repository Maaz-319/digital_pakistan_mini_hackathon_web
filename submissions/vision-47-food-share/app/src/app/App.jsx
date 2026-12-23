import { Route, Routes } from "react-router-dom";
import DashboardLayout from "../layouts/DashboardLayout.jsx";
import PublicLayout from "../layouts/PublicLayout.jsx";
import AdminDashboardPage from "../pages/AdminDashboardPage.jsx";
import AvailableDonationsPage from "../pages/AvailableDonationsPage.jsx";
import DonationDetailsPage from "../pages/DonationDetailsPage.jsx";
import DonorDashboardPage from "../pages/DonorDashboardPage.jsx";
import HomePage from "../pages/HomePage.jsx";
import LoginPage from "../pages/LoginPage.jsx";
import NotFoundPage from "../pages/NotFoundPage.jsx";
import ProfilePage from "../pages/ProfilePage.jsx";
import ReceiverDashboardPage from "../pages/ReceiverDashboardPage.jsx";
import RegisterPage from "../pages/RegisterPage.jsx";

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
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
