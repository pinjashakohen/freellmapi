# Asset Pipeline — Recipes

Copy-paste recipes for producing a finished 9:16 short without paying for video
generation. All output targets **1080×1920, H.264, yuv420p** (safe on every platform).

Requires `ffmpeg`. Everything below is $0 compute.

---

## 1. Still → motion (Ken Burns)

The workhorse. Turns one generated image into a moving 5-second clip.

```bash
ffmpeg -loop 1 -i still.png -t 5 \
  -vf "scale=2160:3840,\
zoompan=z='min(zoom+0.0015,1.5)':d=125:\
x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=1080x1920:fps=25" \
  -c:v libx264 -pix_fmt yuv420p -r 25 clip.mp4
```

- Upscaling to 2160×3840 **before** `zoompan` is what prevents the jitter that makes
  cheap slideshows look cheap. Don't skip it.
- `d=125` = 5s at 25fps. `z` ramps to 1.5× — slow push-in.
- Pan instead of zoom: hold `z=1.2` and animate `x` — e.g. `x='(iw-iw/zoom)*on/125'`.

**Alternate directions** (vary these across clips so the video doesn't feel repetitive):
| Move | Change |
|------|--------|
| Push in | `z='min(zoom+0.0015,1.5)'` |
| Pull out | `z='max(1.5-0.0015*on,1.0)'` |
| Pan right | fix `z=1.2`, `x='(iw-iw/zoom)*on/125'` |
| Drift up | fix `z=1.2`, `y='(ih-ih/zoom)*(1-on/125)'` |

## 2. Join clips with crossfades

```bash
ffmpeg -i a.mp4 -i b.mp4 -filter_complex \
  "[0][1]xfade=transition=fade:duration=0.5:offset=4.5,format=yuv420p" \
  -c:v libx264 ab.mp4
```

`offset` = (duration of A) − (transition duration). For many clips, chain `xfade`
pairwise, or use `concat` with pre-baked fades if you want simpler math.

Fast path for many clips, no transitions:
```bash
printf "file '%s'\n" clip*.mp4 > list.txt
ffmpeg -f concat -safe 0 -i list.txt -c copy joined.mp4
```

## 3. Stop-motion from an image sequence

Generate 12–30 frames as variations on one prompt (same subject/scene, small
changes), name them `frame_001.png`…, then:

```bash
ffmpeg -framerate 8 -i frame_%03d.png \
  -vf "scale=1080:1920:force_original_aspect_ratio=cover,crop=1080:1920" \
  -c:v libx264 -pix_fmt yuv420p -r 25 stopmotion.mp4
```

- `-framerate 8` is the stop-motion look; 10–12 is smoother, 6 is choppier/more tactile.
- Keep the prompt and seed stable across frames and vary only one thing — otherwise
  frames flicker instead of animating.

## 4. Voiceover

### Local TTS (free, unlimited)
- **Piper** — very fast, small, good quality, runs on CPU. Best default for volume.
- **Kokoro** — higher quality, still light.
- **Coqui XTTS** — supports **voice cloning** from a short reference sample.

Typical Piper call:
```bash
echo "$VO_TEXT" | piper --model en_US-<voice>.onnx --output_file vo.wav
```

### Cloning your own voice
Record **2–5 minutes** of clean reference audio (quiet room, consistent mic distance,
natural pace), then clone with XTTS. That single reference drives every future video,
which is what makes the channel sound consistent.

> Cloning **your own** voice: fine, and the right move here.
> Cloning **someone else's**: get their explicit consent first. A cloned voice is
> personally identifying, and publishing one without permission is the kind of thing
> that creates real problems for a real person — and for the channel. If you want a
> second voice, either record a consenting collaborator or use a stock TTS voice.

### Getting VO text from the scripts
Every script already carries a clean `script` field. The `google-veo` MCP's
`generate_audio_script` tool strips stage directions and estimates duration:
```
generate_audio_script(script: "<the script field>", pace: "slow")
→ { tts_text, char_count, estimated_seconds }
```
Use `estimated_seconds` to decide how many 5s visual clips you need
(`ceil(estimated_seconds / 5)`).

## 5. Mux voice + music + video

```bash
# Voice over video, trim video to voice length
ffmpeg -i video.mp4 -i vo.wav \
  -filter_complex "[1:a]adelay=300|300,volume=1.0[v1]" \
  -map 0:v -map "[v1]" -shortest -c:v copy -c:a aac final.mp4
```

With background music ducked under the voice:
```bash
ffmpeg -i video.mp4 -i vo.wav -i music.mp3 -filter_complex \
  "[2:a]volume=0.12[m];[1:a][m]amix=inputs=2:duration=first[a]" \
  -map 0:v -map "[a]" -shortest -c:v copy -c:a aac final.mp4
```

Keep music at **0.08–0.15** volume under narration. Use tracks you have rights to —
platform Content ID will flag the rest and can demonetize or mute the post.

## 6. Burn in captions (optional, lifts retention)

```bash
ffmpeg -i final.mp4 -vf "subtitles=captions.srt:force_style=\
'FontName=Inter,FontSize=16,PrimaryColour=&H00FFFFFF,\
OutlineColour=&H80000000,BorderStyle=3,Alignment=2,MarginV=220'" \
  -c:v libx264 -pix_fmt yuv420p captioned.mp4
```

`MarginV=220` keeps text clear of platform UI at the bottom of a 9:16 frame.

---

## Full Tier-0 assembly, end to end

```
script.script         → generate_audio_script → vo.wav        (local TTS, $0)
script.veo_prompt     → 6 stills               → clip_1..6.mp4 (Ken Burns, $0 compute)
clips + vo (+ music)  → final.mp4                              ($0)
final.mp4             → Drive → Metricool                      ($0)
```

Only the still generation costs money, and it's cents. Everything downstream is free.

## Reusing existing footage

Existing clips and images drop straight into steps 2/3 — no generation at all:
```bash
# Normalize any source clip to the 9:16 target before joining
ffmpeg -i source.mov \
  -vf "scale=1080:1920:force_original_aspect_ratio=cover,crop=1080:1920,fps=25" \
  -c:v libx264 -pix_fmt yuv420p -an normalized.mp4
```
Always normalize before `concat -c copy`, or the join will fail or desync.
