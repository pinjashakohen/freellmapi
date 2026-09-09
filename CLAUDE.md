# FreeLLMAPI — Faceless Content & Social Media Automation

Automated pipeline for daily faceless short-form video creation and multi-platform social posting. Two content tracks: **Torah & Ancestral Wisdom** (organic) and **Chaski WhatsApp** (product ads).

## Repo Structure

```
freellmapi/
├── automations/
│   └── n8n/
│       ├── torah-faceless-pipeline.json      # Daily Torah video → post
│       └── chaski-post-ads-pipeline.json     # Chaski ad rotation from Drive
├── content/
│   ├── scripts/
│   │   ├── torah-scripts-001-025.json        # 100 Torah scripts (4 files × 25)
│   │   ├── torah-scripts-026-050.json
│   │   ├── torah-scripts-051-075.json
│   │   ├── torah-scripts-076-100.json
│   │   └── used.json                         # Tracks consumed script IDs
│   └── chaski-ads/
│       └── ad-scripts.json                   # 5 Chaski WhatsApp product ads
├── emails/
│   └── metricool-trial-request.md            # Email to support@metricool.com
├── mcp-servers/
│   ├── google-veo/                           # Google Veo 3 + Gemini Flash MCP
│   │   └── src/index.ts
│   └── social-post/                          # Metricool REST API MCP (fallback)
│       └── src/index.ts
└── .claude/
    └── skills/
        └── faceless-video-pipeline.md        # Pipeline skill for claude.ai
```

## Quick Start

### 1. Environment variables
```bash
export GEMINI_API_KEY="your-gemini-api-key"
export METRICOOL_API_TOKEN="your-metricool-token"
export METRICOOL_USER_TOKEN="your-metricool-user-token"
```

### 2. Build and run MCP servers
```bash
# Google Veo MCP
cd mcp-servers/google-veo
npm install && npm run build
node dist/index.js

# Social Post MCP (Metricool fallback)
cd mcp-servers/social-post
npm install && npm run build
node dist/index.js
```

### 3. Add to claude.ai connectors
- Settings → Connectors → Add Custom Connector
- Command: `node /path/to/mcp-servers/google-veo/dist/index.js`
- Or via n8n MCP Client Tool node

### 4. Add Metricool MCP (preferred)
- Settings → Connectors → Add Custom Connector
- URL: `https://ai.metricool.com/mcp`
- Uses OAuth — no paid API required

## n8n Workflows

### Torah Curated Pipeline (`automations/n8n/torah-curated-pipeline.json`) — recommended
Runs daily at 09:00. Rotates through the **100 curated scripts** (embedded inline, no external fetch), rendering each script's hand-tuned `veo_prompt` via Google Veo, uploading to Drive, and scheduling via Metricool MCP. Rotation state lives in n8n workflow static data — every script posts once before any repeats, then the cycle restarts at #1 (verified: 100 unique days, no repeats). Use this to actually consume the curated content bank.

**Placeholders to replace before import:**
- `REPLACE_WITH_YOUR_METRICOOL_BRAND_NAME` — your Metricool brand name
- `REPLACE_WITH_FOLDER_ID` — Google Drive folder ID for Torah videos
- Credential IDs: `"id": "REPLACE"` on Google Drive and HTTP nodes

> Regenerate after editing scripts: `node automations/scripts/gen-curated-workflow.mjs` (run from repo root) rebuilds the embedded bank from `content/scripts/*.json`.

### Torah Faceless Pipeline (`automations/n8n/torah-faceless-pipeline.json`) — generate-fresh alternative
Same flow, but generates a **brand-new** script with Gemini Flash each morning instead of using the curated bank. Self-sustaining and never repeats, but daily quality depends on the model. Prefer the curated pipeline unless you want unlimited fresh topics.

**Placeholders to replace before import:**
- `REPLACE_WITH_YOUR_METRICOOL_BRAND_NAME` — your Metricool brand name
- `REPLACE_WITH_FOLDER_ID` — Google Drive folder ID for Torah videos
- Credential IDs: `"id": "REPLACE"` on Google Drive and HTTP nodes

### Chaski Ads — two options

**A. Post pre-made Flow videos (`automations/n8n/chaski-post-ads-pipeline.json`)**
Runs Mon-Fri at 11:00. Rotates through 5 pre-rendered Chaski ads from a Drive folder, publishes via Metricool REST API. Use when you already have the Google Flow MP4s.

**B. Generate ads with Veo (`automations/n8n/chaski-generate-ads-pipeline.json`)**
Runs Mon-Fri at 11:00. Rotates through the 5 ad `veo_prompt`s in `content/chaski-ads/ad-scripts.json`, renders each with Veo, uploads to Drive, schedules via Metricool MCP. No pre-made videos needed. Rotation via workflow static data (verified: 5 unique days, cycles). Regenerate after editing ads: `node automations/scripts/gen-chaski-generate-workflow.mjs`.
- Placeholders: `REPLACE_WITH_YOUR_CHASKI_BRAND_NAME`, `REPLACE_WITH_CHASKI_ADS_FOLDER_ID`, credential IDs.

Below applies to **option A**:

**Prerequisites:**
1. Upload 5 MP4s to Drive: name them `chaski-ad-01.mp4` through `chaski-ad-05.mp4`
2. Note the folder ID from the URL
3. In `Select Today's Ad Script` node, replace:
   - `REPLACE_WITH_CHASKI_ADS_FOLDER_ID` — Drive folder containing the 5 ads
   - `REPLACE_WITH_YOUR_CHASKI_BRAND_ID` — Metricool brand ID (from list_brands)
   - `REPLACE_WITH_YOUR_CHASKI_BRAND_NAME` — your brand name
4. Set env vars: `METRICOOL_API_TOKEN`, `METRICOOL_USER_TOKEN`

**Drive folder for Chaski ads:** `https://drive.google.com/drive/folders/14pYvVfn6zro6vyLK0cBaTr2_haU0OmsK`

## Content Channels

| Track | Platforms |
|-------|-----------|
| Torah & Ancestral Wisdom | TikTok, IG Reels, YT Shorts, Facebook, X, Threads |
| Chaski WhatsApp (product ads) | TikTok, IG Reels, LinkedIn, YT Shorts |

## Video Generation Options

| Tool | Cost | Access |
|------|------|--------|
| Google Veo 3 | ~$0.35/video | Gemini API key (Vertex AI) |
| Higgsfield Seedance 2.0 | Credits-based | claude.ai connector (OAuth) |
| Higgsfield Explainer | Credits-based | claude.ai connector |

### Higgsfield auth fix
If tools return "MCP tool call denied": claude.ai → Settings → Connectors → Higgsfield → Disconnect → Reconnect (30 sec).

### Google Veo setup
Full walkthrough (billing, APIs, key, n8n credentials, smoke test): **`docs/google-cloud-setup.md`**.

Quick version:
1. Google Cloud Console → Enable Vertex AI API + Generative Language API
2. Link billing (Veo is paid, ~$0.35/video)
3. AI Studio → Get API key → set `GEMINI_API_KEY`
4. Model: `veo-3.0-generate-001`

## Scripts

100 Torah & Ancestral Wisdom scripts in `content/scripts/`. Track consumed scripts in `used.json`:
```json
{ "used": [1, 2, 3] }
```

5 Chaski product ad scripts in `content/chaski-ads/ad-scripts.json`.

## Skill

In claude.ai, the faceless-video-pipeline skill activates on: "make a video", "create a short", "generate content for today", "run the pipeline".

Steps: pick script → generate video (Higgsfield/Veo) → generate audio → post via Metricool → update used.json.
