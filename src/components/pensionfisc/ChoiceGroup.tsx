"use client";

import { useId } from "react";

export interface Choice<T extends string | number | boolean> {
  readonly value: T;
  readonly label: string;
  /** Short qualifier shown under the label, e.g. "current rule". */
  readonly hint?: string;
}

interface ChoiceGroupProps<T extends string | number | boolean> {
  readonly legend: string;
  readonly choices: readonly Choice<T>[];
  readonly value: T;
  readonly onChange: (value: T) => void;
  /** Called with a choice while the mouse is over an unselected pill, and with null when it leaves. Pointer only. */
  readonly onPreview?: (value: T | null) => void;
}

/** A labelled radio group in the pill style used across the site tools. */
export function ChoiceGroup<T extends string | number | boolean>({ legend, choices, value, onChange, onPreview }: ChoiceGroupProps<T>) {
  const name = useId();
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-medium text-ink">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {choices.map((choice) => (
          <label
            key={String(choice.value)}
            onPointerEnter={(event) => {
              if (onPreview && event.pointerType === "mouse" && choice.value !== value) onPreview(choice.value);
            }}
            onPointerLeave={(event) => {
              if (onPreview && event.pointerType === "mouse") onPreview(null);
            }}
            className="flex cursor-pointer items-center gap-2 rounded-lg border border-line bg-card px-3 py-2 text-sm text-ink has-[:checked]:border-accent has-[:checked]:bg-accent-soft has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent"
          >
            <input
              type="radio"
              name={name}
              value={String(choice.value)}
              checked={choice.value === value}
              onChange={() => onChange(choice.value)}
              className="accent-accent"
            />
            <span>
              {choice.label}
              {choice.hint && <span className="block text-xs text-muted">{choice.hint}</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
