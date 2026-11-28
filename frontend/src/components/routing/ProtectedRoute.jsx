import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import FullPageLoader from "../ui/FullPageLoader";

/**
 * Route guard for pages backed by protected API endpoints (`/blog/*`, `/comment/*`).
 *
 * Because every blog and comment endpoint on the backend uses `authMiddleware`,
 * unauthenticated visitors are redirected cleanly to `/login` before any
 * protected page mounts or fires API calls.
 */
export default function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <FullPageLoader />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
