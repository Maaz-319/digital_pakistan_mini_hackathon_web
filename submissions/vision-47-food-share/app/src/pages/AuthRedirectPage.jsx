import { Navigate, useLocation } from "react-router-dom";
import AuthRouteStatus from "../components/auth/AuthRouteStatus.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { getDashboardPath } from "../utils/authAccess.js";

function getReturnPath(location) {
  const from = location.state?.from;
  if (!from || typeof from.pathname !== "string") {
    return null;
  }

  if (
    !from.pathname.startsWith("/") ||
    from.pathname.startsWith("//") ||
    from.pathname.includes("\\") ||
    ["/login", "/register", "/auth/redirect"].includes(from.pathname)
  ) {
    return null;
  }

  return `${from.pathname}${from.search ?? ""}${from.hash ?? ""}`;
}

export default function AuthRedirectPage() {
  const { user, roles, loading, error, refreshAuth } = useAuth();
  const location = useLocation();

  if (loading) {
    return <AuthRouteStatus message="Preparing your dashboard…" />;
  }

  if (error) {
    return <AuthRouteStatus error={error} onRetry={refreshAuth} />;
  }

  if (!user) {
    return <Navigate replace to="/login" />;
  }

  return (
    <Navigate
      replace
      to={getReturnPath(location) ?? getDashboardPath(roles)}
    />
  );
}
