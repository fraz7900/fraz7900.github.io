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
    title: "US Banking Fraud & Abuse — PNC Bank Capstone via A.T. Kearney (Aug–Dec 2026)",
    image: "/images/pnc-kearney-us-fraud-architecture.jpg",
    alt: "Five-step diagram showing common US bank fraud types, data signals, fraud scoring with checks, five action levels, and US banking rules.",
    problem: "US fraud hit $15.9B in 2025 (FTC), and 76% of organizations faced payment fraud (AFP: checks, bank transfers, and wires). If a bank blocks too aggressively, good customers leave. If it misses fraud, losses and rule penalties climb.",
    solution: "As AI PM on a US Tepper capstone with A.T. Kearney (NDA-safe public summary), I designed a step-by-step defense: basic safety rules first, then a risk score, then five matching actions — allow, ask for extra verification, pause to check, send to a human reviewer, or block.",
    skills: "Fraud product strategy · Risk vs. customer friction trade-offs · US banking rules · Human review queues",
    result: "Success goals under US rules: keep unauthorized bank-transfer returns under 0.5% (Nacha), issue provisional refunds within 10 business days (Reg E), cap card loss at $50 (Reg Z), and reduce wrong declines.",
  },
  {
    title: "ai-platform-trust-lab: Stopping Abuse on Self-Serve AI APIs (2026)",
    image: "/images/ai-platform-trust-architecture.jpg",
    alt: "Five-step diagram showing attack types, user signals, combined rules and ML scoring, five action levels, and human appeals.",
    charts: [
      {
        src: "/images/mistral-pr-friction.png",
        alt: "Chart comparing fraud caught, accuracy of flags, and good developers slowed down at each risk cutoff.",
        caption: "Fraud caught vs. good developers slowed down (best cutoff: 0.34)",
      },
      {
        src: "/images/mistral-net-eur-curve.png",
        alt: "Chart showing net money saved after subtracting lost value from good developers who drop off.",
        caption: "Net savings after friction cost (peak: €17,867 on 4,000 test events)",
      },
    ],
    problem: "Self-serve AI platforms lose money when attackers farm free credits, resell stolen API keys, or test stolen cards. But strict blocks lock out real developers using VPNs, cloud tools, or shared university networks.",
    solution: "I built a public test of 20,000 events combining hard safety rules with a machine-learning risk score. It sorts every signup into five actions — from instant access to manual review or blocking — and picks the risk cutoff on separate validation data.",
    skills: "Abuse detection · Cost vs. friction modeling · Honest model testing · Automated quality checks",
    result: "Saved €17,867 net on 4,000 test events (+61.2% more than simple rules alone). Caught more abuse (40.8% → 73.8%) and slowed down fewer real developers (3.53% → 2.15%).",
    href: "https://github.com/fraz7900/ai-platform-trust-lab",
    cta: "See code & charts",
  },
  {
    title: "Raast P2M: Reconciling National Payments & Catching Subsidy Abuse (2023–2025)",
    image: "/images/raast-p2m-architecture.jpg",
    alt: "Diagram showing daily payment checks across the central bank and eight partner banks, subsidy rules, and faster issue fixing.",
    problem: "On Pakistan's zero-fee QR payment network (targeting 2M merchants), payment records did not always match across 8 partner banks. Large retail chains claimed too much of a Rs. 3.5B subsidy meant for small shops, and new merchants quickly stopped using the system.",
    solution: "I ran daily checks comparing the central bank ledger, bank files, and internal records. I spotted the subsidy misuse and wrote rules to limit it. I also built a simple risk score to flag merchants likely to drop off.",
    skills: "Payment checks · Abuse-prevention rules · Churn risk scoring · Incident playbooks",
    result: "Cut issue-fixing time from 4 days to under 18 hours. Lowered 30-day merchant drop-off by 19% in a pilot. Adopted fairer subsidy rules.",
  },
  {
    title: "Xavor: Turning Complex Policy PDFs Into Usable Data (2021–2023)",
    image: "/images/xavor-nlp-pipeline.jpg",
    alt: "Before-and-after diagram showing manual quarterly PDF entry replaced by an automated, accuracy-checked text extraction pipeline.",
    problem: "Long health-plan policy PDFs had to be read and entered by hand every quarter. That slowed down updates for 3,000+ hospitals and delayed new hospital onboarding.",
    solution: "I led a text-extraction AI pipeline that pulled key payment rules out of PDFs automatically. Before launch, we tested its accuracy on a separate set of documents and standardized how new hospital data came in.",
    skills: "AI workflow scoping · Accuracy testing · Simpler data onboarding",
    result: "Updates went from quarterly to monthly. Manual work fell 30%. Adding a new hospital data source took 40% less time.",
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
