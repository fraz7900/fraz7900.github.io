# fraz7900.github.io: shared project rules

> Single source of truth for Claude Code and Codex. Imported by CLAUDE.md (`@PROJECT.md`) and required reading in AGENTS.md. Moved verbatim from CLAUDE.md on 2026-12-12; edit rules here, not in CLAUDE.md.

## Build & Test

```bash
npm run check   # lint → typecheck → vitest → next build (static export to out/) → playwright e2e against out/
```

## Architecture Overview

Static Next.js 16 App Router site, `output: "export"` + `trailingSlash: true`, deployed to GitHub Pages
as a user site (empty base path). No server features, database, auth, API keys or external calls.
`cacheComponents`/`partialPrefetching` must stay off: they break static export ("PPR cannot be enabled in export mode").

- Content: `src/content/site.ts`, `src/content/work.ts`
- Calculator math: `src/lib/roi.ts` only. Both calculator views render `src/components/RoiCalculator.tsx`.

## Conventions & Patterns

- Publish only verified, shareable facts. Draft case studies and private notes stay outside the repo
  (OneDrive `Website` folder, linked as `docs-onedrive/`, gitignored).
- No résumé/contact/LinkedIn links until the real asset is supplied (`SITE.resumeHref`).
- Advising content and booking config live in `src/content/advising/`; read `docs/advising-setup.md` first.
  Never invent stories, outcomes, deadlines or availability; dates need a `lastChecked` source check.
- Round only for presentation; keep model values unrounded.
