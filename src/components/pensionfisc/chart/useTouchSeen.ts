"use client";

import { useCallback, useState, type PointerEvent } from "react";

/**
 * Remembers that a finger touched the chart, so a Clear button can be offered: a touch value stays after the finger lifts,
 * while a mouse value disappears when the pointer leaves (so a Clear button for it could never be reached).
 */
export function useTouchSeen(): {
  readonly touched: boolean;
  readonly resetTouched: () => void;
  readonly onPointerDownCapture: (event: PointerEvent<HTMLElement>) => void;
} {
  const [touched, setTouched] = useState(false);
  const onPointerDownCapture = useCallback((event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === "touch") setTouched(true);
  }, []);
  const resetTouched = useCallback(() => setTouched(false), []);
  return { touched, resetTouched, onPointerDownCapture };
}
