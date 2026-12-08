"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { clampIndex, indexAtRatio, ratioFromClientX, stepIndex } from "@/lib/chartScrub";

/** A touch must travel this far (px) before it counts as a swipe or a drag. */
const TOUCH_INTENT_PX = 8;

interface TouchGesture {
  readonly startX: number;
  readonly startY: number;
  /** "undecided" until the finger has moved; "scrub" for a mostly horizontal drag; "scroll" for a vertical swipe. */
  readonly mode: "undecided" | "scrub" | "scroll";
  /** The value to restore if the browser cancels the gesture. */
  readonly previous: number | null;
}

export interface UseScrubOptions {
  /** Number of evenly spaced points on the x axis. */
  readonly count: number;
  /** Index shown when nothing is hovered or pinned, for example the last year. */
  readonly fallback: number;
  /** Controlled mode for linked views: the active index, owned by a parent. */
  readonly index?: number | null;
  readonly onIndexChange?: (index: number | null) => void;
}

export interface ScrubSurfaceProps {
  readonly ref: React.RefObject<HTMLDivElement | null>;
  readonly onPointerDown: (event: PointerEvent<HTMLDivElement>) => void;
  readonly onPointerMove: (event: PointerEvent<HTMLDivElement>) => void;
  readonly onPointerUp: (event: PointerEvent<HTMLDivElement>) => void;
  readonly onPointerCancel: (event: PointerEvent<HTMLDivElement>) => void;
  readonly onPointerLeave: (event: PointerEvent<HTMLDivElement>) => void;
  readonly onClick: (event: React.MouseEvent<HTMLDivElement>) => void;
  readonly onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
  readonly onBlur: () => void;
}

export interface ScrubState {
  /** The hovered, touched or keyboard-selected index, if any. */
  readonly active: number | null;
  /** The index fixed by a click or Enter, which survives other changes. */
  readonly pinned: number | null;
  /** What to display: active, else pinned, else the fallback. */
  readonly shown: number;
  readonly setActive: (index: number | null) => void;
  readonly setPinned: (index: number | null) => void;
  readonly clear: () => void;
  readonly surfaceProps: ScrubSurfaceProps;
}

/**
 * Pointer, touch and keyboard scrubbing for an evenly spaced series.
 * Pointer moves are coalesced to one update per animation frame, and state changes only when the whole index changes.
 */
export function useScrub({ count, fallback, index, onIndexChange }: UseScrubOptions): ScrubState {
  const ref = useRef<HTMLDivElement | null>(null);
  const frame = useRef<number | null>(null);
  const pendingX = useRef(0);
  const lastPointer = useRef<string>("mouse");
  const gesture = useRef<TouchGesture | null>(null);
  const controlled = onIndexChange !== undefined;
  const [localActive, setLocalActive] = useState<number | null>(null);
  const [pinned, setPinned] = useState<number | null>(null);
  const active = controlled ? (index ?? null) : localActive;

  const setActive = useCallback(
    (next: number | null) => {
      if (controlled) onIndexChange(next);
      else setLocalActive(next);
    },
    [controlled, onIndexChange],
  );

  const activeValue = active;
  const shown = clampIndex(active ?? pinned ?? fallback, count);

  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    },
    [],
  );

  const scrubTo = useCallback(
    (clientX: number) => {
      pendingX.current = clientX;
      if (frame.current !== null) return;
      frame.current = requestAnimationFrame(() => {
        frame.current = null;
        const rect = ref.current?.getBoundingClientRect();
        if (!rect) return;
        setActive(indexAtRatio(ratioFromClientX(pendingX.current, rect), count));
      });
    },
    [count, setActive],
  );

  const clear = useCallback(() => {
    setActive(null);
    setPinned(null);
  }, [setActive]);

  const cancelPending = useCallback(() => {
    if (frame.current === null) return;
    cancelAnimationFrame(frame.current);
    frame.current = null;
  }, []);

  const surfaceProps: ScrubSurfaceProps = {
    ref,
    onPointerDown: (event) => {
      lastPointer.current = event.pointerType;
      if (event.pointerType === "touch") {
        gesture.current = { startX: event.clientX, startY: event.clientY, mode: "undecided", previous: activeValue };
      }
    },
    onPointerMove: (event) => {
      lastPointer.current = event.pointerType;
      if (event.pointerType !== "touch") {
        scrubTo(event.clientX);                           // a mouse or pen hovers
        return;
      }
      const g = gesture.current;
      if (!g || g.mode === "scroll") return;
      if (g.mode === "scrub") {
        scrubTo(event.clientX);
        return;
      }
      const dx = Math.abs(event.clientX - g.startX);
      const dy = Math.abs(event.clientY - g.startY);
      if (Math.max(dx, dy) < TOUCH_INTENT_PX) return;
      if (dy > dx) {
        gesture.current = { ...g, mode: "scroll" };     // a vertical swipe belongs to the page
        return;
      }
      gesture.current = { ...g, mode: "scrub" };
      event.currentTarget.setPointerCapture?.(event.pointerId);
      scrubTo(event.clientX);
    },
    onPointerUp: (event) => {
      const g = gesture.current;
      gesture.current = null;
      if (event.pointerType === "touch" && g?.mode === "undecided") scrubTo(event.clientX);   // a tap
    },
    onPointerCancel: () => {
      const g = gesture.current;
      gesture.current = null;
      cancelPending();
      if (g && g.mode !== "undecided") setActive(g.previous);
    },
    onPointerLeave: (event) => {
      if (event.pointerType === "touch") return;          // a touch value stays until it is cleared
      cancelPending();                                    // a queued move must not re-set the value after the exit
      setActive(null);
    },
    onClick: () => {
      if (lastPointer.current === "touch" || lastPointer.current === "keyboard") return;
      setPinned((current) => (current === shown ? null : shown));
    },
    onKeyDown: (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        setPinned((current) => (current === shown ? null : shown));
        return;
      }
      const step = stepIndex(shown, event.key, count);
      if (step === undefined) return;
      event.preventDefault();
      if (step === "clear") clear();
      else setActive(step);
    },
    onBlur: () => {
      if (lastPointer.current === "keyboard") setActive(null);
    },
  };
  const withKeyboardMark: ScrubSurfaceProps = {
    ...surfaceProps,
    onKeyDown: (event) => {
      lastPointer.current = "keyboard";
      surfaceProps.onKeyDown(event);
    },
  };

  return { active, pinned, shown, setActive, setPinned, clear, surfaceProps: withKeyboardMark };
}
