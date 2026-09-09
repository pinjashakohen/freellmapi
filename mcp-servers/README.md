# MCP Servers

Two custom MCP servers for the faceless video pipeline.

## google-veo — Video & Script Generation

**Tools:** `generate_video`, `poll_video_job`, `generate_script`, `generate_audio_script`

### Prerequisites

1. **Google Cloud Console**
   - Create or open a project
   - Enable **Vertex AI API** (`console.cloud.google.com/apis/library/aiplatform.googleapis.com`)
   - Enable **Generative Language API** (`console.cloud.google.com/apis/library/generativelanguage.googleapis.com`)

2. **Gemini API Key**
   - Go to `https://aistudio.google.com/apikey`
   - Create key → copy it

3. **Set env var**
   ```bash
   export GEMINI_API_KEY="your-key-here"
   ```

### Build & run

```bash
cd mcp-servers/google-veo
npm install
npm run build        # compiles TypeScript → dist/
node dist/index.js   # runs on stdio
```

### Add to claude.ai

Settings → Connectors → Add Custom Connector → Command:
```
node /absolute/path/to/mcp-servers/google-veo/dist/index.js
```

### Add to n8n (MCP Client Tool)

- Node type: **MCP Client Tool**
- Transport: **STDIO**
- Command: `node /path/to/mcp-servers/google-veo/dist/index.js`
- Env: `GEMINI_API_KEY=your-key`

### Veo pricing

~$0.35 per 8-second video (Vertex AI → Veo 3). Model: `veo-3.0-generate-001`.

---

## social-post — Metricool REST API

**Tools:** `list_brands`, `schedule_post`, `upload_media_url`, `list_scheduled_posts`, `delete_post`, `get_best_time`, `get_analytics`

> Use this when the Metricool OAuth MCP connector (`https://ai.metricool.com/mcp`) is unavailable in claude.ai or n8n.

### Prerequisites

```bash
export METRICOOL_API_TOKEN="your-token"
export METRICOOL_USER_TOKEN="your-user-token"
```

Get tokens from Metricool → Settings → API & Integrations.

### Build & run

```bash
cd mcp-servers/social-post
npm install
npm run build
node dist/index.js
```

### Add to claude.ai

Settings → Connectors → Add Custom Connector → Command:
```
node /absolute/path/to/mcp-servers/social-post/dist/index.js
```
Env vars (add in connector settings):
```
METRICOOL_API_TOKEN=your-token
METRICOOL_USER_TOKEN=your-user-token
```

### Preferred: Metricool OAuth MCP

If you can use claude.ai connectors, add the official Metricool MCP instead — no tokens needed, uses OAuth:

Settings → Connectors → Add Custom Connector → URL: `https://ai.metricool.com/mcp`

---

## Workflow

```
generate_script (topic)
       ↓
generate_video (veo_prompt)
       ↓
poll_video_job (every 20s)
       ↓ video_url
generate_audio_script (script) → ElevenLabs TTS
       ↓
schedule_post (brand_id, platforms, caption, media_url)
       ↓
update content/scripts/used.json
```
