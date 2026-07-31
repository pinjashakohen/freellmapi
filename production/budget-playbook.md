# Budget Playbook

Real numbers, four tiers, and how to stretch the credits you actually have.

> Prices move. Treat these as the order-of-magnitude that drives the decision,
> and re-check the provider's pricing page before committing to a big batch.

---

## The four tiers

### Tier 0 — Stills + ffmpeg motion — **~$0.00–0.02 / video**
Generate 5–8 still images, animate them with Ken Burns / parallax / crossfades in
ffmpeg, lay a local-TTS voiceover on top.

- **Cost driver:** image generation only. Free-tier image models make this ~$0.
- **Looks like:** a well-edited slideshow with real motion. For Torah/wisdom
  content over a calm voiceover, this is genuinely hard to distinguish from
  generated video — the visuals are contemplative, not action.
- **Best for:** the bulk of the 100 Torah scripts.

### Tier 1 — Stills + stop-motion — **~$0.02–0.10 / video**
Same as Tier 0, but generate image *sequences* (small pose/lighting variations)
and play them as frames for genuine animation.

- **Cost driver:** 12–30 images instead of 6.
- **Best for:** hero pieces, anything where a subject needs to move.

### Tier 2 — Cheap video models — **~$0.02–0.15 / video**
Seedance, Kling, Hailuo/MiniMax and similar. Many run free daily-credit tiers.

- **Cost driver:** per-generation credits; often free within daily limits.
- **Caveat:** free tiers are rate-limited — good for ~1–3 videos/day, not batches.
- **Best for:** a daily post where one video/day fits inside the free allowance.

### Tier 3 — Veo 3 — **~$0.35–0.50 / 8s video**
Highest quality, native audio, best prompt adherence.

- **Best for:** Chaski *product ads* (they're selling something — quality converts)
  and a small number of flagship Torah pieces.
- **Not for:** grinding out 100 organic posts.

---

## Per-video math that matters

| Scenario | Tier | Cost | 100 videos |
|----------|------|------|------------|
| Torah daily organic | 0 | ~$0.01 | **~$1** |
| Torah with stop-motion | 1 | ~$0.06 | ~$6 |
| Torah on cheap video model | 2 | ~$0.10 | ~$10 |
| Torah on Veo | 3 | ~$0.35 | **~$35** |
| Chaski ads (5, quality matters) | 3 | ~$0.35 | ~$1.75 |

**The decision this table drives:** run Torah at Tier 0/1 and Chaski at Tier 3.
That's ~$3 total instead of ~$37 — and the Chaski ads, where quality actually
affects conversion, still get the best model.

---

## Stretching the credits you have

### Google — two accounts
A new Google Cloud account typically carries **$300 in free credits, valid 90 days**.
Across two accounts you legitimately own, that's ~$600 — roughly **1,200–1,700 Veo
videos**, far more than the 105 scripts you have.

Practical notes:
- Credits are **per billing account**, and they expire on the 90-day clock — the
  binding constraint is *time*, not dollars. Plan a batch, don't trickle.
- Keep one account per *brand* (Torah / Chaski). That keeps billing, quota, and
  analytics cleanly separated, which is a legitimate reason to run two.
- Use one project per account and set a **budget alert** on each (see
  `docs/google-cloud-setup.md`).
- Worth reading Google's free-tier terms once. Running two accounts you genuinely
  own for two genuinely separate brands is ordinary; systematically minting
  accounts to farm trial credits is what their terms prohibit. Stay on the right
  side of that line.

**Batch strategy:** with a 90-day expiry, render *all 100 Torah videos in one
sitting* at Tier 3 if you want maximum quality (~$35, well inside one account's
credits), then post them on a schedule from Drive. This inverts the current
"render one per day" design and wastes zero credit to expiry.

> This is the single highest-leverage change available: **pre-render in batch,
> post on schedule.** It converts expiring credits into a durable content library.

### Higgsfield — spend the remaining trial credits deliberately
Your remaining credits are limited and the account is currently **not connected**
(`Could not resolve your Higgsfield identity` — needs a reconnect in claude.ai →
Settings → Connectors).

When it's back, spend them in this order:
1. **`show_plans_and_credits`** — confirm the actual balance before anything else.
2. **One Seedance test** at the cheapest setting — establishes baseline quality.
3. **One explainer/Shorts Studio run** on a *Chaski* ad — this is the highest-value
   use, since it's the content where production value converts to revenue.
4. Stop. Bank the rest until you've compared against Tier 0 output.

Do **not** spend trial credits on Torah organic posts — Tier 0 covers those at ~$0.

### Watching for cheaper access
Rather than chasing promos ad hoc, check these when you need capacity:
- **Google AI Studio** — free Gemini Flash (scripts/captions are effectively free forever)
- **Free daily tiers** on Kling / Hailuo / Seedance-family tools — 1–3 videos/day each
- **Annual/holiday promos** on Higgsfield and similar — worth timing a batch around
- **Local models** (SDXL/Flux for images, Kokoro/Piper for TTS) — one-time setup,
  then unlimited at $0. This is the real endgame for high volume.

---

## Recommended allocation

| Track | Tier | Why |
|-------|------|-----|
| 100 Torah scripts | **0** (batch), a few at 3 | Contemplative visuals suit stills; volume is the goal |
| 5 Chaski ads | **3** | Selling a product — quality pays for itself |
| Experiments | **2** free tiers | Costs nothing, tests new looks |
| Voiceover, all tracks | **local TTS** | $0, and your cloned voice is consistent |

Estimated all-in to produce **everything you currently have scripted**: **under $5**,
plus whatever you choose to spend on Higgsfield for the ad set.
