// The deck. This is the file you edit: the story, in order, one scene per idea.
// Read references/story.md before writing it and references/taste.md before styling it.
import { startDeck } from './engine/deck.js';
import { injectStyle } from './engine/style.js';
import { theme } from './theme.js';
import { titleScene, worldScene, swarmScene, splitScene, editorialScene, quoteScene, productScene } from './scenes/index.js';

const evalScreen = `
<div style="font:15px/1.4 var(--mono);color:#1b1d21;padding:36px 40px;background:#f6f3ed;height:100%">
  <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:26px">
    <div style="font:700 30px var(--text);letter-spacing:-.02em">Eval report</div><div style="color:#777">stagecraft eval · 10 scenes · 46 frames</div></div>
  <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:28px">
    ${[['Console errors', '0', '#1f8a4c'], ['Blank frames', '0', '#1f8a4c'], ['Text under 28px', '0', '#1f8a4c'], ['Low contrast', '1', '#d0461b']].map(([k, v, c]) => `<div style="background:#fff;border:1px solid #e3ddd2;border-radius:8px;padding:16px"><div style="color:#777;font-size:12px;letter-spacing:.1em;text-transform:uppercase">${k}</div><div style="font:700 40px var(--text);color:${c}">${v}</div></div>`).join('')}
  </div>
  <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:10px">
    ${Array.from({ length: 18 }, (_, i) => `<div style="aspect-ratio:16/9;border-radius:4px;background:${['#0b0f17', '#efebe3', '#1a2233', '#efebe3', '#0b0f17', '#2a1c16'][i % 6]};outline:${i === 9 ? '3px solid #d0461b' : '1px solid #ddd5c8'}"></div>`).join('')}
  </div>
  <div style="margin-top:22px;padding:14px 16px;background:#fff;border-left:4px solid #d0461b">quote/1 · contrast 3.1:1 behind the speaker name. Needs 4.5:1. Darken the field or move the name.</div>
</div>`;

