# CLAUDE.md

Core memory for Claude Code sessions working in this repo. Keep this file accurate and short — update it when the skill set or workflow changes, don't let it drift into a wishlist.

## What this project is

FreeLLMAPI: a Node/TypeScript monorepo (`server`, `client`, `shared`, `desktop`) that proxies 16+ free-tier LLM providers behind one OpenAI-compatible `/v1` endpoint. Full details in `README.md`; contribution rules and dev loop in `CONTRIBUTING.md` — don't duplicate those here, read them.

```bash
npm install
npm run dev    # server :3001, dashboard :5173, HMR
npm test       # server vitest, + client tests if present
npm run build  # compile server and dashboard
```

## Skills: what's real vs. what's dormant

`.claude/skills/` is the **only** skill install that persists — it's git-tracked. Anything placed under `~/.claude/skills/` in a remote/ephemeral session is gone the moment the container recycles. Don't report a skill as "installed" unless it lives here, in this repo.

Keep this directory curated to skills that actually apply to *this* codebase (a backend proxy + React dashboard, not a marketing site or a skill-authoring workshop). Mass-installing broad skill catalogs produces dormant weight, not capability — before adding one, check it maps to real work done in this repo, and remove it here (not just stop using it) if it doesn't.

Currently active:

| Skill | Fires when |
|---|---|
| `claude-code-owasp__owasp-security` | Reviewing code for vulnerabilities, auth/authz, handling user input — relevant given encrypted key storage and the admin API |
| `mattpocock-comprehensive-skills__tdd` | Building a feature or fixing a bug test-first, matches the `npm test` gate in `CONTRIBUTING.md` |
| `mattpocock-comprehensive-skills__diagnosing-bugs` | Diagnosing a hard bug or perf regression before proposing a fix |
| `superpowers-suite__systematic-debugging` | Any bug/test failure/unexpected behavior, before proposing fixes |
| `superpowers-suite__brainstorming` | Before creative work — new features, components, behavior changes |
| `superpowers-suite__verification-before-completion` | Before claiming something is fixed/passing/complete, before opening a PR — run the verification commands first |
| `skills__frontend-design` | Aesthetic/UI decisions in the `client` dashboard |
| `ui-ux-pro-max__ui-ux-pro-max` | Deeper UI/UX work on `client` (React + shadcn/ui + Tailwind) |
| `humanizer` | Polishing prose in docs, README, PR descriptions |
| `c-level-advisors__remember` | Explicitly saving a decision/discovery too important to lose across sessions |

Removed as out of scope for this repo (were dormant bulk, not usable capability): `seo-optimizer`, `ai-marketing-claude__market-copy`, `ai-marketing-claude__market-seo` (marketing/SEO tooling — no marketing site here), `skills__theme-factory` (themes Claude Artifacts, not this codebase), `skills__skill-creator` (meta-tool for authoring skills, not this project's work).

## PR workflow

Follow `CONTRIBUTING.md`'s AI-contribution bar: understand your own diff, test for real, keep it scoped, verify facts (rate limits/model ids) against the provider rather than recalling them.
