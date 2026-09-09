# Skill: Higgsfield Video Generation

**Trigger:** User says "use Higgsfield", "make a Seedance video", "use Higgsfield explainer", or selects Higgsfield as the video path.

## Auth check first

Before any Higgsfield tool call, if you get "MCP tool call denied":
1. Tell user: go to claude.ai → Settings → Connectors → Higgsfield → Disconnect → Reconnect
2. Wait 30 seconds, then retry
3. All tools will work again — expired OAuth token, not a credits issue

## Path A: Explainer / Narrated Video (preferred for Torah & Chaski)

```
1. get_workflow_instructions()                   # no args → shows catalog
2. get_workflow_instructions("video-explainer")  # loads full instructions
3. get_youtube_explainer_presets()               # show user style options
4. resolve_explainer_preset(style_key)           # user picks a style
5. explainer_video(narration_blocks, style, ...)  # runs full workflow
```

## Path B: Seedance 2.0 (for visual/B-roll clips)

```
1. models_explore(action: "recommend", goal: "short vertical video from text prompt")
2. generate_video(prompt: veo_prompt, model: "seedance_v2", aspect_ratio: "9:16")
3. Poll until status = complete → get video URL
```

## Path C: Shorts Studio (for quick social clips)

```
1. shorts_studio_list_presets()       # see available presets
2. shorts_studio_create_preset(...)   # create custom preset if needed
3. shorts_studio_create(preset_id, script, voice, ...)
4. shorts_studio_status(session_id)   # poll until done
```

## After video is generated

1. Download video URL or note the Higgsfield-hosted URL
2. Upload to Google Drive (`Chaski/ads/` or `Torah/videos/`) if needed for n8n
3. Use Metricool MCP to schedule: "Schedule this to all brands on [platforms] for the next best time"
4. Update `content/scripts/used.json` with the script ID and post date

## Credit awareness

- Run `show_plans_and_credits()` to check balance before expensive generations
- Explainer workflow uses the most credits (full narrated video)
- Seedance 2.0 single clip is cheapest per-video option
- Shorts Studio is mid-range

## Channel targets

| Content | Style | Platforms |
|---------|-------|-----------|
| Torah wisdom | Explainer or Seedance | TikTok, IG Reels, YT Shorts, FB, X, Threads |
| Chaski product ad | Explainer or Shorts Studio | TikTok, IG Reels, LinkedIn, YT Shorts |
