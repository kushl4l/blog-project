/**
 * Editorial date, reading-time, and excerpt formatting helpers.
 */

export function formatEditorialDate(isoString) {
  if (!isoString) return "";

  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function formatEditorialDateTime(isoString) {
  if (!isoString) return "";

  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function estimateReadingTime(bodyText = "") {
  const words = bodyText.trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / 200));
  return `${minutes} min read`;
}

export function createExcerpt(bodyText = "", maxLength = 155) {
  const normalized = bodyText.replace(/\s+/g, " ").trim();
  if (!normalized) return "";
  if (normalized.length <= maxLength) return normalized;

  const sliced = normalized.slice(0, maxLength);
  const lastSpaceIndex = sliced.lastIndexOf(" ");
  const cleanCut = lastSpaceIndex > maxLength * 0.6 ? sliced.slice(0, lastSpaceIndex) : sliced;

  return `${cleanCut.trim()}...`;
}
