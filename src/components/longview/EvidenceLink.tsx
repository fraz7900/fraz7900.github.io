"use client";

interface EvidenceLinkProps {
  /** ids of the <details> elements that hold the evidence; the link scrolls to the first. */
  readonly targets: readonly string[];
  readonly children: React.ReactNode;
}

/** A link to evidence disclosures that also opens them, so the SEC rows are visible on arrival. */
export function EvidenceLink({ targets, children }: EvidenceLinkProps) {
  return (
    <a
      href={`#${targets[0]}`}
      className="link-accent"
      onClick={() => {
        for (const target of targets) {
          const element = document.getElementById(target);
          if (element instanceof HTMLDetailsElement) element.open = true;
        }
      }}
    >
      {children}
    </a>
  );
}
