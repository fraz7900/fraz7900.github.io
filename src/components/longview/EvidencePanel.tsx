import {
  ROLE_LABEL,
  findCitation,
  formatDate,
  formatShares,
  formatUsdMillions,
  type Citation,
  type LongviewDemo,
} from "@/lib/longview";

export const evidenceId = (lineId: string) => `evidence-${lineId}`;
export const SHARES_EVIDENCE_ID = "evidence-shares";

function MissingEvidence({ id }: { id: string }) {
  return (
    <p role="status" className="rounded-md border border-amber/60 bg-paper p-3 text-sm text-amber">
      Needs review: evidence reference <span className="font-mono">{id}</span> is missing from the data.
    </p>
  );
}

function CitationDetail({ citation, role, formatValue }: { citation: Citation; role: string; formatValue: (v: number) => string }) {
  return (
    <div className="flex flex-col gap-1 border-t border-line pt-3 first:border-t-0 first:pt-0">
      <p className="flex flex-wrap justify-between gap-x-3 text-sm">
        <span className="text-ink">{role}</span>
        <span className="font-mono tabular-nums text-ink">{formatValue(citation.value)}</span>
      </p>
      <p className="text-xs leading-relaxed text-muted">
        {formatDate(citation.period_start)} to {formatDate(citation.period_end)} · {citation.section}, row “{citation.row_label}” ·{" "}
        <span className="font-mono">{citation.concept}</span>
      </p>
      <p className="text-xs leading-relaxed text-muted">
        <a href={citation.document_url} className="link-accent" rel="noreferrer">
          {citation.form} filed {formatDate(citation.filed)}
          <span className="sr-only"> (SEC filing document)</span>
        </a>{" "}
        · accession{" "}
        <a href={citation.filing_index_url} className="link-accent font-mono" rel="noreferrer">
          {citation.accession}
        </a>
      </p>
    </div>
  );
}

function Disclosure({ id, title, value, children }: { id: string; title: string; value: string; children: React.ReactNode }) {
  return (
    <details id={id} className="group scroll-mt-24 rounded-lg border border-line bg-paper">
      <summary className="flex cursor-pointer list-none flex-wrap items-baseline justify-between gap-x-3 gap-y-1 rounded-lg p-3 hover:bg-card">
        <span className="text-sm font-medium text-ink">
          <span aria-hidden="true" className="mr-2 inline-block font-mono text-accent transition-transform group-open:rotate-90">
            ›
          </span>
          {title}
        </span>
        <span className="font-mono text-sm tabular-nums text-ink">{value}</span>
      </summary>
      <div className="flex flex-col gap-3 px-3 pb-3">{children}</div>
    </details>
  );
}

export function EvidencePanel({ demo }: { demo: LongviewDemo }) {
  const bridge = demo.cash_bridge;
  const sharesCitation = findCitation(demo, demo.shares.citation_id);
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm leading-relaxed text-muted">
        Trailing twelve months to {formatDate(bridge.period_end)}, built from the fiscal-year 10-K plus the latest
        10-Q, minus the same quarter a year earlier. Open a line to see each SEC row.
      </p>
      {bridge.lines.map((line) => (
        <Disclosure key={line.id} id={evidenceId(line.id)} title={line.label} value={formatUsdMillions(line.trailing)}>
          {line.components.map((component) => {
            const citation = findCitation(demo, component.citation_id);
            return citation ? (
              <CitationDetail key={component.citation_id} citation={citation} role={ROLE_LABEL[component.role]} formatValue={formatUsdMillions} />
            ) : (
              <MissingEvidence key={component.citation_id} id={component.citation_id} />
            );
          })}
        </Disclosure>
      ))}
      <Disclosure id={SHARES_EVIDENCE_ID} title="Diluted weighted-average shares" value={formatShares(demo.shares.value)}>
        {sharesCitation ? (
          <CitationDetail citation={sharesCitation} role="Quarter used for per-share values" formatValue={formatShares} />
        ) : (
          <MissingEvidence id={demo.shares.citation_id} />
        )}
      </Disclosure>
      <dl className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2 rounded-lg border border-line bg-card p-4 text-sm">
        <dt className="text-muted">Raw proxy (operating cash − capex)</dt>
        <dd className="text-right font-mono tabular-nums text-ink">{formatUsdMillions(bridge.raw_proxy)}</dd>
        <dt className="text-ink">Adjusted proxy (also − stock comp − lease principal)</dt>
        <dd className="text-right font-mono font-semibold tabular-nums text-accent">{formatUsdMillions(bridge.adjusted_proxy)}</dd>
      </dl>
    </div>
  );
}
