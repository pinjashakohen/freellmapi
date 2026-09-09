# Skill: Faceless Video Pipeline

**Trigger:** User says "make a video", "create a short", "generate content for today", "run the pipeline", or names a Torah/wisdom topic with intent to post.

## Pipeline (run in this order)

### 1. Generate script
Use the `google-veo-mcp` generate_script tool OR pick from `content/scripts/torah-scripts-*.json`.
- Pick unused script (track in `content/scripts/used.json`)
- Extract: title, hook, script, veo_prompt, caption, hashtags

### 2. Generate video
Use Higgsfield `video-explainer` workflow OR `google-veo-mcp` generate_video tool.

**Higgsfield path (preferred when credits available):**
- Call `get_workflow_instructions` → `video-explainer`
- Call `get_youtube_explainer_presets` → let user pick style
- Run full workflow: style key → narration blocks → clips → voice → assemble

**Google Veo path (fallback / lower cost):**
- Call `google-veo-mcp` → `generate_video` with the veo_prompt
- Poll `poll_video_job` every 20s until complete
- Download the video URL

**Seedance / other path:**
- Use Higgsfield `generate_video` with model `seedance_v2` (when available)
- Same poll pattern

### 3. Generate audio (if Higgsfield path not used)
- Use ElevenLabs API or Higgsfield `generate_audio` with `seed_audio` model
- Voice: warm, wise, measured pace
- Text: cleaned VO script from step 1

### 4. Post / schedule
**Immediate:** Via Metricool MCP (add connector at https://ai.metricool.com/mcp in claude.ai Settings → Connectors)
- Command: "Schedule this to all brands on [platforms] for the next best time"

**Via n8n:** Import `automations/n8n/torah-faceless-pipeline.json`
- Runs daily at 09:00, generates + posts automatically

### 5. Track usage
Update `content/scripts/used.json` with the script id and post date.

## Channel sets
- **Torah & Ancestral Wisdom:** TikTok, IG Reels, YT Shorts, Facebook, X, Threads
- **Chaski WhatsApp:** TikTok, IG Reels, LinkedIn, YT Shorts (product demo focus)

## Higgsfield auth fix
If Higgsfield tools return "MCP tool call denied":
1. Go to claude.ai → Settings → Connectors → Higgsfield → Disconnect → Reconnect
2. This refreshes the OAuth token — takes 30 seconds
3. All tools (list_workspaces, show_plans_and_credits, generate_video) will work again

## Metricool setup
- MCP URL: https://ai.metricool.com/mcp
- Add in claude.ai Settings → Connectors → Add Custom Connector
- No API plan required — the MCP uses OAuth, not the paid API add-on
- Test: "Show me all brands connected to my Metricool account"
