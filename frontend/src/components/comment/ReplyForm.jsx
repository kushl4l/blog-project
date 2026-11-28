import { useId, useState } from "react";
import Button from "../ui/Button";

/**
 * Compact inline reply form shown beneath an individual comment or reply.
 */
export default function ReplyForm({ parentAuthorName, onSubmit, onCancel }) {
  const textareaId = useId();
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmed = content.trim();

    if (!trimmed) {
      setError("Please enter a reply before submitting.");
      return;
    }

    setError("");
    setSubmitting(true);

    try {
      await onSubmit(trimmed);
      setContent("");
    } catch (errMessage) {
      setError(
        typeof errMessage === "string"
          ? errMessage
          : "Could not post your reply. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mt-3 rounded-xl border border-hairline bg-paper p-3.5 animate-editorial-in"
    >
      <label
        htmlFor={textareaId}
        className="block text-xs font-medium text-ink-muted"
      >
        Replying to <span className="font-semibold text-ink">{parentAuthorName}</span>
      </label>

      <textarea
        id={textareaId}
        rows={2}
        autoFocus
        value={content}
        disabled={submitting}
        onChange={(e) => {
          setContent(e.target.value);
          if (error) setError("");
        }}
        placeholder={`Write a reply to ${parentAuthorName}...`}
        aria-invalid={Boolean(error)}
        className={`mt-2 w-full resize-y rounded-lg border bg-surface px-3 py-2 text-sm leading-relaxed text-ink placeholder:text-ink-faint/80 transition focus:outline-none ${
          error
            ? "border-danger focus:border-danger focus:ring-2 focus:ring-danger/15"
            : "border-hairline-strong focus:border-ink focus:ring-2 focus:ring-ink/10"
        }`}
      />

      {error && <p className="mt-1 text-xs text-danger">{error}</p>}

      <div className="mt-2.5 flex items-center justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={submitting}
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button type="submit" size="sm" loading={submitting}>
          {submitting ? "Replying..." : "Reply"}
        </Button>
      </div>
    </form>
  );
}
