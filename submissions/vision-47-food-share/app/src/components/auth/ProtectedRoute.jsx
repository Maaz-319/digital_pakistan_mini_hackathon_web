import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { hasRoleAccess } from "../../utils/authAccess.js";
import AuthRouteStatus from "./AuthRouteStatus.jsx";

export default function ProtectedRoute({ allowedRoles = [], children }) {
  const { user, roles, loading, error, refreshAuth } = useAuth();
  const location = useLocation();

  if (loading) {
    return <AuthRouteStatus />;
  }

  if (error) {
    return <AuthRouteStatus error={error} onRetry={refreshAuth} />;
  }

  if (!user) {
    return <Navigate replace state={{ from: location }} to="/login" />;
  }

  if (allowedRoles.length > 0 && !hasRoleAccess(roles, allowedRoles)) {
    return <Navigate replace to="/unauthorized" />;
  }

  return children ?? <Outlet />;
}
