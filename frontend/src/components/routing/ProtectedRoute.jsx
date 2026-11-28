import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import FullPageLoader from "../ui/FullPageLoader";

/**
 * Route guard for personal & write pages (`/create`, `/edit/:id`, `/my-blogs`, `/activity`).
 *
 * Public reading routes (`/` and `/blogs/:id`) stay outside this guard so
 * logged-out visitors can browse essays and comments freely, while protected
 * routes redirect cleanly to `/login` with the original destination preserved.
 */
export default function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <FullPageLoader />;
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location,
          notice: "Sign in to access your essays, activity, and studio.",
        }}
      />
    );
  }

  return <Outlet />;
}
