import type { Metadata } from "next";
import Link from "next/link";
import { SectionLabel } from "@/components/SectionLabel";
import { EhrFeature } from "@/components/product/EhrCase";
import { HiringLensExplorer, ProductCanvas } from "@/components/product/ProductInteractives";
import { PRODUCT_FACTS, PRODUCT_INTRO, PRODUCT_TOOLKIT, PRODUCT_WORK, SOURCE_NOTE, type EvidenceSource } from "@/content/product";
import { SITE, SOCIAL_LINKS } from "@/content/site";

export const metadata: Metadata = {
  title: "Product management portfolio",
  description:
    "Fraz Ahmed’s product management portfolio: taking an EHR-integrated clinical NLP workflow to production, with the product thinking behind each decision.",
};

const EMAIL = SOCIAL_LINKS.find((link) => link.href.startsWith("mailto:"));
const LINKEDIN = SOCIAL_LINKS.find((link) => link.label === "LinkedIn");

function Block({ id, index, title, children }: { id: string; index: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-24">
      <SectionLabel index={index}>{id.replaceAll("-", " ")}</SectionLabel>
      <h2 id={`${id}-heading`} className="mt-3 mb-6 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        {title}
      </h2>
      {children}
    </section>
  );
}

const VISUAL_CASES = [
  {
    title: "PNC Bank (A.T. Kearney): US Banking Fraud & Abuse AI PM Capstone (Aug–Dec 2026)",
    image: "/images/pnc-kearney-us-fraud-architecture.jpg",
    alt: "Five-stage US banking fraud and abuse AI Product Management architecture showing US fraud vectors (check, ACH R10/R29, wire/BEC, card CNP), multi-rail signals, hybrid AI decisioning under Fed SR 11-7, tiered action policy with FFIEC MFA and SAR triage, and US compliance KPIs (Nacha, Reg E, Reg Z).",
    problem: "US fraud losses reached $15.9B in 2025 (FTC Consumer Sentinel) and 76% of organizations faced attempted or actual payments fraud (AFP: 58% check, 30% ACH debit, 25% wire/BEC). At national US retail-bank scale (PNC FY25 SEC filing: $573.6B total assets, ~2,400 branches), overly strict blocks alienate legitimate customers while misses breach statutory and network caps.",
    solution: "Product strategy (NDA-safe summary, Tepper School of Business capstone with A.T. Kearney): layered defense-in-depth combining a deterministic policy rules floor, calibrated ML risk scoring with Fed SR 11-7 validation & drift monitoring, and 5-tier action routing (ALLOW → FFIEC Step-Up MFA → Hold/Verify → HITL Manual Review → Block & FinCEN SAR Triage).",
    skills: "US banking fraud strategy · Reg E (12 CFR §1005) & Reg Z · Nacha R10/R29 rules · Fed SR 11-7 MRM · FFIEC MFA · BSA/FinCEN SAR · HITL appeals",
    result: "Success criteria & launch gates (US standards): Nacha R10/R29 unauthorized return rate <0.5% (rolling 60d) · Reg E 10-business-day provisional credit SLA · Reg Z $50 liability cap · Controlled false-positive decline rate · Net USD loss prevented minus customer churn (NDA-safe public architecture; no confidential client data).",
  },
  {
    title: "ai-platform-trust-lab: Self-Serve AI Fraud & Trust Decisioning Lab (2026)",
    image: "/images/ai-platform-trust-architecture.jpg",
    alt: "Five-stage fraud and trust decisioning architecture showing 4 attack vectors, signal layer, hybrid scoring engine, 5-action policy matrix, and human-in-the-loop appeals with GDPR salted-hash logging.",
    charts: [
      {
        src: "/images/mistral-pr-friction.png",
        alt: "Precision, recall, and legitimate developer false-positive friction curve across decision thresholds.",
        caption: "Precision, Recall & Developer Friction (val-selected @ 0.34)",
      },
      {
        src: "/images/mistral-net-eur-curve.png",
        alt: "Net EUR saved curve showing fraud loss prevented minus legitimate developer LTV lost across thresholds.",
        caption: "Net EUR Saved Curve (peak €17,867 on 4,000 held-out test events)",
      },
    ],
    problem: "Self-serve AI APIs face GPU-credit farming, API key resale relays, and non-EEA card testing (17× higher cross-border risk per EBA/ECB 2025) — yet aggressive blocking locks out legitimate developers on VPNs, CI/CD, and shared university NAT IPs.",
    solution: "Built a leak-free 60/20/20 Python ML benchmark (20,000 overlapping events) pairing a deterministic rules floor with HistGradientBoosting, a 5-action PSD2/SCA policy matrix (ALLOW / RATE_LIMIT / STEP_UP / MANUAL_REVIEW / BLOCK), and EUR value threshold tuning on validation.",
    skills: "Fraud & Trust decisioning · PSD2/SCA & GDPR policy · Asymmetric EUR unit economics · Hard-negative eval design · CI launch gates",
    result: "Hybrid @ 0.34: €17,867 net EUR saved (+61.2% vs €11,083 rules baseline) · Recall 40.8% → 73.8% · Legit dev FP rate cut 3.53% → 2.15% · All 5 policy tiers exercised (3/3 pytest gates pass).",
    href: "https://github.com/fraz7900/ai-platform-trust-lab",
    cta: "Inspect public repo & eval gates",
  },
  {
    title: "Raast P2M: Multi-Source Payment Reconciliation & Abuse Control (2023–2025)",
    image: "/images/raast-p2m-architecture.jpg",
    alt: "Four-stage architecture diagram for Raast P2M showing central bank ledger, 8 partner banks, daily reconciliation, Rs. 3.5B subsidy eligibility control, churn scoring, and verified outcomes.",
    problem: "Transaction records diverged across 8 partner banks on Pakistan's zero-fee QR rail (target: 2M merchants); large chains disproportionately claimed a Rs. 3.5B flat subsidy; activated merchants went dormant.",
    solution: "Owned daily 3-source reconciliation and Snowflake diagnostic playbooks; wrote PRDs for tiered subsidy eligibility; built a Python/Snowflake merchant dropout risk score.",
    skills: "Payment reconciliation · Risk/abuse policy PRDs · Churn scoring · Cross-functional sequencing · Incident playbooks",
    result: "Incident triage 4 days → <18 hours · -19% 30-day dormancy (pilot) · Tiered eligibility rule adopted · Absorbed 6-week QR slip across 8 banks.",
  },
  {
    title: "Xavor: Healthcare Policy PDF → Structured Intelligence Pipeline (2021–2023)",
    image: "/images/xavor-nlp-pipeline.jpg",
    alt: "Before-and-after architecture diagram for Xavor Healthcare Commercial Intelligence showing manual quarterly PDF entry replaced by a held-out-evaluated transformer NLP pipeline.",
    problem: "Dense payer policy PDFs forced slow manual reimbursement updates every quarter, stalling hospital commercial scoring and requiring bespoke onboarding.",
    solution: "Scoped a transformer NLP extraction pipeline validated with held-out precision/recall before production, paired with Snowflake multi-factor scoring and standardized schemas.",
    skills: "NLP pipeline scoping · Held-out validation evals · Standardized schemas · Agile delivery across 2 regulatory cycles",
    result: "Quarterly → monthly refresh · -30% manual processing time · -40% new hospital data-source onboarding · 3,000+ hospitals scored.",
  },
] as const;