const deck = {
  title: 'Stagecraft',
  theme,
  transition: 'ink', // the signature move; scenes below override it on purpose, not by default
  score: { key: 'D' }, // generative soundtrack. Each scene sets its chords and beds below (references/music.md)
  scenes: [
    titleScene({
      id: 'open', kicker: 'Stagecraft', tone: 'night', score: { chords: ['vi', 'IV'] },
      lines: ['Most slides\nare documents.', 'This one is\na place.'],
      notes: ['Most decks are pages of text you read out loud. Pause here.', 'Click. This is a world you walk through, built in code, running live on the graphics card.'],
    }),
    splitScene({
      id: 'shift', left: 'A slide', right: 'A stage', at: [0.5, 0.22], transition: 'ink', score: { chords: ['vi', 'bVII'], pulse: 0.5 },
      lines: ['A slide shows a page.', 'A stage runs a world.'],
      notes: ['On the left, every cell does the same thing at the same time. That is a template.', 'Drag the line. On the right, every point moves on its own. Nothing here is a picture.'],
    }),
    worldScene({
      id: 'noise', style: 'dusk', transition: 'zoom', transitionOrigin: [0.5, 0.42],
      score: { chords: ['I', 'Imaj9'], amb: { water: 0.7, wind: 0.45, air: 0.6 }, sparkle: 0.3 },
      lines: ['Every hill here\nis a formula.', 'Smooth noise,\nstacked five times.'],
      captions: ['height = fbm(x, z)', 'No 3D models. No photos.'],
      cams: [{ height: 30, pitch: -0.14, speed: 7 }, { height: 52, pitch: -0.3, speed: 4 }],
      notes: ['These mountains are not a model. A noise function says how high the ground is at every point.', 'Fractal noise: big gentle shapes, then smaller ones on top, five times. That is why it reads as terrain.'],
    }),
    worldScene({
      id: 'survey', style: 'contour', transition: 'ink', seed: 1.7, score: { chord: 'iii' },
      lines: ['Same formula.\nDrawn as a survey.'], captions: ['A line every 2.5 units of height'],
      cams: [{ height: 70, pitch: -0.55, speed: 3 }],
      notes: ['Same landscape maths, a different shader: draw a line wherever the height crosses a round number.'],
    }),
    swarmScene({
      id: 'swarm', tone: 'night', transition: 'zoom', score: { chords: ['bVI', 'bVII', 'I'], sparkle: 0.7 },
      forms: ['cloud', 'sphere', { text: 'ONE FILE' }],
      lines: ['36,000 points.', 'One draw call.', 'Fonts, 3D library and sound, inlined.'],
      notes: ['Every dot is computed on the graphics card each frame.', 'They are drawn in one call, which is why it stays smooth.', 'And all of it ships as one HTML file. No internet needed on the day.'],
    }),
    productScene({
      id: 'evals', tone: 'night', html: evalScreen, transition: 'iris', transitionOrigin: [0.7, 0.5], score: { chords: ['ii', 'V'], pulse: 0.4 },
      lines: ['It checks\nits own work.', 'Then it says\nwhat to fix.'],
      cursor: [{ x: 1110, y: 170 }, { x: 600, y: 790, click: true, box: [40, 760, 1360, 64] }],
      notes: ['Every beat is screenshotted in a headless browser and measured: errors, blank frames, text size, contrast.', 'Measured problems come back as instructions, with the frame they came from.'],
    }),
    editorialScene({
      id: 'podcast', transition: 'slats', score: { chords: ['IV', 'IV', 'Imaj9'] },
      kicker: 'Podcast mode', headline: 'A podcast,\nset in type.', dek: 'An hour of conversation, edited down to the few minutes that matter.',
      body: [
        'Give it a transcript with timestamps. It finds the question the episode is really answering, then the moments that answer it.',
        'Each moment becomes a beat: a pull quote lit word by word as it is said, a number that counts up, a chapter set like a magazine spread.',
        'Play it with the audio and the audio becomes the clock. Read it in silence and the scroll does the same job.',
      ],
      pull: 'An edit, not a transcript.', pullWho: 'Podcast rule one', folio: 'Stagecraft · audio mode',
      notes: ['The same engine, driven by an audio track instead of clicks.', 'Hold this one. People are reading.', 'Six to ten moments from an hour. Never more.'],
    }),
    quoteScene({
      id: 'quote', tone: 'night', transition: 'iris', transitionOrigin: [0.12, 0.25],
      chapter: 'Taste rules', quote: 'A transition is punctuation. Pick one signature move and use it sparingly.', who: 'Stagecraft', role: 'Taste rule four',
      notes: 'This is how a pull quote lands in a podcast piece. Each word arrives as it would be spoken.',
    }),
    titleScene({
      id: 'close', kicker: 'Open source · MIT', tone: 'paper', transition: 'ink', score: { chords: ['IV', 'I'], boom: 1 },
      lines: ['Built to be\nbuilt with.', 'Ask your agent\nfor a stage.'],
      sub: 'github.com/mahtabsoin/stagecraft',
      notes: ['It is a skill: instructions, an engine and an eval loop that any coding agent can use.', 'Give it the story. It builds the stage, checks it, and fixes what it finds.'],
    }),
  ],
};

injectStyle(theme);
// Fonts must be loaded before scenes measure text (the swarm rasterises its words).
const faces = ['800 100px "Schibsted Grotesk"', '500 100px "Schibsted Grotesk"', '400 100px "Schibsted Grotesk"', '700 100px "Schibsted Grotesk"',
  '400 100px "Newsreader"', '500 100px "Newsreader"', 'italic 400 100px "Newsreader"', 'italic 500 100px "Newsreader"', '500 100px "JetBrains Mono"'];
Promise.all(faces.map((f) => document.fonts?.load(f).catch(() => null))).then(() => startDeck(deck));
