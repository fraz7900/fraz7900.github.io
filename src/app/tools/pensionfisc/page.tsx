import type { Metadata } from "next";
import Link from "next/link";
import { FinancingExplorer } from "@/components/pensionfisc/FinancingExplorer";
import { Method } from "@/components/pensionfisc/Method";
import { IndexationTracker } from "@/components/pensionfisc/IndexationTracker";
import { OptionExplorer } from "@/components/pensionfisc/OptionExplorer";
import { TransitionExplorer } from "@/components/pensionfisc/TransitionExplorer";
import { SharedYearProvider } from "@/components/pensionfisc/chart/SharedYear";
import { SectionLabel } from "@/components/SectionLabel";
import demoData from "@/content/pensionfisc-demo.json";
import { parsePensionfiscDemo } from "@/lib/pensionfisc";

export const metadata: Metadata = {
  title: "pensionfisc: a pension-reform costing demo",
  description:
    "A scenario tool built from public data: federal pension increases against a CPI rule, what pension design options cost per retiree, the pension bill against revenue over twenty years, and employer payments into a defined-contribution scheme.",
};

const result = parsePensionfiscDemo(demoData);

function Unavailable({ reason }: { reason: string }) {
  return (
    <div role="status" className="rounded-xl border border-amber/60 bg-card p-6 text-ink">
      <p className="font-medium">The demo can’t be shown.</p>
      <p className="mt-2 text-sm text-muted">Reason: {reason}. The data needs to be re-exported from the pensionfisc engine.</p>
    </div>
  );
}

export default function PensionfiscPage() {
  return (
    <div className="page-container flex flex-col gap-14 py-12 sm:py-16">
      <header className="flex max-w-3xl flex-col gap-4">
        <SectionLabel>Tool · scenario demo</SectionLabel>
        <h1 className="font-display text-5xl font-semibold tracking-tight text-ink sm:text-6xl">pensionfisc</h1>
        <p className="text-lg leading-relaxed text-ink/85">
          A costing toolkit for public pension reform, with Pakistan&rsquo;s federal civil-service scheme as the reference
          case. Every figure below is computed from public sources by a tested Python engine and shown here as static data.
        </p>
        <p className="rounded-lg border border-line bg-card px-4 py-3 text-sm text-muted">
          {result.ok ? result.demo.status : "Illustrative scenario tool; not an official estimate."} It is not the
          Government of Pakistan&rsquo;s costing and does not reproduce any official model.{" "}
          <Link href="/work/pension-reform/" className="link-accent">Back to the pension-reform case study</Link>
        </p>
      </header>

      {result.ok ? (
        <>
          <section aria-labelledby="indexation-heading" className="flex flex-col gap-5">
            <SectionLabel index="01">indexation</SectionLabel>
            <h2 id="indexation-heading" className="font-display text-2xl font-semibold text-ink">
              Granted increases against a CPI rule
            </h2>
            <IndexationTracker panel={result.demo.indexation} />
          </section>
          <section aria-labelledby="options-heading" className="flex flex-col gap-5">
            <SectionLabel index="02">design options</SectionLabel>
            <h2 id="options-heading" className="font-display text-2xl font-semibold text-ink">
              What one new retiree costs under each design option
            </h2>
            <OptionExplorer panel={result.demo.options} />
          </section>
          <SharedYearProvider>
          <section aria-labelledby="financing-heading" className="flex flex-col gap-5">
            <SectionLabel index="03">financing</SectionLabel>
            <h2 id="financing-heading" className="font-display text-2xl font-semibold text-ink">
              The pension bill against revenue over twenty years
            </h2>
            <FinancingExplorer panel={result.demo.financing} />
          </section>
          <section aria-labelledby="transition-heading" className="flex flex-col gap-5">
            <SectionLabel index="04">transition</SectionLabel>
            <h2 id="transition-heading" className="font-display text-2xl font-semibold text-ink">
              What the defined-contribution scheme costs the employer
            </h2>
            <TransitionExplorer panel={result.demo.transition} />
          </section>
          </SharedYearProvider>
          <Method />
        </>
      ) : (
        <Unavailable reason={result.reason} />
      )}
    </div>
  );
}
