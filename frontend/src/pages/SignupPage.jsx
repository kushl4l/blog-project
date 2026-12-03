import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthEditorialShell from "../components/layout/AuthEditorialShell";
import Button from "../components/ui/Button";
import ErrorBanner from "../components/ui/ErrorBanner";
import Input from "../components/ui/Input";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { getErrorMessage } from "../utils/error";

export default function SignupPage() {
  const { signup } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    if (serverError) setServerError("");
  }

  function validate() {
    const errors = {};
    if (!formData.fullName.trim()) {
      errors.fullName = "Full name is required.";
    } else if (formData.fullName.trim().length < 2) {
      errors.fullName = "Full name should be at least 2 characters.";
    }

    if (!formData.email.trim()) {
      errors.email = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errors.email = "Enter a valid email address.";
    }

    if (!formData.password) {
      errors.password = "Password is required.";
    } else if (formData.password.length < 6) {
      errors.password = "Use at least 6 characters for your password.";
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
      const result = await signup({
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        password: formData.password,
      });

      if (result.autoLoggedIn) {
        showToast({
          type: "success",
          message: `Account created! Welcome to Folio, ${result.user.fullName}.`,
        });

        const from = location.state?.from;
        const redirectTo = from
          ? `${from.pathname}${from.search || ""}${from.hash || ""}`
          : "/";
        navigate(redirectTo, { replace: true });
      } else {
        // Fallback if account was created but cookie session could not be established automatically.
        navigate("/login", {
          replace: true,
          state: {
            from: location.state?.from,
            prefillEmail: formData.email.trim(),
            notice: "Your account was created. Please sign in to continue.",
          },
        });
      }
    } catch (error) {
      setServerError(getErrorMessage(error, "Unable to create your account."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthEditorialShell
      title="Join Folio"
      subtitle="Create your member account to read stories, publish essays, and share thoughtful replies."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <ErrorBanner message={serverError} onDismiss={() => setServerError("")} />

        <Input
          label="Full Name"
          name="fullName"
          type="text"
          autoComplete="name"
          placeholder="Aarav Sharma"
          value={formData.fullName}
          onChange={handleChange}
          error={fieldErrors.fullName}
        />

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
          autoComplete="new-password"
          placeholder="At least 6 characters"
          helperText="Passwords are hashed securely on the server with bcrypt."
          value={formData.password}
          onChange={handleChange}
          error={fieldErrors.password}
        />

        <Button type="submit" loading={submitting} className="mt-2 w-full" size="lg">
          {submitting ? "Creating account..." : "Create Folio account"}
        </Button>

        <p className="pt-2 text-center text-xs text-ink-muted">
          Already have an account?{" "}
          <Link
            to="/login"
            state={location.state}
            className="font-medium text-accent underline underline-offset-4 hover:text-accent-hover"
          >
            Sign in instead
          </Link>
        </p>
      </form>
    </AuthEditorialShell>
  );
}
