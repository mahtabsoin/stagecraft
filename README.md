# stagecraft

A skill that teaches your coding agent to build presentations that feel like short films, and to check its own work before you see it.

You give it a story (a pitch, a talk, a portfolio piece, a podcast episode). It writes the beat sheet, builds a live WebGL world behind kinetic type, choreographs the transitions, scores it with generative music that moves with the picture, writes speaker notes, then renders every frame in a headless browser and fixes what it finds. The result is one HTML file that opens anywhere, offline. It can also export to MP4.

[![Zoom transition from the split scene into a procedural landscape with a river. Click for the clip with sound.](docs/images/demo.gif)](docs/demo.mp4)

Works with Claude Code, Codex, Cursor, Gemini CLI, Muse, Hermes Agent, OpenClaw, and any agent that can run Node. It follows the [Agent Skills](https://agentskills.io) format.

**See it:** download [`examples/showcase/index.html`](examples/showcase/index.html) and open it in Chrome. Arrow keys or click to advance, N for speaker notes, F for fullscreen. Add `?mode=auto` to the URL to let it play itself, and click **Sound** (top right) to hear the score. Or watch [a 30-second clip with sound](docs/demo.mp4).

## Why this exists

Ordinary slides are documents read out loud. The best presentations are closer to film: one idea at a time, a world that moves behind the words, transitions that mean something.

Good agents can already write three.js and shaders. What they lack on their own is:

1. **A story method.** Arcs for pitches, talks, showcases and data stories, and the discipline of one idea per beat.
2. **Taste.** Typography, colour, rhythm and restraint, plus a list of the tells that make generated design look generic (purple gradients, glass cards, three equal boxes, em dashes).
3. **A reliable engine.** Scenes, beats, transitions, drivers and fallbacks that already work, so effort goes into the story.
4. **Eyes.** A way to see the output, measure it, and fix it without a human pointing at problems.

This skill supplies all four.

## When to use it

| Job | How it runs | What it gives you |
|---|---|---|
| Pitch or investor deck | You click through it live | A story arc built for a decision, speaker notes, a demo moment with a real product screen |
| Talk or keynote | You click | Chapter cards, quotes, numbers that count up as you say them |
| Portfolio or website showcase | Plays on its own (`?mode=auto`) or follows scroll (`?mode=scroll`) | A hero piece that works as an embed, no server needed |
| Podcast episode | Synced to the episode's audio, or read by scrolling | A podcast turned into a moving magazine: pull quotes lit word by word as they are spoken |
| Case study, data story, launch | Click, auto or scroll | Charts that build, sourced stats, a customer quote |
| Social video | Exported to MP4 | The same deck as a LinkedIn, X or YouTube clip, with an optional sound track |

**Say things like:** "make a deck that feels like a film", "cinematic pitch for my investor meeting", "turn this podcast episode into something people watch", "a showcase for my site", or `/stagecraft`.

I'm using it for Master Ed pitch decks, the showcase on my site, and Pagecast, my own project for turning podcasts into visual pieces (repo coming soon).

**Not for:** office slides other people will edit by hand, static one-page documents, or decks that must be PowerPoint files.

## How it works

**The short version:** a Stagecraft deck is a small real-time program, not a document. Like a video game, it redraws the screen about 60 times a second. Each frame asks one question, "where are we in the story right now?", and draws the answer. Text sits on top as ordinary web text. Everything ships as one HTML file.

```
 your story (main.js) ──► engine ──► GPU draws the world (WebGL shaders)
                                └──► browser draws the text (HTML, measurable)
          esbuild bundles code, fonts and sound into one index.html (about 1 MB)
```

**WebGL** is the browser's built-in door to the graphics card (GPU). A CPU does one thing after another; a GPU does thousands of small things at once, which is what you want when a screen has two million pixels. Stagecraft uses it through **three.js**, a free open-source 3D library.

**Shaders** are tiny programs, written in a language called **GLSL**, that the GPU runs once for every pixel, all in parallel. Each answers: "given this pixel's position and the time, what colour is it?" The mountains, the ink-spread transition and the glowing backgrounds are each a few dozen lines of GLSL. No images or video, which is why the file is small and the motion smooth.

**Noise math** is how formulas look natural. Pure randomness is TV static. *Noise* is randomness that changes smoothly. Stack several layers of it, each finer and fainter (called *fbm*), and you get mountains, clouds and smoke. In the demo, `height = fbm(x, z)` is the entire landscape.

**Why "a small game engine":** a slide tool stores pages; a game engine runs a loop. Stagecraft runs a loop, treats every scene as a pure function of time (so any moment can be jumped to, screenshotted or recorded exactly), renders each scene off-screen and blends them with transition shaders, and lets the same timeline be driven by clicks, a clock, scroll position or an audio track.

**Music** is synthesised live with the browser's Web Audio API, the way a hardware synthesiser works. Each scene holds a chord in a long, dark reverb, over textures that match the picture: water lapping under the river, wind and open air over the mountains, the hush of a room behind the editorial pages. A riser is drawn up through every transition, the next scene lands with a low swell and a glass arpeggio, and chords change on the beats that matter. That is why the sound seems to move with the motion. No sound files, no licences, no subscriptions.

**The bundler** (esbuild) stitches the many source files into one script; the build inlines that script and the fonts into a single HTML file. No server, no internet needed on the day.

The full plain-language explainer is in [`references/technology.md`](skills/stagecraft/references/technology.md).

## The eval loop

The agent does not hand you a deck it has not looked at.

```
build ──► render every beat headless ──► measure ──► look at the contact sheet ──► fix the worst three ──► repeat
```

`scripts/eval.mjs` opens the deck in headless Chrome with Playwright, steps through every beat and transition, and checks:

- console errors, shader failures and blank frames
- text size and **contrast measured against the actual pixels behind each word**
- words per beat, safe margins, overlaps, text off stage
- beat timing, transition length, how many transition styles
- GPU cost (draw calls, triangles)
- banned marketing words and em dashes
- the soundtrack, rendered offline: no clipping, sitting under the story, no dead air

It writes a report with a fix for each problem, a contact sheet of every frame, and a blurred "squint" sheet for judging hierarchy. The agent then critiques the sheets against a ten-point visual rubric (one idea per frame, rhythm, colour discipline, no generic tells, every number sourced) and goes again. A deck ships only with zero errors.

![Contact sheet produced by the eval loop for the showcase deck](docs/images/contact.jpg)

## What's inside

| Part | What it does |
|---|---|
| `SKILL.md` | The workflow: understand the job, story and beat sheet, theme, scenes, eval loop, deliver |
| `references/` | story arcs, copy rules, design taste, motion timing, music and sound, scene recipes, engine API, eval rubric, podcast method, technology explainer |
| `template/` | the engine plus a working 9-scene showcase deck to copy |
| 9 scene recipes | title, split (draggable before and after), procedural world, particle swarm, stat, chart, quote, editorial spread, product demo |
| 7 transitions | ink, fade, dissolve, zoom, iris, slats, push |
| 4 drivers | present (clicks), auto (clock), scroll, audio (a track is the clock) |
| Generative score | chords per scene and beat, beds (water, wind, air, night, room), risers, blooms, glass notes; rendered into exported video in sync |
| `scripts/eval.mjs` | the automated visual eval |
| `scripts/record.mjs` | frame-exact MP4 export with the score rendered in, or `--audio` for your own track |

Accessibility is built in: text is real HTML (screen readers, selection, crisp at any size), `prefers-reduced-motion` turns transitions into fades, and there is a fallback when WebGL is unavailable.

## Install

**Any agent (skills CLI):**
```bash
npx skills add mahtabsoin/stagecraft
```

**Claude Code (manual):**
```bash
git clone https://github.com/mahtabsoin/stagecraft /tmp/stagecraft
cp -r /tmp/stagecraft/skills/stagecraft ~/.claude/skills/
```

**Codex (manual):**
```bash
git clone https://github.com/mahtabsoin/stagecraft /tmp/stagecraft
cp -r /tmp/stagecraft/skills/stagecraft ~/.agents/skills/
```

**Other agents (Muse, Hermes Agent, OpenClaw, and more):** copy `skills/stagecraft/` into your agent's skills folder, or point the agent at `skills/stagecraft/SKILL.md` and ask it to follow it.

**Needs:** Node 18 or later, Chrome or Chromium (for the eval and video; set `CHROME_PATH` if it lives somewhere unusual), and ffmpeg (for contact sheets and video).

## Quick start by hand

```bash
cp -r skills/stagecraft/template my-deck
cp -r skills/stagecraft/scripts my-deck/tools
cd my-deck && npm install
npm run build     # dist/index.html
npm run eval      # eval/report.md, eval/contact.png
npm run record    # deck.mp4
```

Edit `src/main.js` (the story) and `src/theme.js` (the look). Ship `dist/index.html`.

## Costs and licences

Nothing to pay. three.js (MIT), esbuild (MIT), Playwright (Apache 2.0), fonts from Fontsource (SIL Open Font License), ffmpeg (LGPL). The output file has no runtime dependencies and makes no network requests.

## Credits

The taste and story references draw on Nancy Duarte's *Resonate*, Garr Reynolds' *Presentation Zen*, Andy Raskin's strategic narrative, Saul Bass's title sequences, Disney's animation principles as applied to interface motion, The Pudding's visual essays, and editorial magazine design. Sources are listed in [`references/taste.md`](skills/stagecraft/references/taste.md).

## License

MIT
