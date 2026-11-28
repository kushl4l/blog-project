import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthEditorialShell from "../components/layout/AuthEditorialShell";
import Button from "../components/ui/Button";
import ErrorBanner from "../components/ui/ErrorBanner";
import Input from "../components/ui/Input";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { getErrorMessage } from "../utils/error";

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [formData, setFormData] = useState({
    email: location.state?.prefillEmail || "",
    password: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const infoNotice = location.state?.notice || "";

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    if (serverError) setServerError("");
  }

  function validate() {
    const errors = {};
    if (!formData.email.trim()) {
      errors.email = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errors.email = "Enter a valid email address.";
    }

    if (!formData.password) {
      errors.password = "Password is required.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setServerError("");

    try {
      const hydratedUser = await login({
        email: formData.email.trim(),
        password: formData.password,
      });

      showToast({
        type: "success",
        message: `Welcome back, ${hydratedUser.fullName}.`,
      });

      const from = location.state?.from;
      const redirectTo = from
        ? `${from.pathname}${from.search || ""}${from.hash || ""}`
        : "/";
      navigate(redirectTo, { replace: true });
    } catch (error) {
      setServerError(getErrorMessage(error, "Unable to sign in. Please try again."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthEditorialShell
      title="Welcome back"
      subtitle="Sign in with your Folio account to publish essays, share perspectives, and join the conversation."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {infoNotice && (
          <div className="rounded-lg border border-emerald-200 bg-success-soft px-4 py-3 text-sm text-success">
            {infoNotice}
          </div>
        )}

        <ErrorBanner message={serverError} onDismiss={() => setServerError("")} />

        <Input
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={formData.email}
          onChange={handleChange}
          error={fieldErrors.email}
        />

        <Input
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={formData.password}
          onChange={handleChange}
          error={fieldErrors.password}
        />

        <Button type="submit" loading={submitting} className="mt-2 w-full" size="lg">
          {submitting ? "Signing in..." : "Sign in to Folio"}
        </Button>

        <p className="pt-2 text-center text-xs text-ink-muted">
          New to Folio?{" "}
          <Link
            to="/signup"
            state={location.state}
            className="font-medium text-accent underline underline-offset-4 hover:text-accent-hover"
          >
            Create an account
          </Link>
        </p>
      </form>
    </AuthEditorialShell>
  );
}
