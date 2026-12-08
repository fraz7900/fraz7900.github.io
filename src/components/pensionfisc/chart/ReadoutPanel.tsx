export interface ReadoutRow {
  readonly label: string;
  readonly value: string;
}

interface ReadoutPanelProps {
  /** For example "FY37 · scenario". Never "forecast". */
  readonly title: string;
  readonly rows: readonly ReadoutRow[];
  readonly note?: string;
  /**
   * The "Linked to FY37 from the other chart" line. Leave undefined for a chart with no link; pass null to keep an empty
   * one-line slot so the panel does not change height when a link appears.
   */
  readonly linkedNote?: string | null;
  /** Shown as a Clear button when a touch or pinned value is held. */
  readonly onClear?: () => void;
}

/** A fixed readout above the plot. It is not a live region: the chart's slider value carries the spoken text. */
export function ReadoutPanel({ title, rows, note, linkedNote, onClear }: ReadoutPanelProps) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-line bg-line/20 px-4 py-3">
      <div className="flex min-h-5 items-center justify-between gap-3">
        <p className="min-w-0 truncate font-mono text-xs uppercase tracking-wide text-muted">{title}</p>
        {onClear && (
          <button type="button" onClick={onClear} className="rounded px-2 py-0.5 text-xs text-accent underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
            Clear
          </button>
        )}
      </div>
      {linkedNote !== undefined && (
        <p data-testid="shared-note" className="min-h-4 text-xs leading-4 text-muted">{linkedNote}</p>
      )}
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
        {rows.map((row) => (
          <div key={row.label} className="min-w-0">
            <dt className="text-xs text-muted">{row.label}</dt>
            <dd className="font-mono text-sm tabular-nums text-ink">{row.value}</dd>
          </div>
        ))}
      </dl>
      {note && <p className="text-xs leading-relaxed text-muted">{note}</p>}
    </div>
  );
}
