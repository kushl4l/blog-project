import { useId, useState } from "react";
import Avatar from "../ui/Avatar";
import Button from "../ui/Button";
import ErrorBanner from "../ui/ErrorBanner";

/**
 * Top-level comment composer placed beneath the essay.
 */
export default function CommentForm({ user, onSubmit }) {
  const inputId = useId();
  const [content, setContent] = useState("");
  const [validationError, setValidationError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmed = content.trim();

    if (!trimmed) {
      setValidationError("Please write a comment before posting.");
      return;
    }

    setValidationError("");
    setSubmitError("");
    setSubmitting(true);

    try {
      await onSubmit(trimmed);
      setContent("");
    } catch (errMessage) {
      setSubmitError(
        typeof errMessage === "string"
          ? errMessage
          : "Could not post your comment. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-2xl border border-hairline bg-surface p-5 shadow-card"
    >
      <div className="flex items-center gap-2.5">
        <Avatar
          name={user?.fullName || "Reader"}
          imageUrl={user?.profileImageURL}
          size="sm"
        />
        <label htmlFor={inputId} className="text-xs font-medium text-ink-muted">
          Responding as <span className="font-semibold text-ink">{user?.fullName}</span>
        </label>
      </div>

      {submitError && (
        <div className="mt-3">
          <ErrorBanner message={submitError} onDismiss={() => setSubmitError("")} />
        </div>
      )}

      <div className="mt-3">
        <textarea
          id={inputId}
          rows={3}
          value={content}
          disabled={submitting}
          onChange={(e) => {
            setContent(e.target.value);
            if (validationError) setValidationError("");
            if (submitError) setSubmitError("");
          }}
          placeholder="Share a thoughtful note or perspective on this essay..."
          aria-invalid={Boolean(validationError)}
          className={`w-full resize-y rounded-xl border bg-paper px-3.5 py-2.5 text-sm leading-relaxed text-ink placeholder:text-ink-faint/80 transition focus:bg-surface focus:outline-none ${
            validationError
              ? "border-danger focus:border-danger focus:ring-2 focus:ring-danger/15"
              : "border-hairline-strong focus:border-ink focus:ring-2 focus:ring-ink/10"
          }`}
        />
        {validationError && (
          <p className="mt-1.5 text-xs text-danger">{validationError}</p>
        )}
      </div>

      <div className="mt-3 flex items-center justify-end">
        <Button type="submit" size="sm" loading={submitting}>
          {submitting ? "Posting..." : "Post Comment"}
        </Button>
      </div>
    </form>
  );
}
