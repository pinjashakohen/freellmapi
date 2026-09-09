# Google Cloud + Veo Setup Guide

Everything needed to make `GEMINI_API_KEY` render real Veo videos for the pipelines. ~15 minutes, mostly one-time.

## What you're setting up

The pipelines call two Google APIs with a single Gemini API key:
- **Gemini Flash** (`gemini-2.5-flash`) — script + caption generation (fresh-generation pipeline only)
- **Veo 3** (`veo-3.0-generate-001`) — 9:16 vertical video rendering (all pipelines)

Both are reached through `generativelanguage.googleapis.com` using the API key as an `x-goog-api-key` header — no OAuth, no service-account JSON.

---

## Step 1 — Create / pick a Google Cloud project

1. Go to <https://console.cloud.google.com/>
2. Top bar → project dropdown → **New Project**
3. Name it e.g. `freellmapi-video` → **Create**
4. Make sure it's selected in the top bar before continuing

## Step 2 — Enable billing (required for Veo)

Veo is a paid model — the free Gemini tier does **not** include video generation.

1. Console → **Billing** (☰ menu)
2. **Link a billing account** to the project (add a card if you don't have one)
3. Veo 3 runs ~**$0.35 per 8-second video**. A daily post ≈ **$10–11/month** per pipeline.

> Set a budget alert: Billing → **Budgets & alerts** → create a budget (e.g. $25/mo) so you're emailed before surprises.

## Step 3 — Enable the APIs

Enable both (click, confirm project, **Enable**):
- **Generative Language API** — <https://console.cloud.google.com/apis/library/generativelanguage.googleapis.com>
- **Vertex AI API** — <https://console.cloud.google.com/apis/library/aiplatform.googleapis.com>

## Step 4 — Get the API key

1. Go to **Google AI Studio** → <https://aistudio.google.com/apikey>
2. **Create API key** → choose the Cloud project from Step 1
3. Copy the key (starts with `AIza…`)

## Step 5 — Wire the key in

### Local / MCP servers
```bash
export GEMINI_API_KEY="AIza…your-key"
```
Or add it to `.env` (see `.env.example`).

### n8n workflows
The HTTP nodes use a **Header Auth** credential named `Gemini x-goog-api-key`:
1. n8n → **Credentials** → **New** → **Header Auth**
2. Name: `Gemini x-goog-api-key`
3. **Name** = `x-goog-api-key`  ·  **Value** = your `AIza…` key
4. Save. The imported workflows already reference this credential name — just replace the `"id": "REPLACE"` binding when prompted on import.

### n8n Gemini Chat Model node (Metricool agent)
The `Schedule via Metricool MCP` agent uses a **Google Gemini (PaLM) API** credential:
1. Credentials → **New** → **Google Gemini(PaLM) Api**
2. Paste the same `AIza…` key → Save

---

## Step 6 — Verify it works

Quick smoke test from any terminal with the key exported:

```bash
# 1. Script generation (Gemini Flash) — should return JSON
curl -s "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent" \
  -H "x-goog-api-key: $GEMINI_API_KEY" -H "Content-Type: application/json" \
  -d '{"contents":[{"parts":[{"text":"Reply with the single word: ok"}]}]}' | head -c 300
echo

# 2. Veo render kickoff — should return an operation "name"
curl -s "https://generativelanguage.googleapis.com/v1beta/models/veo-3.0-generate-001:predictLongRunning" \
  -H "x-goog-api-key: $GEMINI_API_KEY" -H "Content-Type: application/json" \
  -d '{"instances":[{"prompt":"Cinematic 9:16 vertical, golden light through an ancient stone window, dust motes, slow push-in. No text."}],"parameters":{"aspectRatio":"9:16"}}'
echo
```

- Test 1 returns a JSON body with `"text": "ok"` → Gemini works.
- Test 2 returns `{"name":"models/veo-3.0-generate-001/operations/…"}` → Veo works. Poll that name:
  ```bash
  curl -s "https://generativelanguage.googleapis.com/v1beta/<operation-name>" \
    -H "x-goog-api-key: $GEMINI_API_KEY"
  ```
  When `"done": true`, the response contains the video URI.

Or use the MCP server: `generate_video` → `poll_video_job` (see `mcp-servers/README.md`).

---

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| `API_KEY_INVALID` | Key not tied to the enabled project | Recreate the key in AI Studio against the right project |
| `PERMISSION_DENIED` on Veo | Billing not linked / Vertex AI API off | Steps 2 & 3 |
| `models/veo-3.0-generate-001 is not found` | Veo not available in your region/tier | Confirm billing active; Veo 3 requires a paid account |
| `429 RESOURCE_EXHAUSTED` | Rate/quota limit | Wait, or request a quota increase in Cloud Console → IAM & Admin → Quotas |
| Poll never returns `done:true` | Render still running | Veo takes 30s–2min; keep polling every 15–30s |

## Cost reference

| Item | Cost |
|------|------|
| Veo 3 video (8s) | ~$0.35 |
| Gemini 2.5 Flash (script) | ~$0.001 |
| Daily posting, one pipeline | ~$10–11 / month |
| Both Torah + Chaski daily | ~$20–22 / month |
