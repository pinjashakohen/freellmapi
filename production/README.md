# Production — Low-Budget, High-Volume Content System

The goal: **maximum videos per dollar**. AI video generation is the single expensive
step in the whole pipeline. Everything here is organized around avoiding it wherever
the content doesn't actually need it.

## The core idea

A "faceless short" is really four separable assets:

| Asset | Cheap way | Expensive way |
|-------|-----------|---------------|
| Visuals | generated **stills** (~$0.002–0.04) | generated **video** (~$0.35) |
| Motion | `ffmpeg` pan/zoom/parallax — **$0** | model-generated motion |
| Voice | local TTS / cloned voice — **$0** | paid per-character TTS |
| Assembly | `ffmpeg` — **$0** | paid editor/API |

Only the visuals need to cost anything, and stills are **10–100× cheaper than video**.
A 30-second short from 6 stills + ffmpeg motion + local TTS costs **cents**, not dollars.

## Files

| File | What it covers |
|------|----------------|
| `budget-playbook.md` | The 4 cost tiers, real per-video math, which tier each content type should use, and how to stretch Google/Higgsfield credits |
| `asset-pipeline.md` | Concrete recipes: stills → motion, stop-motion, voice cloning, assembly. Copy-paste `ffmpeg` commands |
| `consolidation-plan.md` | Merging your scattered faceless-video folders into one master structure, without deleting anything |

## Where this sits relative to the rest of the repo

```
content/scripts/          100 Torah scripts      ← the input
content/chaski-ads/       5 Chaski ad scripts    ← the input
production/               HOW to render cheaply  ← you are here
automations/n8n/          scheduled render+post  ← the automation
mcp-servers/              tools the automation calls
```

The n8n pipelines currently default to **Tier 3 (Veo)**. `budget-playbook.md` explains
when to drop a pipeline to Tier 0/1 and what changes in the workflow.

## Start here

1. Read `budget-playbook.md` → pick a tier per content track
2. Run the Tier 0 recipe in `asset-pipeline.md` once by hand → confirm quality is acceptable
3. Only then wire the chosen tier into the n8n workflow

Do the manual run first. It costs nothing and tells you whether the cheap tier is
good enough before you automate around it.
