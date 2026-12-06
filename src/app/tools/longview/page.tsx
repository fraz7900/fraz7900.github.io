import type { Metadata } from "next";
import Link from "next/link";
import { EvidencePanel, SHARES_EVIDENCE_ID, evidenceId } from "@/components/longview/EvidencePanel";
import { PortfolioComparison } from "@/components/longview/PortfolioComparison";
import { ValuationExplorer } from "@/components/longview/ValuationExplorer";
import { SectionLabel } from "@/components/SectionLabel";
import demoData from "@/content/longview-demo.json";
import { formatDate, parseLongviewDemo, type LongviewDemo } from "@/lib/longview";

export const metadata: Metadata = {
  title: "Longview research demo",
  description:
    "A historical research snapshot of Microsoft: what a reference price assumes about cash-flow growth, the SEC filing rows behind it, and how an illustrated purchase changes a synthetic portfolio’s risk.",
};

const result = parseLongviewDemo(demoData);

function PriceDate({ demo }: { demo: LongviewDemo }) {
  const { reference_price: price } = demo;
  if (price.date_status === "confirmed" && price.date) {
    return <>Closing price on {formatDate(price.date)}, {price.currency}</>;
  }
  // data-to-confirm blocks publishing (scripts/check-publish-ready.mjs) until the date is verified.
  return (
    <span data-to-confirm="Longview reference price trading date">
      Historical reference close, {price.currency}; trading date not yet confirmed
    </span>
  );
}

function Methodology({ demo }: { demo: LongviewDemo }) {
  const documents = [...new Map(demo.citations.map((c) => [c.document_url, c])).values()];
  return (
    <section aria-labelledby="method-heading" className="flex max-w-3xl flex-col gap-5">
      <SectionLabel index="04">method</SectionLabel>
      <h2 id="method-heading" className="font-display text-2xl font-semibold text-ink">
        How the numbers are made
      </h2>
      <dl className="flex flex-col gap-4">
        {demo.methodology.map((item) => (
          <div key={item.title}>
            <dt className="text-sm font-medium text-ink">{item.title}</dt>
            <dd className="mt-1 text-sm leading-relaxed text-muted">{item.body}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-medium text-ink">Limits</h3>
        <ul className="flex list-disc flex-col gap-1 pl-5 text-sm leading-relaxed text-muted">
          {demo.limitations.map((limit) => (
            <li key={limit}>{limit}</li>
          ))}
        </ul>
      </div>
      <p className="text-sm leading-relaxed text-muted">
        Sources:{" "}
        {documents.map((doc, index) => (
          <span key={doc.document_url}>
            {index > 0 && " · "}
            <a href={doc.document_url} className="link-accent" rel="noreferrer">
              Microsoft {doc.form} ({doc.accession})
            </a>
          </span>
        ))}
        . Figures are computed by the Longview Python engine, tested against hand calculations, and exported to
        this page as static data. The page makes no requests to the SEC, a brokerage or an AI service.
      </p>
    </section>
  );
}

function Unavailable({ reason }: { reason: string }) {
  return (
    <div role="status" className="rounded-xl border border-amber/60 bg-card p-6 text-ink">
      <p className="font-medium">The research snapshot can’t be shown.</p>
      <p className="mt-2 text-sm text-muted">Reason: {reason}. The data needs to be re-exported from the Longview engine.</p>
    </div>
  );
}

export default function LongviewPage() {
  return (
    <div className="page-container flex flex-col gap-14 py-12 sm:py-16">
      <header className="flex max-w-3xl flex-col gap-4">
        <SectionLabel>Tool · historical snapshot</SectionLabel>
        <h1 className="font-display text-5xl font-semibold tracking-tight text-ink sm:text-6xl">Longview</h1>
        {result.ok ? (
          <p className="text-lg leading-relaxed text-ink/85">
            {result.demo.issuer.name} ({result.demo.issuer.ticker}): what a reference price assumes about future cash
            flow, the SEC filing rows behind those numbers, and how an illustrated purchase changes a synthetic
            portfolio’s risk. Evidence through the 10-Q filed {formatDate(result.demo.dates.latest_filing)}; trailing
            twelve months to {formatDate(result.demo.dates.trailing_period_end)}.
          </p>
        ) : (
          <p className="text-lg leading-relaxed text-ink/85">A filing-first equity research demo.</p>
        )}
        <p className="text-sm text-muted">
          A research illustration, not investment advice. It is not monitored or updated.{" "}
          <Link href="/work/product-management/" className="link-accent">
            Back to the product portfolio
          </Link>
        </p>
      </header>

      {result.ok ? (
        <>
          <ValuationExplorer
            presets={result.demo.presets}
            defaultPresetId={result.demo.default_preset}
            price={result.demo.reference_price.value}
            priceDate={<PriceDate demo={result.demo} />}
            adjustedProxy={result.demo.cash_bridge.adjusted_proxy}
            shares={result.demo.shares.value}
            trailingEnd={result.demo.dates.trailing_period_end}
            proxyEvidenceIds={result.demo.cash_bridge.lines.map((line) => evidenceId(line.id))}
            sharesEvidenceId={SHARES_EVIDENCE_ID}
            evidence={<EvidencePanel demo={result.demo} />}
          />
          <section aria-labelledby="portfolio-heading" className="flex flex-col gap-5">
            <SectionLabel index="03">portfolio</SectionLabel>
            <h2 id="portfolio-heading" className="font-display text-2xl font-semibold text-ink">
              An illustrated purchase, and what funds it
            </h2>
            <PortfolioComparison demo={result.demo} />
          </section>
          <Methodology demo={result.demo} />
        </>
      ) : (
        <Unavailable reason={result.reason} />
      )}
    </div>
  );
}
