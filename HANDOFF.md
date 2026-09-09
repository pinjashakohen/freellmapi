# Handoff — Faceless Content System

> **⚠️ SUPERSEDED AS A STRATEGY — read this first.** This repo (`freellmapi`) was
> built without knowledge of `pinjashakohen/faceless-video-business`, the actual
> canonical business — persona **Pinchas Adlerash**, 5 accounts A–E, phased
> rollout, `INTEGRATION_RECONCILIATION.md` as its single source of truth. That
> file's **§11** now documents exactly how every asset in this repo folds in.
> Two things in here directly contradict the canonical plan and should not be
> followed as-is: **Chaski does not get its own account set** (§2/§3 there — it's
> a product marketed through accounts A/B), and **paid AI video (Veo/Higgsfield)
> is deferred to Phase 4, gated behind $500/mo** (§5 there) — this repo's
> `mcp-servers/` and n8n workflows are real and working, but are Phase 3–4
> infrastructure, not something to activate now. Read `INTEGRATION_RECONCILIATION.md`
> §11 in that repo before acting on anything below.
>
> **2026-09-09 update — confirmed, not just suspected:** §11 flagged that
> `mcp-servers/social-post` here might duplicate a Metricool MCP Fable already
> built. Checked `pinjashakohen/fable-workspace/metricool-pipeline/` directly —
> it does. A complete, more capable server already exists: REST client, 5-tool
> MCP server, smoke test, a `connect-mcp.ps1` for Claude Desktop, full docs, and
> a **24/7 n8n workflow already wired for Oracle+Ollama** (`n8n/content-engine.workflow.json`)
> — everything this repo's Chaski/Torah n8n workflows were reaching for, already
> built, since **June 22**. **`mcp-servers/social-post` in this repo is retired —
> use `fable-workspace/metricool-pipeline` instead.**
>
> The blocker is identical in both, and it is the single blocker on all social
> posting automation across every system in this account: `METRICOOL_USER_TOKEN`,
> `METRICOOL_USER_ID`, `METRICOOL_BLOG_ID` were never pasted into
> `metricool-pipeline/mcp-server/.env` — confirmed still empty as of the most
> recent smoke-test evidence (`control-plane/evidence/metricool-smoke-2026-08-05.md`).
> Metricool → account menu → Settings → API → copy User Token + User ID → paste
> into that `.env` file (needs Advanced+ plan) → `npm run smoke` lists brands →
> everything downstream unblocks at once. This is a 5-minute, user-only action;
> no agent can do it (the token must never pass through chat).

Single source of truth to resume this project in a **new Claude Code chat**, in
**claude.ai** (where Higgsfield/Metricool actually live), in **n8n**, or on your
**local machine**. Everything referenced here is already committed — this file
points to it rather than duplicating it, so it can't drift out of sync.

**Branch:** `claude/15-second-video-creation-97haju` · **PR:** #1 (draft) · **HEAD:** `914bf26`
**Repo:** `pinjashakohen/freellmapi`

---

## 1. What this repo actually is

`freellmapi` is a **pre-existing, unrelated product** — an OpenAI-compatible proxy
that stacks free tiers of 16 LLM providers. It was already the repo attached to
this Claude Code session before the video work started. Everything faceless-video
related lives in four new top-level folders added on top of it (`automations/`,
`content/`, `mcp-servers/`, `production/`, `docs/google-cloud-setup.md`,
`.claude/skills/`, `emails/`) — it did not get renamed or repurposed, the video
project is a tenant inside it. If you want a clean repo instead, say so and I'll
scaffold one and migrate just the video folders.

## 2. Verified state — don't re-verify these

| Component | State | Evidence |
|---|---|---|
| 100 Torah scripts | ✅ complete | all IDs 1–100 present, unique, schema-valid, 5 hashtags each |
| 5 Chaski ad scripts | ✅ complete | all carry `veo_prompt` |
| `mcp-servers/google-veo` | ✅ runs | booted over stdio, real MCP handshake, 4 tools |
| `mcp-servers/social-post` | ✅ runs | same handshake, 7 tools |
| 4 n8n workflows | ✅ valid | JSON parses, embedded rotation logic simulated (100/5 unique days, no repeats, cycles) |
| Higgsfield | ❌ blocked | `ListConnectors` reports `connected: true`, but a live call still returns `Could not resolve your Higgsfield identity from the request` — the org-level flag does not reflect the actual token state. Needs a hard disconnect/reconnect, not just a check. |
| Google Drive | ⚠️ off in this chat | connected at org level, `enabledInChat: false` — toggle it on in this chat's connector panel if you want me to read/write Drive from here |
| Live Veo render | ⛔ can't test here | `GEMINI_API_KEY` is unset in this container by design (secrets aren't injected into this sandbox) |
| Metricool MCP | not attempted this session | add at `https://ai.metricool.com/mcp` in claude.ai connectors |

## 3. The one thing I could not resolve

