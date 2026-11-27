# Music and sound

Read this before scoring a deck. The score is a generative soundtrack synthesised in the browser (`engine/score.js`): no audio files, no licences, nothing to pay. It is on by default.

## The idea

Sound should feel like the air of the world on screen, and it should move when the picture moves. Three layers do that:

1. **The bed.** A held chord (pad), a sub under it, and textures that match the scene: water, wind, air, night, room. Never silent, never busy. This is the awe.
2. **The pacing.** A riser drawn upward through each transition, a bloom on arrival (a low swell and a short glass arpeggio), a chord change or a glass accent on each beat. This is what makes sound and motion feel like one thing.
3. **The life.** Sparse glass notes from the current chord, scattered by chance and echoing in a long reverb; a soft pulse for scenes about time, data or machines.

## How to score a deck

Write the score with the beat sheet, as one more column: what should the room feel on this beat?

```js
startDeck({
  score: { key: 'D', volume: 0.9 },          // or false for silence
  scenes: [
    titleScene({ ..., score: { chords: ['vi', 'IV'] } }),              // tension, then the lift
    worldScene({ ..., score: { chords: ['I', 'Imaj9'], amb: { water: 0.7, wind: 0.45, air: 0.6 } } }),
    swarmScene({ ..., score: { chords: ['bVI', 'bVII', 'I'], sparkle: 0.7 } }),  // rising, then home
  ],
});
```

Recipes already set sensible beds and levels (`scoreDefaults` in each recipe). Most of the time you only set chords.

### A scene's cue

| Field | Range | What it does |
|---|---|---|
| `chord` / `chords` | names below; `chords` is one per beat | the harmony. A change on a beat is a felt moment |
| `amb` | `{ water, wind, air, night, room }` 0..1 | continuous beds. Match what is on screen |
| `pad` | 0..1 | how present the chord is. Reading beats: 0.35 |
| `bright` | 0..1 | how open the pad's filter is. Dark and close at 0.3, open sky at 0.65 |
| `sparkle` | 0..1 | density of glass notes |
| `pulse` | 0..1 | soft heartbeat and tick at 64 bpm |
| `sub` | 0..1 | weight under the chord |
| `bloom`, `boom` | false, 0..1 | the arrival swell; `boom` sets its weight |
| `accent` | false | no glass accent on beats (quotes, reading) |

### Chords (in the deck's key; written here for D)

| Name | Feels like | Use for |
|---|---|---|
| `I` | home | openings that state, the close |
| `Imaj9` | home, glowing | the reveal, a demo that works |
| `sus` | undecided | quotes, questions, the pause before |
| `ii` | gentle motion | process, explanation |
| `iii` | reflective | a look back, a quiet aside |
| `IV` | the lift, wonder (lydian) | the promised land, "this one is a place" |
| `V` | anticipation | right before the turn |
| `vi` | the problem | stakes, status quo, what is broken |
| `bVI` | something new arrives | the turn, a surprise |
| `bVII` | rising | momentum, the build |

Good moves: `vi → IV` (problem, then lift), `bVI → bVII → I` (the climb home), `IV → I` (the close), `V → I` (resolution after a reveal). Keep one chord per idea; a change should land with a beat the audience can see.

### Beds by world

| On screen | Bed |
|---|---|
| landscape, sky, sun | `wind` 0.5 to 0.7, `air` 0.4 to 0.6 |
| water, river, sea | `water` 0.5 to 0.8, a little `wind` |
| night, space, dark field | `night` 0.4 to 0.6, `air` 0.2 |
| paper, editorial, a room | `room` 0.3 to 0.5 |
| particles, data, machines | `air` 0.3, `sparkle` 0.5+, or `pulse` 0.3 |

## Rules

- The score sits under the story. Average about -24 to -18 dBFS; the eval measures it.
- Silence is a choice, not a gap. Every scene has a bed or a pad; no dead air.
- One emotional move per scene. Do not change chords on every beat.
- Transitions carry the riser; do not stack extra whooshes on them.
- Respect the room: the sound toggle starts off until someone clicks (browsers require it), M mutes, and `score: false` turns it off.
- A podcast piece brings its own audio, so the score is off when `deck.audio` is set, unless `score` asks for it (keep it very low under speech: `volume: 0.25`, `pad: 0.3`, no sparkle).
- Scene effects (`ctx.sfx`: tick, thud, shimmer, type) still work and go through the same reverb. Keep them rare.

## Video

`record.mjs` renders the score offline with the same events as the auto timeline, so the soundtrack in the MP4 matches the picture frame for frame. `--audio file.mp3` uses your own track instead; `--silent` exports without sound.

## How it is built (for custom work)

`createMix(ctx)` is the bus: glue compressor, limiter, a generated 7-second dark reverb, a dotted-eighth echo. `createScore(ctx, mix, { key, seed, chords })` returns `scene(cue, t, td)`, `beat(cue, i, t)`, `fill(until)` and `end(t)`. Everything is scheduled on the audio clock, so it runs the same in an `AudioContext` and an `OfflineAudioContext`. Add chords with `score: { chords: { myChord: ['D2', 'A3 D4 F#4 B4'] } }`.
