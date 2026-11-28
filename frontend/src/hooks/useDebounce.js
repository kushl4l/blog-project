import { useEffect, useState } from "react";

/**
 * Delays updating a value until the user pauses typing for `delayMs`.
 * Prevents firing a `GET /blog?search=...` request on every single keystroke.
 */
export function useDebounce(value, delayMs = 350) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [value, delayMs]);

  return debouncedValue;
}