You mentioned **"oracle video creation sources."** I don't have an Oracle Cloud
video-generation tool connected anywhere in this stack, and I never introduced one
— the only "Oracle" in this conversation was answering *what infrastructure this
container runs on* (it's Anthropic-managed, not Oracle). If you mean a specific
tool or account, name it and I'll wire it in; otherwise the two live video sources
in this project are **Google Veo** (via API key) and **Higgsfield** (via claude.ai
connector, currently broken per §2).

## 4. Why I can't execute renders directly from this chat

This Claude Code session is a sandboxed container with no secrets injected and no
outbound auth to Google Cloud, Metricool, or Higgsfield's billing identity. That's
not a policy choice I'm making — there is no key here to call with. Three ways to
actually execute, ranked by effort:

1. **claude.ai chat** — Higgsfield and Metricool are OAuth connectors that only
   authenticate inside claude.ai's own session, not here. Once Higgsfield is
   reconnected there, video generation *can* run directly from that chat.
2. **n8n** — the 4 workflows in `automations/n8n/` call Veo via HTTP once you add
   a `GEMINI_API_KEY` credential in n8n itself. That's real execution, on your
   infrastructure, on a schedule.
3. **Local machine / this chat with a key exported** — export `GEMINI_API_KEY`
   and I can call the MCP tools directly and actually render. Cheapest to unblock:
   paste the key as an env var (or tell me to ask you for it) and I'll run a real
   Tier-3 Veo render end-to-end right here to prove the pipeline works.

## 5. All prompts and content — where they actually live

Not pasted below because they're already versioned and would drift out of sync if
duplicated. Read directly:

| What | Path | Count |
|---|---|---|
| Torah scripts + veo_prompts | `content/scripts/torah-scripts-{001-025,026-050,051-075,076-100}.json` | 100 |
| Chaski ad scripts + veo_prompts | `content/chaski-ads/ad-scripts.json` | 5 |
| Rotation tracker | `content/scripts/used.json` | — |

Each script object has: `id, template, topic, hook, script, veo_prompt, caption,
hashtags[5]`. `veo_prompt` is the exact string to hand a video model — Veo,
Higgsfield/Seedance, or any other text-to-video tool.

**To extract all 105 veo_prompts as a flat list** (for pasting into claude.ai chat
or another tool that has no file access):
```bash
node -e '
const fs=require("fs");
const files=["content/scripts/torah-scripts-001-025.json","content/scripts/torah-scripts-026-050.json","content/scripts/torah-scripts-051-075.json","content/scripts/torah-scripts-076-100.json","content/chaski-ads/ad-scripts.json"];
for (const f of files) for (const s of JSON.parse(fs.readFileSync(f,"utf8")))
  console.log(`### ${s.id}\n${s.veo_prompt}\n`);
' > /tmp/all-veo-prompts.txt
```
That produces one flat file you can paste anywhere.

## 6. Pipelines, budget tiers, ffmpeg recipes

| Doc | Covers |
|---|---|
| `production/README.md` | Index — the four-asset cost model |
| `production/budget-playbook.md` | Tier 0–3 costs, Google/Higgsfield credit strategy |
| `production/asset-pipeline.md` | Copy-paste ffmpeg recipes (Ken Burns, stop-motion, TTS, muxing) |
| `production/consolidation-plan.md` | Read-only inventory script + copy-only merge for your other folders |
| `docs/google-cloud-setup.md` | Full Veo setup: billing, APIs, key, curl smoke tests |
| `mcp-servers/README.md` | Build/run/connect both MCP servers |

**Key finding:** rendering all 105 scripts on Veo (Tier 3) ≈ **$37**. Rendering
the 100 Torah scripts as stills+ffmpeg (Tier 0) and only the 5 Chaski ads on Veo ≈
**$3 total**. Full math in `budget-playbook.md`.

## 7. Resume checklist by surface

### A. New Claude Code chat (this kind of session)
```
cd freellmapi   # or wherever it's cloned
git checkout claude/15-second-video-creation-97haju
git pull
cat HANDOFF.md   # this file — re-read it first
```
Then either export `GEMINI_API_KEY` and ask me to run a real render, or continue
building (consolidation, more recipes, workflow tweaks).

### B. claude.ai chat (for Higgsfield / Metricool)
1. Settings → Connectors → Higgsfield → **Disconnect → Reconnect** (fixes the
   identity error even though it shows "connected")
2. Settings → Connectors → Add Custom Connector → `https://ai.metricool.com/mcp`
3. Paste this project's context: link this repo or paste `HANDOFF.md` + the
   veo_prompt extraction from §5
4. Ask Claude there to run `show_plans_and_credits` first, then generate per
   `production/budget-playbook.md` §"Spending the last Higgsfield credits"

### C. n8n
1. Import the 4 workflows from `automations/n8n/`
2. Add credentials: `Gemini x-goog-api-key` (Header Auth), Google Drive OAuth2,
   Google Gemini (PaLM) API — see `docs/google-cloud-setup.md` §5
3. Replace every `REPLACE_*` placeholder (brand names, folder IDs, credential IDs)
4. Run once manually before activating the schedule

### D. Local machine (Tier 0, $0 compute)
1. Get `GEMINI_API_KEY` (or a free image-gen key) per `docs/google-cloud-setup.md`
2. Follow `production/asset-pipeline.md` end to end on **one script** first
3. If quality clears your bar, batch it across all 100 — that's the whole point
   of Tier 0

## 8. On the model switches and repo scope, since you asked

- **Switching model mid-chat** (Opus → Sonnet) applies only to *this* session
  going forward — it doesn't touch other chats, and past turns in this chat
  already ran on whatever model was active then. Proceeding on Sonnet here is
  fine; no review of prior Opus work is needed, it's already committed and
  verified independent of which model wrote it.
- **"Not connecting on other Claude Code repos"**: this session's GitHub tools
  are scoped to `pinjashakohen/freellmapi` only, by the session's own
  configuration — not a bug. To work in a different repo, name it and I'll
  attach it (`add_repo`); a repo you don't yet have listed can still be added,
  it just isn't in scope automatically.

---

*Regenerate this file's accuracy check any time with: `git log --oneline -1 && git status -sb`.*