export default function ProductManagementPage() {
  return (
    <div className="page-container flex flex-col gap-20 py-14 sm:py-20">
      <header className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-14">
        <div className="flex flex-col gap-6">
          <nav aria-label="Breadcrumb" className="font-mono text-xs text-muted">
            <Link href="/work/" className="hover:text-accent">
              ~/work
            </Link>
            <span aria-hidden="true"> / </span>
            <span aria-current="page" className="text-accent">
              product-management
            </span>
          </nav>
          <p className="flex flex-wrap gap-2">
            {PRODUCT_INTRO.roles.map((role) => (
              <span key={role} className="rounded-full border border-accent/50 px-3 py-1 font-mono text-xs text-accent">
                {role}
              </span>
            ))}
          </p>
          <h1 className="font-display text-5xl font-semibold leading-[1.05] tracking-tight text-ink sm:text-6xl">
            Product management <span className="text-gradient">portfolio</span>
          </h1>
          <p className="max-w-2xl text-lg leading-relaxed text-ink/85">{PRODUCT_INTRO.positioning}</p>
          <div className="flex flex-wrap gap-3">
            <a href="#hiring-lens" className="btn-primary">
              See the evidence for your role
            </a>
            {SITE.resumeHref && (
              <a href={SITE.resumeHref} className="btn-ghost" download>
                Download AI PM CV (PDF)
              </a>
            )}
            <Link href="/work/caretrak/" className="btn-ghost">
              Read the CareTrak case study
            </Link>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-3 self-start">
          {PRODUCT_FACTS.map((fact) => (
            <div key={fact.label} className="glass flex flex-col-reverse gap-2 rounded-xl p-4">
              <dt className="text-sm leading-snug text-muted">{fact.label}</dt>
              <dd className="font-display text-3xl font-semibold leading-none text-gradient">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </header>

      <Block id="visual-architecture" index="01" title="Visual case studies: problem → architecture → outcome">
        <p className="mb-6 max-w-2xl leading-relaxed text-muted">
          Four high-resolution snapshots covering US banking fraud &amp; abuse (Tepper × A.T. Kearney capstone for
          PNC Bank), self-serve AI platform trust, national payments reconciliation, and AI data pipelines — each
          showing the problem, product strategy, regulatory standards, and success criteria. Click any diagram or chart
          to view full size.
        </p>
        <div className="flex flex-col gap-8">
          {VISUAL_CASES.map((item) => (
            <article key={item.title} className="glass overflow-hidden rounded-2xl border border-line-strong">
              <a href={item.image} target="_blank" rel="noreferrer" className="block bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.image} alt={item.alt} className="h-auto w-full object-cover" loading="lazy" />
              </a>
              {"charts" in item && item.charts && (
                <div className="grid grid-cols-1 gap-3 border-t border-line-strong bg-slate-50/70 p-3 sm:grid-cols-2 sm:p-4">
                  {item.charts.map((chart) => (
                    <a
                      key={chart.src}
                      href={chart.src}
                      target="_blank"
                      rel="noreferrer"
                      className="overflow-hidden rounded-xl border border-line-strong bg-white transition-transform hover:scale-[1.01]"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={chart.src} alt={chart.alt} className="h-auto w-full object-cover" loading="lazy" />
                      <p className="px-3 py-2 font-mono text-[11px] text-slate-600">{chart.caption}</p>
                    </a>
                  ))}
                </div>
              )}
              <div className="flex flex-col gap-4 p-5 sm:p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-xl font-semibold text-ink">{item.title}</h3>
                  {"href" in item && item.href && (
                    <a href={item.href} target="_blank" rel="noreferrer" className="font-mono text-xs text-accent hover:underline">
                      {item.cta} →
                    </a>
                  )}
                </div>
                <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="font-mono text-xs uppercase tracking-wide text-accent">Problem</dt>
                    <dd className="mt-1 leading-relaxed text-muted">{item.problem}</dd>
                  </div>
                  <div>
                    <dt className="font-mono text-xs uppercase tracking-wide text-accent">How I Solved It</dt>
                    <dd className="mt-1 leading-relaxed text-muted">{item.solution}</dd>
                  </div>
                  <div>
                    <dt className="font-mono text-xs uppercase tracking-wide text-accent">Product Skills</dt>
                    <dd className="mt-1 leading-relaxed text-ink/90">{item.skills}</dd>
                  </div>
                  <div>
                    <dt className="font-mono text-xs uppercase tracking-wide text-accent">Verified Outcome</dt>
                    <dd className="mt-1 leading-relaxed text-ink/90">{item.result}</dd>
                  </div>
                </dl>
              </div>
            </article>
          ))}
        </div>
      </Block>

      <Block id="healthcare-saas" index="02" title="Healthcare SaaS at Persivia">
        <p className="mb-6 max-w-2xl leading-relaxed text-muted">
          From 2019 to 2021 I worked on CareTrak, Persivia’s population health and value-based care platform (followed by
          Xavor from 2021 to 2023 and Raast P2M at Pakistan’s Ministry of Finance from 2023 to 2025). Start with the case
          below; the CareTrak walkthrough covers the launch that followed.
        </p>
        <EhrFeature />
      </Block>

      <Block id="hiring-lens" index="03" title="What are you hiring for?">
        <p className="mb-6 max-w-2xl leading-relaxed text-muted">
          Pick the role you’re hiring for. Each item is tagged with where it comes from, so you can tell documented facts
          from my own reading of the work.
        </p>
        <HiringLensExplorer />
        <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-xs text-faint">
          {(Object.keys(SOURCE_NOTE) as EvidenceSource[]).map((source) => (
            <li key={source}>
              <span className="font-mono text-muted">{source}</span>: {SOURCE_NOTE[source]}
            </li>
          ))}
        </ul>
      </Block>

      <Block id="product-thinking" index="04" title="How I approached CareTrak as a product">
        <p className="mb-6 max-w-2xl leading-relaxed text-muted">
          The problem, the people, the constraints, the bets I made, how we measured them, and what happened. Step through
          it, or read the{" "}
          <Link href="/work/caretrak/" className="link-accent">
            full case study
          </Link>{" "}
          with annotated product mockups.
        </p>
        <ProductCanvas />
      </Block>

      <Block id="product-work" index="05" title="Product work">
        <ol className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2">
          {PRODUCT_WORK.map((work) => (
            <li key={work.title} className="glass group relative flex flex-col gap-3 rounded-xl p-5 transition-colors hover:border-accent/60 sm:p-6">
              <p className="font-mono text-xs text-accent">
                {work.kind} · {work.years}
              </p>
              <h3 className="font-display text-xl font-semibold text-ink">
                <Link href={work.href} className="after:absolute after:inset-0 after:content-['']">
                  {work.title}
                </Link>
              </h3>
              <p className="text-sm leading-relaxed text-muted">{work.summary}</p>
              <p aria-hidden="true" className="mt-auto font-mono text-xs text-accent group-hover:underline">
                {work.cta.toLowerCase()}
              </p>
            </li>
          ))}
        </ol>
      </Block>

      <Block id="toolkit" index="06" title="Toolkit">
        <ul className="flex flex-wrap gap-2">
          {PRODUCT_TOOLKIT.map((skill) => (
            <li key={skill} className="rounded-full border border-line-strong px-3 py-1.5 text-sm text-ink/90">
              {skill}
            </li>
          ))}
        </ul>
        <p className="mt-6 max-w-2xl text-xs leading-relaxed text-faint">
          Data hygiene note: mockups and figures on this portfolio reflect anonymized workflows, synthetic examples, or
          public disclosures. No proprietary, client, or patient data is shown.
        </p>
      </Block>

      <section aria-labelledby="hire-heading" className="glass flex flex-col items-start gap-4 rounded-2xl p-6 sm:p-10">
        <h2 id="hire-heading" className="font-display text-3xl font-semibold text-ink">
          Hiring for product?
        </h2>
        <p className="max-w-2xl leading-relaxed text-muted">
          I’m finishing the MSPPM–Data Analytics (AI Management concentration) at Carnegie Mellon as a Fulbright Scholar
          (May 2027). Available remotely on PKT (UTC+5) — 6–7h overlap with CET/CEST, 5–6h with London, and 8h with
          UAE/KSA — and open to EU/GCC relocation.
        </p>
        <div className="flex flex-wrap gap-3">
          {EMAIL && (
            <a href={`${EMAIL.href}?subject=Product%20role%20for%20${encodeURIComponent(SITE.name)}`} className="btn-primary">
              Email me
            </a>
          )}
          {SITE.resumeHref && (
            <a href={SITE.resumeHref} className="btn-ghost" download>
              Download AI PM CV (PDF)
            </a>
          )}
          {LINKEDIN && (
            <a href={LINKEDIN.href} className="btn-ghost">
              LinkedIn
            </a>
          )}
        </div>
      </section>
    </div>
  );
}
