import { useId, useState } from "react";

/**
 * Accessible form input with built-in label, validation feedback,
 * and optional password visibility toggle.
 */
export default function Input({
  label,
  type = "text",
  error = "",
  helperText = "",
  className = "",
  id: providedId,
  ...props
}) {
  const generatedId = useId();
  const inputId = providedId || generatedId;
  const [showPassword, setShowPassword] = useState(false);

  const isPasswordField = type === "password";
  const resolvedType = isPasswordField && showPassword ? "text" : type;

  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-medium tracking-wide text-ink-muted uppercase"
        >
          {label}
        </label>
      )}

      <div className="relative">
        <input
          id={inputId}
          type={resolvedType}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined
          }
          className={`w-full rounded-lg border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-faint/70 transition focus:outline-none ${
            isPasswordField ? "pr-16" : ""
          } ${
            error
              ? "border-danger focus:border-danger focus:ring-2 focus:ring-danger/15"
              : "border-hairline-strong focus:border-ink focus:ring-2 focus:ring-ink/10"
          } ${className}`}
          {...props}
        />

        {isPasswordField && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded px-2 py-1 text-xs font-medium text-ink-muted transition hover:bg-surface-subtle hover:text-ink"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        )}
      </div>

      {error ? (
        <p id={`${inputId}-error`} className="text-xs text-danger">
          {error}
        </p>
      ) : helperText ? (
        <p id={`${inputId}-helper`} className="text-xs text-ink-faint">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}
