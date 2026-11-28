import { BrowserRouter, Route, Routes } from "react-router-dom";
import AppLayout from "./components/layout/AppLayout";
import ProtectedRoute from "./components/routing/ProtectedRoute";
import PublicOnlyRoute from "./components/routing/PublicOnlyRoute";
import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import MilestonePlaceholderPage from "./pages/MilestonePlaceholderPage";
import NotFoundPage from "./pages/NotFoundPage";
import SignupPage from "./pages/SignupPage";

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            {/* Unauthenticated routes */}
            <Route element={<PublicOnlyRoute />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
            </Route>

            {/* Protected routes (require valid HTTP-only JWT cookie verified via GET /user/me) */}
            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route
                  path="/blogs/:id"
                  element={
                    <MilestonePlaceholderPage
                      title="Essay Reader"
                      milestone="Milestone 2"
                      description="Individual blog reading view with cover imagery, likes, and nested comments."
                    />
                  }
                />
                <Route
                  path="/create"
                  element={
                    <MilestonePlaceholderPage
                      title="Write a New Essay"
                      milestone="Milestone 3"
                      description="Blog composer with FormData Cloudinary cover image upload."
                    />
                  }
                />
                <Route
                  path="/edit/:id"
                  element={
                    <MilestonePlaceholderPage
                      title="Edit Essay"
                      milestone="Milestone 3"
                      description="Author-only blog editing and cover image replacement."
                    />
                  }
                />
                <Route
                  path="/my-blogs"
                  element={
                    <MilestonePlaceholderPage
                      title="My Published Blogs"
                      milestone="Milestone 3"
                      description="Manage your published essays, edit posts, or delete content."
                    />
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <MilestonePlaceholderPage
                      title="Profile & Activity"
                      milestone="Milestone 4"
                      description="Member profile details, authored essays, and comment activity."
                    />
                  }
                />
              </Route>
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
