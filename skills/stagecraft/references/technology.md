# The technology, in plain words

Read this when you need to explain how a Stagecraft deck works, to a person or to yourself. No special libraries beyond one free 3D library, no subscriptions, no paid services. Everything runs in the browser of whoever opens the file.

## The 36,000 ft view

A Stagecraft deck is a small real-time program, not a document. Like a video game, it redraws the whole screen about 60 times a second. Each frame it asks one question: "where are we in the story right now?" and draws the answer. Text sits on top as ordinary web text. The whole thing ships as one HTML file that works offline.

```
 your story (main.js) ──► engine (deck.js) ──► GPU draws the world (WebGL)
                                          └──► browser draws the text (HTML)
                build.mjs bundles all of it, fonts and sound included, into one index.html
```

## WebGL: the graphics card, from a web page

Your computer has two kinds of processor. The CPU does one thing after another, very fast. The GPU (graphics card) does thousands of small things at the same time. Screens are made of about two million pixels, so the GPU is the right tool for drawing them.

WebGL is the browser's door to the GPU. Every modern browser has it built in. Nothing to install. Stagecraft uses WebGL2 through **three.js**, a free, open-source library that handles the plumbing (cameras, meshes, render targets) so the deck code can focus on what to draw.

## Shaders and GLSL: tiny programs that run per pixel

A **shader** is a small program the GPU runs once for every pixel (a fragment shader) or every point of a 3D shape (a vertex shader), all in parallel. **GLSL** is the C-like language they are written in.

A shader answers one question: "given this pixel's position and the current time, what colour is it?" Write that answer as a formula and the GPU paints a whole moving world with it. The mountains, the ink-spread transition, the glowing field behind the title: each is a few dozen lines of GLSL, not an image or a video.

That is why the file is small and the motion is smooth: there are no pictures to load, only formulas to evaluate.

## Noise math: how formulas look natural

Pure randomness looks like TV static. **Noise** (Perlin or simplex noise) is randomness that changes smoothly: nearby points get similar values. Feed it a position and you get a gentle hill-and-valley value.

Stack several copies, each twice as detailed and half as strong, and you get **fbm** (fractal Brownian motion). Big shapes, then medium, then fine detail: that is what mountains, clouds and smoke look like. **Domain warping** feeds noise into its own input, which bends it into the swirling, ink-like shapes you see in the backgrounds.

In the showcase, `height = fbm(x, z)` is the entire landscape.

## Why "a small game engine"

A slide tool stores pages. A game engine runs a loop: read input, update the world, draw a frame, repeat. Stagecraft is the second kind:

- **The loop.** `requestAnimationFrame` calls the engine every frame.
- **Scenes as functions of time.** Each scene is told "you are on beat 2, 0.8 seconds in" and draws itself from that alone. No hidden state, so any moment can be jumped to, replayed, screenshotted or recorded.
- **Drivers.** The same timeline can be driven by a speaker's clicks, a clock, the reader's scroll position, or an audio track.
- **Render targets and passes.** Each scene draws into an off-screen image. A transition shader blends the outgoing and incoming images. A final pass adds film grain and vignette.
- **Input.** Keys, clicks, swipes and drag (the split scene's divider) feed into the scenes.

## Text stays HTML

Text is ordinary web text on a layer above the canvas, not pixels in the GPU image. That keeps it crisp at any size, selectable, readable by screen readers, and, crucially, measurable. The eval script asks the browser for every text box's size, position and colour and checks them against the pixels behind.

## Music without a subscription

The soundtrack is synthesised live with the **Web Audio API**, built into every browser, the same way a hardware synthesiser works: oscillators, filters, envelopes and a reverb. No sound files, no licences.

- **The bed:** each scene holds a chord (detuned saw waves through a slowly breathing filter, spread across the stereo field, in a long dark reverb), a sub under it, and textures generated from noise that match the picture: water lapping, wind, open air, a still night, a quiet room.
- **The pacing:** a riser through every transition, a low swell and a glass arpeggio when the next scene lands, a chord change on the beats that matter. That is why the sound seems to move with the picture.
- **The life:** sparse bell-like notes picked by chance from the current chord, echoing in a delay.

Everything is scheduled on the audio clock from the same events as the picture, so the video export can render the soundtrack offline, frame-exact. For a podcast piece, the episode's own audio file is embedded and becomes the clock.

## The bundler: esbuild

The source is split across many small files (engine, scenes, transitions, theme). A **bundler** reads them all, follows the imports, and stitches them into one JavaScript file. **esbuild** is a free, very fast bundler. `build.mjs` then embeds that script, plus the fonts as base64 text, into a single `index.html` of about 1 MB.

One file means: no server, no internet needed on the day, nothing to break, and it opens anywhere: a Claude artifact, a website, an email attachment, a USB stick.

## The eval loop: a robot in the audience

`scripts/eval.mjs` opens the deck in headless Chrome (a browser with no window) using **Playwright**, steps through every beat and transition, and screenshots each one. It measures what can be measured (console errors, blank frames, text size, contrast against the actual pixels, words per beat, overlaps, timing, GPU cost) and writes a report, a contact sheet of every frame, and a blurred "squint" sheet for judging hierarchy. The agent then looks at the sheets, the way a designer would, and fixes the worst problems first.

## Video export

Because every frame is a pure function of time, `scripts/record.mjs` can step the deck frame by frame in headless Chrome and pipe the screenshots into **ffmpeg** to make an MP4. That is how a deck becomes a LinkedIn or YouTube video.

## Can an agent build this out of the box?

Mostly yes. A strong coding agent knows three.js, GLSL and the browser APIs. What it lacks by default is taste, a story method, a reliable engine pattern, and a way to see its own output. That is what this skill supplies: the references (taste, story, motion, copy), a tested engine and scene recipes, and the eval loop.

## What it costs

Nothing. three.js (MIT), esbuild (MIT), Playwright (Apache 2.0), fonts from Fontsource (Open Font License), ffmpeg (LGPL/GPL). The output file has no runtime dependencies.
