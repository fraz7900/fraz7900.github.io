import { SectionLabel } from "@/components/SectionLabel";

const METHOD = [
  {
    title: "Where the numbers come from",
    body: "A Python engine (pensionfisc) computes every figure from public documents: Finance Division office memoranda on pension increases, Pakistan Bureau of Statistics CPI, the State Bank of Pakistan's 2020 pension special section, the Budget in Brief 2026-27, the Statistical Bulletin of Federal Government Employees 2019-20, and IMF World Economic Outlook and World Bank GDP series. The results are exported to this page as static data; the page makes no requests and does no costing in the browser.",
  },
  {
    title: "How it was checked",
    body: "Each checkpoint figure is reproduced by an automated test or a single audit script, and the pass criteria were fixed before each run. Failures are kept in the audit log, not tuned away.",
  },
] as const;

const LIMITS = [
  "This is an illustrative scenario tool, not an official estimate and not the Government of Pakistan's, the IMF's or an actuary's costing. It does not reproduce or check any official figure.",
  "Only public sources are used. No government working papers or internal data enter the engine's public outputs, and armed-forces pensions appear only inside the aggregate budget line.",
  "The costing panel models one civil retiree (BPS-16 maximum). There are no public pensioner counts, so nothing here is scaled to the number of pensioners, and no rupee savings are claimed for any option.",
  "Two rules for retirees from FY27 are unverified: whether increases before 2022 are retained beyond those the 2026 O.M. names (2022, 2025 and the new 7%), and how the medical allowance is treated. They are costed separately, and the result for the commuted share depends on them. The July 2026 pay-scale revision is inside the 24-month averaging window and therefore inside the headline cost.",
  "The financing view starts from the FY27 budget, adds a residual stock growth fitted on six volatile public years (FY21 classification break, provisional FY26), and holds net revenue at a constant share of GDP. Its direction depends on stock growth, real GDP growth and how far increases keep pace with inflation; in the default scenario the share falls partly because pensions lose real value.",
  "Increases are modelled as annual steps. From 1 January 2025 each increase is a share of a fixed baseline pension, so increases add up rather than compound. The same O.M. says the baseline will be reviewed by the Pay and Pension Committee every three years. The default assumes no review over the whole horizon; the middle choice, an assumed reading of that sentence, resets the baseline to the pension being drawn every three years from the first review in 2028, which raises both the lifetime cost and the later share of revenue materially; compounding is shown as an upper bound. Results are also very sensitive to the discount rate and to the mortality table.",
  "The Rs1,169 bn starting point is a budget figure for the whole federal pension line: it includes military pensions and a small Federal Pension Fund item, while the DC addition covers civil staff only. Starting from the FY26 provisional actual instead would put FY47 about a quarter of a point lower.",
  "About 70% of the Rs1,169 bn line is military pensions, and military and civil pension stocks need not grow at the same rate. Splitting the line using the published military and civil budget lines gives almost the same path, but those lines do not pin down either growth rate: each point of military stock growth moves the FY47 figure by roughly 0.6 to 0.7 points of net revenue, so read the FY37 and FY47 values as a range, not a point.",
  "Present values use a nominal discount rate and a population life table, not the experience of pensioners, and they are not the cost to government. The restored commuted portion is assumed to receive the same increases as the pension.",
  "The DC transition path holds the 2019-20 civil headcount flat and applies the 2026 pay scales (uprated with CPI in the financing view); it is a cash-flow view, not an actuarial valuation.",
] as const;

export function Method({ extraLimits = [] }: { extraLimits?: readonly string[] }) {
  return (
    <section aria-labelledby="method-heading" className="flex max-w-3xl flex-col gap-5">
      <SectionLabel index="05">method</SectionLabel>
      <h2 id="method-heading" className="font-display text-2xl font-semibold text-ink">How the numbers are made</h2>
      <dl className="flex flex-col gap-4">
        {METHOD.map((item) => (
          <div key={item.title}>
            <dt className="text-sm font-medium text-ink">{item.title}</dt>
            <dd className="mt-1 text-sm leading-relaxed text-muted">{item.body}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-medium text-ink">Limits</h3>
        <ul className="flex list-disc flex-col gap-1 pl-5 text-sm leading-relaxed text-muted">
          {[...LIMITS, ...extraLimits].map((limit) => (
            <li key={limit}>{limit}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
