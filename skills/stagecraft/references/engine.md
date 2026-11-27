# Engine reference

The API you write against. Source lives in `template/src/engine/`. You edit `src/main.js` (the story), `src/theme.js` (the look) and, when a recipe does not fit, add a file in `src/scenes/`. Leave the engine alone unless you are fixing a bug in it.

## The deck

```js
startDeck({
  title: 'Stagecraft',        // also becomes <title>
  theme,                      // from src/theme.js
  transition: 'ink',          // default between scenes; a scene can override
  mode: 'present',            // present | auto | scroll | audio. URL ?mode= wins
  audio: { src: track },      // optional. Presence switches the default mode to audio
  score: { key: 'D' },        // generative soundtrack (references/music.md). false for none
  sound: true,                // false silences all synthesised sound
  scenes: [ /* scene defs, in order */ ],
});
```

## Drivers (what moves time)

| Mode | Clock | Use it for |
|---|---|---|
| `present` | speaker's clicks; each beat plays then waits | live pitch, talk |
| `auto` | wall clock, loops | website hero, kiosk, video export |
| `scroll` | reader's scroll position across the total length | Pagecast read silently, case study |
| `audio` | `audio.currentTime` of `deck.audio.src` | Pagecast with sound |

Linear modes (auto, scroll, audio) lay every scene out on one timeline: `[transition][beat 0: dur + hold][beat 1] ...`. A beat with `at: 83.2` starts no earlier than 83.2 s into the timeline: use this to lock beats to timestamps in an audio track.

## A scene

```js
{
  id: 'ramp',                     // URL hash #ramp/2, eval labels
  title: 'Ramp time',             // HUD and notes
  beats: [{ dur: 1.6, hold: 4, notes: 'Say this.' }, { dur: 1.2, hold: 4, at: 41.0 }],
  transition: 'iris',             // into this scene. fade|ink|dissolve|zoom|iris|slats|push
  transitionDur: 1.3, transitionOrigin: [0.5, 0.5], transitionTint: '#ff5a1f',
  samples: 4,                     // MSAA for its render target
  hud: { color: 'rgba(255,255,255,.5)' },   // or false
  sound: true,
  score: { chords: ['vi', 'IV'], amb: { night: 0.5 } },   // this scene's music cue (references/music.md)
  create(ctx) {
    // build once: shaders, meshes, text handles
    return {
      update(s) { /* set uniforms and text from s */ },
      render(target, s) { /* draw into target */ },
      pointer(type, x, y) {},     // optional: 'down' | 'move' | 'up' in design pixels
      resize() {},                // optional
    };
  },
}
```

`dur` is the animation, `hold` the time to read or speak after it. In present mode hold is ignored (the speaker clicks).

## ctx (given to create)

| Key | What |
|---|---|
| `THREE`, `gfx`, `W`, `H` | three.js, the renderer wrapper, design size 1920x1080 |
| `theme`, `hex(h)` | colours and fonts; hex to a THREE.Color |
| `text(content, opts)` | a DOM text block (see below) |
| `html(markup, style)` | a raw positioned div on this scene's layer |
| `background(frag, uniforms)` | a full-screen shader; returns `{ u, render(to) }` |
| `glsl` | `common`, `noise` (simplex, fbm, warp), `finish` snippets to prepend |
| `ease, clamp, lerp, range, rng` | timing helpers |
| `sfx(name, opts)` | whoosh, tick, shimmer, thud, type. Plays only while the deck is playing. Goes through the score's reverb |
| `audio`, `pointer`, `calm`, `index`, `deck`, `layer` | lower level |

`gfx.pass(frag, uniforms)` makes a full-screen shader pass; `gfx.target({ samples, scale, depth, float })` an off-screen image; `gfx.draw(scene, camera, target)` draws a three.js scene.

## s (given to update and render every frame)

| Key | What |
|---|---|
| `s.beat`, `s.t`, `s.dt` | current beat index, seconds into it, frame delta |
| `s.k(beat, a, b, ease)` | 0..1 progress of beat `beat` between `a` and `b` seconds. 1 once that beat is past. The workhorse |
| `s.at(i)` | seconds into beat `i` (huge if past, 0 if not reached) |
| `s.enter`, `s.exit`, `s.dir` | transition progress in and out, direction of travel |
| `s.once(key, cond, fn)` | fire a side effect (sound) once per visit |
| `s.calm` | true under prefers-reduced-motion. Shorten or skip motion |
| `s.headless`, `s.playing`, `s.mouse` | eval run, deck running, pointer in design px |

Because everything derives from `s`, scenes must not keep animation state of their own. That is what makes seek, replay, eval and recording exact.

## text(content, opts)

```js
const h = ctx.text('Most slides\nare documents.', {
  x: 120, y: 540, size: 140, font: 'display',   // display | serif | text | mono
  weight: 800, color: theme.paper, width: 1400, align: 'left', valign: 'middle',
  leading: 0.95, tracking: '-0.035em', italic: false, upper: false, tabular: false,
  by: 'word',                                    // split unit for staggered reveals: word | char | line
});
h.show(s.k(0, 0, 1.2), { style: 'mask', stagger: 0.06 });  // mask | rise | blur | type | fade
h.hide(p); h.set('new text'); h.at(x, y); h.el; h.remove();
```

`\n` is a hard line break. Every text block is tagged for the eval, so measured problems point at the scene and beat.

## Keys

Right, Space, PageDown, Enter: next. Left, PageUp, Backspace: back. Home: start. N: speaker notes. F: fullscreen. M: sound on or off. Click or swipe also advance. A small Sound button sits top right; browsers only allow sound after a click.

## URL parameters

`?mode=auto|scroll|audio|present`, `?headless` (eval and record), `#sceneId/beat` deep link.

## Headless API (`window.__stagecraft`)

`ready`, `info()` (scenes, beats, durations, transitions), `go(i, beat, beatTime, p)` (freeze a precise moment), `at(T)` (freeze a timeline time), `stats()` (draw calls, triangles), `soundtrack(from, to)` (renders the score offline, returns levels) and `soundtrackChunk(k)` (its PCM, base64), `inspect()` (text boxes, sizes, words, measured contrast, luma). The eval and record scripts use only this.

## Fallbacks

No WebGL: the text layer still plays over flat theme colour. Reduced motion: transitions become fades and `s.calm` is true.

## Build

`npm run build` writes `dist/index.html`. `npm run dev` builds without minifying. Fonts are listed in `build.mjs` (`FONTS`) and inlined; add a face there and preload it in `main.js`.
