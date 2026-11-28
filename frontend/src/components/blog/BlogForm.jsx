import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { estimateReadingTime } from "../../utils/formatDate";
import Button from "../ui/Button";
import ErrorBanner from "../ui/ErrorBanner";

const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const ALLOWED_EXTENSION_PATTERN = /\.(jpe?g|png|webp)$/i;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

function formatFileSize(bytes) {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Shared editorial essay composer used by CreateBlogPage and EditBlogPage.
 *
 * Handles:
 * - Required field validation (`title` and `body`)
 * - Client-side validation matching backend Multer formats (`jpg`, `jpeg`, `png`, `webp`)
 * - Live local preview (`URL.createObjectURL`) with proper memory cleanup
 * - Preserving existing Cloudinary image during Edit when no replacement is selected
 */
export default function BlogForm({
  mode = "create",
  initialValues = { title: "", body: "", coverImageURL: "" },
  submitting = false,
  serverError = "",
  onDismissError,
  onSubmit,
  cancelTo = "/",
}) {
  const isEditMode = mode === "edit";
  const titleId = useId();
  const bodyId = useId();
  const fileInputId = useId();
  const fileInputRef = useRef(null);

  const [title, setTitle] = useState(initialValues.title || "");
  const [body, setBody] = useState(initialValues.body || "");
  const [selectedFile, setSelectedFile] = useState(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState("");
  const [existingImageFailed, setExistingImageFailed] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const [fieldErrors, setFieldErrors] = useState({});

  // Sync initialValues if edit page finishes loading after mount.
  useEffect(() => {
    setTitle(initialValues.title || "");
    setBody(initialValues.body || "");
    setExistingImageFailed(false);
  }, [initialValues.title, initialValues.body, initialValues.coverImageURL]);

  // Create and revoke object URL whenever a new cover image file is chosen.
  useEffect(() => {
    if (!selectedFile) {
      setLocalPreviewUrl("");
      return undefined;
    }

    const objectUrl = URL.createObjectURL(selectedFile);
    setLocalPreviewUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [selectedFile]);

  function validateAndAssignFile(file) {
    if (!file) return;

    const hasValidType = file.type
      ? ALLOWED_MIME_TYPES.has(file.type.toLowerCase())
      : ALLOWED_EXTENSION_PATTERN.test(file.name || "");

    if (!hasValidType || !ALLOWED_EXTENSION_PATTERN.test(file.name || "")) {
      setFieldErrors((prev) => ({
        ...prev,
        coverImage: "Please choose a JPG, JPEG, PNG, or WEBP image.",
      }));
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setFieldErrors((prev) => ({
        ...prev,
        coverImage: "Cover image must be 10 MB or smaller.",
      }));
      return;
    }

    setFieldErrors((prev) => ({ ...prev, coverImage: "" }));
    setSelectedFile(file);
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    validateAndAssignFile(file);
  }

  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    validateAndAssignFile(file);
  }

  function handleClearSelectedFile() {
    setSelectedFile(null);
    setFieldErrors((prev) => ({ ...prev, coverImage: "" }));
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function validateForm() {
    const errors = {};

    if (!title.trim()) {
      errors.title = "Please enter an essay title.";
    }
    if (!body.trim()) {
      errors.body = "Essay content cannot be empty.";
    }

    setFieldErrors((prev) => ({ ...prev, ...errors }));
    return Object.keys(errors).length === 0;
  }

  async function handleFormSubmit(event) {
    event.preventDefault();
    if (!validateForm()) return;

    await onSubmit({
      title: title.trim(),
      body: body.trim(),
      coverImageFile: selectedFile,
    });
  }

  const wordCount = body.trim().split(/\s+/).filter(Boolean).length;
  const readingTime = estimateReadingTime(body);
  const existingCoverUrl =
    !existingImageFailed && initialValues.coverImageURL
      ? initialValues.coverImageURL
      : "";
  const activePreviewUrl = localPreviewUrl || existingCoverUrl;

  return (
    <form onSubmit={handleFormSubmit} noValidate className="space-y-8">
      <ErrorBanner message={serverError} onDismiss={onDismissError} />

      {/* Title Field */}
      <div className="space-y-2">
        <label
          htmlFor={titleId}
          className="block text-xs font-semibold tracking-wider text-ink-muted uppercase"
        >
          Essay Title <span className="text-danger">*</span>
        </label>
        <input
          id={titleId}
          type="text"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (fieldErrors.title) {
              setFieldErrors((prev) => ({ ...prev, title: "" }));
            }
          }}
          placeholder="Give your essay a clear, memorable headline..."
          aria-invalid={Boolean(fieldErrors.title)}
          className={`w-full rounded-xl border bg-surface px-4 py-3.5 font-serif text-2xl font-medium text-ink placeholder:text-ink-faint/60 transition focus:outline-none sm:text-3xl ${
            fieldErrors.title
              ? "border-danger focus:border-danger focus:ring-2 focus:ring-danger/15"
              : "border-hairline-strong focus:border-ink focus:ring-2 focus:ring-ink/10"
          }`}
        />
        {fieldErrors.title && (
          <p className="text-xs text-danger">{fieldErrors.title}</p>
        )}
      </div>

      {/* Cover Image Upload & Preview */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor={fileInputId}
            className="block text-xs font-semibold tracking-wider text-ink-muted uppercase"
          >
            Cover Image <span className="font-normal text-ink-faint">(Optional)</span>
          </label>
          <span className="text-xs text-ink-faint">
            JPG, JPEG, PNG, or WEBP · Up to 10 MB
          </span>
        </div>

        <input
          ref={fileInputRef}
          id={fileInputId}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          className="sr-only"
        />

        {activePreviewUrl ? (
          <div className="overflow-hidden rounded-2xl border border-hairline bg-surface shadow-card">
            <div className="relative aspect-[16/9] max-h-[380px] w-full overflow-hidden bg-surface-subtle">
              <img
                src={activePreviewUrl}
                alt="Cover preview"
                onError={() => {
                  if (!localPreviewUrl) setExistingImageFailed(true);
                }}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline bg-surface px-4 py-3 text-xs">
              <div className="min-w-0">
                {selectedFile ? (
                  <p className="truncate font-medium text-ink">
                    New upload: {selectedFile.name}{" "}
                    <span className="font-normal text-ink-faint">
                      ({formatFileSize(selectedFile.size)})
                    </span>
                  </p>
                ) : (
                  <p className="text-ink-muted">
                    Current cover image — preserved unless you choose a replacement.
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  {selectedFile || isEditMode ? "Replace image" : "Change image"}
                </Button>

                {selectedFile && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleClearSelectedFile}
                  >
                    {isEditMode && existingCoverUrl ? "Revert to existing" : "Remove"}
                  </Button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-10 text-center transition ${
              isDragging
                ? "border-accent bg-accent-soft/40"
                : "border-hairline-strong bg-surface hover:border-ink hover:bg-surface-subtle/60"
            }`}
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-subtle text-ink-muted">
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
                />
              </svg>
            </div>
            <p className="mt-3 text-sm font-medium text-ink">
              Drop a cover image here, or{" "}
              <span className="text-accent underline underline-offset-4">
                browse files
              </span>
            </p>
            <p className="mt-1 text-xs text-ink-faint">
              Uploaded directly to Cloudinary when you publish
            </p>
          </div>
        )}

        {fieldErrors.coverImage && (
          <p className="text-xs text-danger">{fieldErrors.coverImage}</p>
        )}
      </div>

      {/* Essay Body Field */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={bodyId}
            className="block text-xs font-semibold tracking-wider text-ink-muted uppercase"
          >
            Essay Body <span className="text-danger">*</span>
          </label>
          <span className="text-xs text-ink-faint">
            {wordCount} {wordCount === 1 ? "word" : "words"}
            {wordCount > 0 ? ` · ${readingTime}` : ""}
          </span>
        </div>

        <textarea
          id={bodyId}
          rows={14}
          value={body}
          onChange={(e) => {
            setBody(e.target.value);
            if (fieldErrors.body) {
              setFieldErrors((prev) => ({ ...prev, body: "" }));
            }
          }}
          placeholder="Begin writing your essay. Separate paragraphs with a blank line for clean editorial spacing..."
          aria-invalid={Boolean(fieldErrors.body)}
          className={`min-h-[320px] w-full resize-y rounded-xl border bg-surface px-4 py-4 font-serif text-lg leading-[1.78] text-ink placeholder:text-ink-faint/60 transition focus:outline-none ${
            fieldErrors.body
              ? "border-danger focus:border-danger focus:ring-2 focus:ring-danger/15"
              : "border-hairline-strong focus:border-ink focus:ring-2 focus:ring-ink/10"
          }`}
        />
        {fieldErrors.body && (
          <p className="text-xs text-danger">{fieldErrors.body}</p>
        )}
      </div>

      {/* Form Footer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-hairline pt-6">
        <Link to={cancelTo}>
          <Button type="button" variant="ghost" disabled={submitting}>
            Cancel
          </Button>
        </Link>

        <Button type="submit" size="lg" loading={submitting}>
          {submitting
            ? isEditMode
              ? "Saving changes..."
              : "Publishing essay..."
            : isEditMode
            ? "Save changes"
            : "Publish essay"}
        </Button>
      </div>
    </form>
  );
}
