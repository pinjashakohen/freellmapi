# Faceless Content Automation — Pipelines & Setup

This folder holds the automation assets for the **faceless content + multi-platform posting**
operation (Torah & Ancestral Wisdom niche, plus the Chaski WhatsApp-transcription ad campaign).

> **Important reality check — where each thing runs**
>
> | Capability | Where it actually happens |
> |---|---|
> | Conversational "post this now" across all socials | **claude.ai** with the **Metricool MCP** connector (`https://ai.metricool.com/mcp`) |
> | Unattended, scheduled generate→post pipeline | **n8n** (your instance) running the workflow in `n8n/` |
> | Building/maintaining the workflows + code | **Claude Code** (this repo) |
>
> Claude Code (this environment) **cannot** post to social media or drive n8n directly — no
> Metricool/n8n connectors are wired into it. It builds the pipeline; n8n and claude.ai run it.

---

## 1. Posting layer — Metricool MCP (no API add-on needed)

Metricool exposes an official MCP server that schedules posts across 11+ networks
(Instagram, TikTok, YouTube, Facebook, X, Threads, Bluesky, Pinterest, LinkedIn, etc.).
It does **not** require the paid Metricool API add-on.

- **MCP URL:** `https://ai.metricool.com/mcp`
- **In claude.ai:** Settings → Connectors → Add custom connector → paste URL → authorize.
- **In n8n:** use an **AI Agent** node with an **MCP Client Tool** node pointing at the same URL
  (this is how `n8n/torah-faceless-pipeline.json` is wired).

### If you drop Metricool after the trial — easier/cheaper alternatives
| Tool | Why | Posting method |
|---|---|---|
| **Blotato** | Built for faceless AI + n8n; one API for all platforms | REST API node |
| **Postiz** (open-source) | Self-host, free, has API + n8n community node | REST/API |
| **Ayrshare** | Mature single social API, generous automation | REST API node |

Swapping is localized: only the final "publish" node changes.

---

## 2. Content generation layer (video)

Options, in order of "works right now":

1. **Google Veo via Gemini API** — needs a **billing-enabled** Google AI Studio key
   (`aistudio.google.com/apikey`). Used by the workflow's `Start Veo Render` / `Poll Veo` nodes.
   Veo clips are ~8s; chain 2 for ~15s.
2. **Google Flow** — browser-only (no API). Great for hand-made ads (e.g. the Chaski set);
   you download the MP4s and feed them to the posting layer manually.
3. **Higgsfield MCP** — available in Claude Code, but **all video models require a paid plan**
   (free tier is blocked). Seedance/Veo/Kling are models *inside* Higgsfield, not separate tools.

---

## 3. The n8n pipeline

`n8n/torah-faceless-pipeline.json` — import via n8n → Workflows → Import from File.

Flow: **Daily trigger → script+caption (Gemini) → render 9:16 (Veo) → poll until done →
download MP4 → upload to Drive + make public → AI Agent schedules via Metricool MCP.**

### Credentials to attach after import
- **Gemini (Header Auth)** — header name `x-goog-api-key`, value = your AI Studio key.
  Attach to: `Script + Caption`, `Start Veo Render`, `Poll Veo`, `Download MP4`.
- **Google Gemini (PaLM) API** — for the `Gemini Chat Model` agent brain.
- **Google Drive OAuth2** — for `Upload to Drive` / `Make Public`.
- **Metricool MCP** — no auth in n8n if your n8n is already authorized; otherwise follow n8n's MCP auth.

### Placeholders to replace
- `Brand Config` → set `brandName` to your exact Metricool brand, and `platforms`.
- `Upload to Drive` → set the destination `folderId`.
- Every node with `"id": "REPLACE"` → pick the real credential in the n8n UI.

> ⚠️ This workflow is a **tested-in-your-n8n scaffold**. It was authored in Claude Code, which
> can't execute n8n, so do a manual test run (pin the trigger, run once) and tune model IDs /
> Veo response paths to your n8n version before activating.

---

## 4. Chaski WhatsApp-transcription ad campaign (5 Flow videos → new account set)

Runbook (manual, until the videos are reachable):
1. In Flow, open each of the 5 ads → **Download** the MP4.
2. Upload them to a Drive folder, e.g. `Chaski/ads/`.
3. Post via **claude.ai + Metricool MCP** to the **new Chaski brand/account set**, or
   adapt `torah-faceless-pipeline.json` into a "post existing media" variant (drop the
   generation nodes; start from a Drive folder list → Metricool MCP).

---

## Channel sets (from your Drive docs)
- **Torah & Ancestral Wisdom** — daily wisdom shorts; TikTok / YouTube / Instagram (+ all).
- **Chaski / WhatsApp transcription** — product ads; new dedicated account set.

Keep brand-specific values (brand names, platform lists, posting times) in each workflow's
`Brand Config` node so one workflow template serves multiple channel sets.
