import { useEffect } from "react";
import { createPortal } from "react-dom";
import Button from "./Button";

/**
 * Accessible confirmation dialog for destructive actions (deleting essays or comments).
 *
 * Rendered via `createPortal` directly into `document.body` so ancestor
 * transforms, animations (`animate-editorial-in`), or `overflow` rules never
 * break viewport-centered `position: fixed` placement.
 */
export default function ConfirmModal({
  isOpen,
  title,
  description,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  confirmVariant = "danger",
  loading = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event) {
      if (event.key === "Escape" && !loading) {
        onCancel?.();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, loading, onCancel]);

  if (!isOpen) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto p-4"
    >
      {/* Viewport Backdrop */}
      <div
        aria-hidden="true"
        onClick={() => {
          if (!loading) onCancel?.();
        }}
        className="fixed inset-0 bg-ink/45 backdrop-blur-[2px] transition-opacity"
      />

      {/* Centered Dialog Panel */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 w-full max-w-md rounded-2xl border border-hairline bg-surface p-6 shadow-elevated animate-editorial-in"
      >
        <h2
          id="confirm-modal-title"
          className="font-serif text-2xl font-medium text-ink"
        >
          {title}
        </h2>

        {description && (
          <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
            {description}
          </p>
        )}

        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <Button
            type="button"
            variant="secondary"
            disabled={loading}
            onClick={onCancel}
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={confirmVariant}
            loading={loading}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
