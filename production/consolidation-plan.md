# Consolidation Plan — One Master Folder

You have faceless-video work scattered across at least: this repo, a Cursor projects
folder, and Documents. This is the plan to merge it **without deleting anything**.

---

## First, an honest constraint

I'm running in an **ephemeral cloud container**, not on your machine. I can read and
write this repo; I **cannot** see your Cursor projects folder, your Documents, or your
Downloads. Earlier in this project that's also why the 5 Google Flow MP4s couldn't be
picked up directly.

So I can't inventory those folders myself — but I can hand you a read-only script that
does it, and then plan the exact merge from its output.

## Step 1 — Inventory (read-only, deletes nothing)

Save as `inventory.sh` on your machine and run it. It only *reads* and writes one
manifest file to your Desktop.

```bash
#!/usr/bin/env bash
# Read-only inventory of faceless-video work. Deletes/moves nothing.
set -uo pipefail
OUT="$HOME/Desktop/faceless-inventory.txt"
: > "$OUT"

# Adjust these to match where you actually keep things.
ROOTS=(
  "$HOME/Documents"
  "$HOME/Desktop"
  "$HOME/Downloads"
  "$HOME/cursor-projects"
  "$HOME/Projects"
)

echo "FACELESS VIDEO INVENTORY  $(date)" >> "$OUT"

for root in "${ROOTS[@]}"; do
  [ -d "$root" ] || continue
  echo "" >> "$OUT"
  echo "=== $root ===" >> "$OUT"
  find "$root" -maxdepth 4 \
    \( -iname "*.mp4" -o -iname "*.mov" -o -iname "*.json" -o -iname "*.md" \
       -o -iname "*.srt" -o -iname "*.wav" -o -iname "*.mp3" \) \
    -not -path "*/node_modules/*" -not -path "*/.git/*" \
    -printf "%10s  %TY-%Tm-%Td  %p\n" 2>/dev/null \
    | sort -k3 >> "$OUT"
done

echo "" >> "$OUT"
echo "TOTAL FILES: $(grep -c '  /' "$OUT")" >> "$OUT"
echo "Wrote $OUT"
```

On macOS, `find -printf` isn't supported — use this line instead:
```bash
find "$root" -maxdepth 4 \( -iname "*.mp4" -o -iname "*.json" -o -iname "*.md" \) \
  -not -path "*/node_modules/*" -exec ls -lh {} \; 2>/dev/null >> "$OUT"
```

Then paste `faceless-inventory.txt` (or the interesting parts) into our chat. With the
real filenames I can map every file to a destination below and flag exact duplicates.

## Step 2 — Target structure

One master folder, mirroring this repo so nothing has to be re-learned:

```
faceless-master/
├── content/
│   ├── scripts/          # Torah scripts (100 already here, canonical)
│   ├── chaski-ads/       # 5 ad scripts (canonical)
│   └── archive/          # older/superseded script drafts — keep, don't delete
├── media/
│   ├── source-clips/     # existing footage to reuse
│   ├── source-images/    # existing stills
│   ├── generated/        # model output (Veo/Seedance/Higgsfield)
│   ├── flow-ads/         # the 5 Google Flow Chaski MP4s
│   └── voice/            # voice reference sample + rendered VO
├── production/           # the playbooks (this folder)
├── automations/n8n/      # the 4 workflows
├── mcp-servers/          # google-veo, social-post
└── docs/                 # setup guides
```

**Canonical rule:** this git repo is the source of truth for anything *textual*
(scripts, workflows, code, docs). Large binaries (MP4s, WAVs) stay on Drive/local —
they don't belong in git and would bloat the clone.

## Step 3 — Merge, copy-only

Never `mv`, never `rm`. Copy into the master tree and leave originals untouched until
you've confirmed the merge:

```bash
mkdir -p ~/faceless-master/media/{source-clips,source-images,generated,flow-ads,voice}
# example — adjust per the inventory
cp -n ~/Downloads/chaski-ad-*.mp4 ~/faceless-master/media/flow-ads/
```

`cp -n` = never overwrite. If a name collides, it's skipped and you review it manually.

**Deletion happens only after** you've confirmed the master tree is complete, and only
with your explicit go-ahead. Nothing in this plan deletes anything.

## Step 4 — Reconcile duplicate scripts

You likely have earlier/rougher versions of the Torah scripts. Rather than judging by
hand, dedupe by content hash:

```bash
find ~/faceless-master/content -name "*.json" -exec md5sum {} \; | sort
```
Identical hashes = safe duplicates. Differing hashes on similar names = genuinely
different versions → move the older one to `content/archive/` (keep it).

## Step 5 — Wire the master folder to this repo

```bash
cd ~/faceless-master
git init
git remote add origin https://github.com/pinjashakohen/freellmapi
git fetch origin claude/15-second-video-creation-97haju
git checkout claude/15-second-video-creation-97haju
```

Then add a `.gitignore` for `media/` so binaries stay local while all the text-based
work stays versioned and recoverable — which, as this session proved when the
container reset and every file vanished, is the thing that actually saves the work.

---

## What I need from you to finish this

1. The inventory output from Step 1 — then I'll produce an exact file-by-file merge map
2. Confirmation of where your Cursor faceless-video folder actually lives
3. Explicit go-ahead before *anything* is deleted (not needed for Steps 1–5, which are
   all additive)
