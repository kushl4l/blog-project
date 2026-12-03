import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import FullPageLoader from "../ui/FullPageLoader";

/**
 * Route guard for `/login` and `/signup`.
 * Redirects already authenticated users to their intended destination (or `/`).
 */
export default function PublicOnlyRoute() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <FullPageLoader />;
  }

  if (isAuthenticated) {
    const from = location.state?.from;
    const redirectTo = from
      ? `${from.pathname}${from.search || ""}${from.hash || ""}`
      : "/";
    return <Navigate to={redirectTo} replace />;
  }

  return <Outlet />;
}
