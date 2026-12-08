"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** A debounced screen-reader announcement for committed changes (a radio, a pin, a clear), not for every pointer move. */
export function useLiveAnnounce(delayMs = 500): { readonly message: string; readonly announce: (text: string) => void } {
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const announce = useCallback(
    (text: string) => {
      if (timer.current !== null) clearTimeout(timer.current);
      timer.current = setTimeout(() => setMessage(text), delayMs);
    },
    [delayMs],
  );
  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current);
    },
    [],
  );
  return { message, announce };
}

export function LiveRegion({ message }: { readonly message: string }) {
  return (
    <p aria-live="polite" aria-atomic="true" className="sr-only">
      {message}
    </p>
  );
}
