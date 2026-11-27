// Score: a generative soundtrack, synthesised in the browser. No files, no licences, no subscriptions.
//
// What you hear, from the bottom up:
//   sub      a sine an octave or two under the chord root. Felt more than heard.
//   pad      the chord, held: detuned saws and a sine per note, through a slowly breathing low-pass,
//            spread across the stereo field, drowned in a long dark reverb. This is the "awe".
//   beds     continuous textures tied to what is on screen: water, wind, air, night, room.
//   glass    bell-like FM notes from the current chord, scattered sparsely, echoing in the delay.
//   pulse    a soft heartbeat and tick, for scenes about time, data or machines.
//   moments  a riser through each transition, a bloom (low swell plus a glass arpeggio) on arrival,
//            a chord change or a glass accent on each beat. This is what makes sound pace the motion.
//
// The score is driven by events (scene, beat) at times on an AudioContext clock, so the same calls
// render live in a browser or offline into a WAV for video export. Every texture is deterministic
// from the seed, which is why the exported soundtrack matches the picture.

const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
const midi = (n) => { const m = /^([A-G][#b]?)(-?\d)$/.exec(n); return 12 * (+m[2] + 1) + NOTE[m[1]]; };
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

// Chords, written in D and transposed to the deck's key. [bass, pad voicing]. Open voicings with
// added 9ths and lydian 11ths: bright, unresolved, cinematic. Names follow the role in the key.
export const CHORDS = {
  I: ['D2', 'A3 D4 F#4 A4 E5'], // home
  Imaj9: ['D2', 'A3 C#4 F#4 A4 E5'], // home, glowing
  sus: ['D2', 'A3 D4 E4 A4 E5'], // home, undecided: quotes, questions
  ii: ['E2', 'G3 B3 D4 F#4 A4'], // gentle motion
  iii: ['F#2', 'A3 C#4 E4 A4 C#5'], // reflective
  IV: ['G1', 'B3 D4 F#4 A4 C#5'], // the lift (lydian): wonder, the promised land
  V: ['A1', 'B3 E4 A4 D5'], // suspended dominant: anticipation
  vi: ['B1', 'A3 D4 F#4 C#5'], // the problem, the tension
  bVI: ['Bb1', 'A3 D4 F4 C5 E5'], // borrowed: something new arrives
  bVII: ['C2', 'G3 B3 E4 G4 D5'], // borrowed: rising, the turn
};
export const PROGRESSION = ['I', 'vi', 'IV', 'Imaj9', 'bVI', 'V', 'ii', 'sus', 'I'];

// How loud each bed sits when a cue asks for 1.0
const BED = { water: 0.55, wind: 0.42, air: 0.12, night: 0.5, room: 0.32 };

function mulberry(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// A long, dark, diffuse reverb, generated: noise that decays and loses its highs as it goes.
function impulse(ctx, sec, decay, seed = 7) {
  const sr = ctx.sampleRate, n = Math.floor(sec * sr), pre = Math.floor(0.025 * sr), b = ctx.createBuffer(2, n, sr), r = mulberry(seed);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c); let y = 0;
    for (let i = pre; i < n; i++) {
      const x = i / n, a = 0.85 * (1 - x) ** 1.6 + 0.04; // one-pole low-pass, closing over time
      y += a * ((r() * 2 - 1) - y); d[i] = y * (1 - x) ** decay * (i < pre + 600 ? (i - pre) / 600 : 1);
    }
  }
  return b;
}

function noiseBuffers(ctx, seed = 3) {
  const sr = ctx.sampleRate, n = sr * 6, r = mulberry(seed);
  const white = ctx.createBuffer(2, n, sr), brown = ctx.createBuffer(2, n, sr);
  for (let c = 0; c < 2; c++) {
    const w = white.getChannelData(c), br = brown.getChannelData(c); let b = 0;
    for (let i = 0; i < n; i++) { const v = r() * 2 - 1; w[i] = v; b = (b + 0.02 * v) / 1.02; br[i] = b * 1.4; }
  }
  return { white, brown };
}

// The mix bus: everything goes through here. Glue compression, then a limiter, so nothing clips.
export function createMix(ctx, { volume = 0.9 } = {}) {
  const node = (type, props = {}) => { const n = ctx[type](); for (const k in props) { if (n[k] instanceof AudioParam) n[k].value = props[k]; else n[k] = props[k]; } return n; };
  const out = node('createGain', { gain: volume });
  const glue = node('createDynamicsCompressor', { threshold: -22, knee: 14, ratio: 2.4, attack: 0.03, release: 0.5 });
  const limit = node('createDynamicsCompressor', { threshold: -5, knee: 0, ratio: 20, attack: 0.002, release: 0.2 });
  out.connect(glue); glue.connect(limit); limit.connect(ctx.destination);
  // reverb: filtered on the way in so the tail is dark and the low end stays clean
  const verbIn = node('createGain'), vhp = node('createBiquadFilter', { type: 'highpass', frequency: 160 }), vlp = node('createBiquadFilter', { type: 'lowpass', frequency: 5200 });
  const verb = node('createConvolver'); verb.buffer = impulse(ctx, 7, 2.4);
  const wet = node('createGain', { gain: 0.85 });
  verbIn.connect(vhp); vhp.connect(vlp); vlp.connect(verb); verb.connect(wet); wet.connect(out);
  // a dotted-eighth echo at 70 bpm that darkens each repeat, feeding the reverb
  const delayIn = node('createGain'), delay = ctx.createDelay(3); delay.delayTime.value = 0.643;
  const fb = node('createGain', { gain: 0.42 }), dlp = node('createBiquadFilter', { type: 'lowpass', frequency: 2600 }), dOut = node('createGain', { gain: 0.6 });
  delayIn.connect(delay); delay.connect(dlp); dlp.connect(fb); fb.connect(delay); dlp.connect(dOut); dOut.connect(out); dOut.connect(verbIn);
  const send = (src, { dry = 1, verb: v = 0, delay: d = 0 } = {}) => {
    if (dry) { const g = node('createGain', { gain: dry }); src.connect(g); g.connect(out); }
    if (v) { const g = node('createGain', { gain: v }); src.connect(g); g.connect(verbIn); }
    if (d) { const g = node('createGain', { gain: d }); src.connect(g); g.connect(delayIn); }
  };
  return { ctx, out, node, send, volume };
}

export function createScore(ctx, mix, { key = 'D', seed = 1, chords = {} } = {}) {
  const { node, send } = mix;
  const shift = ((((NOTE[key] ?? 2) - 2) % 12) + 18) % 12 - 6; // transpose from D, nearest direction
  const table = { ...CHORDS, ...chords };
  const chordNotes = (name) => { const c = table[name] || table.I; return [midi(c[0]) + shift, c[1].split(' ').map((n) => midi(n) + shift)]; };
  const rnd = mulberry(seed * 9973);
  const { white, brown } = noiseBuffers(ctx, seed);
  const loop = (buf, t, offset = 0) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(t, offset % 6); return s; };
  const lfo = (freq, amp, t, phase = 0) => { const o = node('createOscillator', { frequency: freq }); const g = node('createGain', { gain: amp }); o.connect(g); o.start(t + phase); g.osc = o; return g; };
  const set = (param, v, t, tc) => { param.cancelScheduledValues(t); param.setTargetAtTime(v, t, Math.max(0.01, tc)); };

  let cue = null, chord = null, pad = null, genUntil = 0, beds = null;

  // ---------- pad + sub ----------
  function padOn(name, t, att, c) {
    const [bass, notes] = chordNotes(name);
    const level = 0.17 * (c.pad ?? 0.6), cut = 420 * 2 ** ((c.bright ?? 0.45) * 3.2);
    const g = node('createGain', { gain: 0 }); g.gain.setTargetAtTime(level, t, att / 3);
    const f = node('createBiquadFilter', { type: 'lowpass', Q: 0.7 });
    f.frequency.setValueAtTime(cut * 0.35, t); f.frequency.exponentialRampToValueAtTime(cut, t + att * 1.3 + 0.01);
    const breath = lfo(0.045 + rnd() * 0.03, cut * 0.3, t); breath.connect(f.frequency); // the breathing
    const vib = lfo(0.17, 4, t); // a slow shared vibrato, in cents
    const oscs = [breath.osc, vib.osc];
    notes.forEach((m, k) => {
      const pan = node('createStereoPanner', { pan: notes.length > 1 ? (k / (notes.length - 1) * 2 - 1) * 0.7 : 0 });
      const ng = node('createGain', { gain: 1 / notes.length });
      [[-7, 'sawtooth', 0.6], [7, 'sawtooth', 0.6], [0, 'sine', 0.55]].forEach(([det, type, amp]) => {
        const o = node('createOscillator', { type, frequency: hz(m) }); o.detune.value = det + (rnd() - 0.5) * 4; vib.connect(o.detune);
        const og = node('createGain', { gain: amp }); o.connect(og); og.connect(ng); o.start(t); oscs.push(o);
      });
      if (k >= notes.length - 2) { // a halo: the top notes again an octave up, faint and slowly pulsing
        const h = node('createOscillator', { type: 'sine', frequency: hz(m + 12) }); const hg = node('createGain', { gain: 0.22 });
        const hl = lfo(0.11 + k * 0.03, 0.12, t, k); hl.connect(hg.gain); h.connect(hg); hg.connect(ng); h.start(t); oscs.push(h, hl.osc);
      }
      ng.connect(pan); pan.connect(f);
    });
    f.connect(g); send(g, { dry: 0.6, verb: 0.75, delay: 0.05 });
    // sub: root, one octave and a bit under the pad
    const sg = node('createGain', { gain: 0 }); sg.gain.setTargetAtTime(0.045 * (c.sub ?? 0.7), t, att / 2.5);
    [0, 12].forEach((o, i) => { const s = node('createOscillator', { type: 'sine', frequency: hz(bass + o) }); const a = node('createGain', { gain: i ? 0.25 : 1 }); s.connect(a); a.connect(sg); s.start(t); oscs.push(s); });
    send(sg, { dry: 1, verb: 0.08 });
    return { name, g, sg, oscs, stop(t2, rel) { set(g.gain, 0, t2, rel / 3); set(sg.gain, 0, t2, rel / 3); oscs.forEach((o) => o.stop(t2 + rel * 2.5 + 0.5)); } };
  }
  function changeChord(name, t, xfade, c) {
    if (pad && pad.name === name) { set(pad.g.gain, 0.17 * (c.pad ?? 0.6), t, xfade / 3); return; }
    const old = pad; pad = padOn(name, t, xfade, c); chord = name;
    if (old) old.stop(t, xfade);
  }

  // ---------- beds ----------
  function makeBeds(t) {
    const mk = (fn) => { const bus = node('createGain', { gain: 0 }); const hp = node('createBiquadFilter', { type: 'highpass', frequency: 75, Q: 0.6 }); fn(bus); bus.connect(hp); send(hp, { dry: 1, verb: 0.22 }); return bus; };
    return {
      // water: a low swell that rises and falls like a hull on a slow sea, and lapping on top
      water: mk((bus) => {
        const lp = node('createBiquadFilter', { type: 'lowpass', frequency: 380 }); const sw = node('createGain', { gain: 0.5 });
        loop(brown, t, 1.3).connect(lp); lp.connect(sw); lfo(0.085, 0.3, t).connect(sw.gain); lfo(0.13, 0.18, t, 2).connect(sw.gain);
        const bp = node('createBiquadFilter', { type: 'bandpass', frequency: 950, Q: 0.9 }); const lap = node('createGain', { gain: 0.22 });
        loop(white, t, 2.1).connect(bp); bp.connect(lap); lfo(0.31, 0.12, t).connect(lap.gain); lfo(0.47, 0.08, t, 1).connect(lap.gain);
        lfo(0.11, 300, t).connect(bp.frequency);
        const pan = node('createStereoPanner'); lfo(0.04, 0.35, t).connect(pan.pan);
        sw.connect(pan); lap.connect(pan); pan.connect(bus);
      }),
      // wind: a band of noise that wanders, with a faint whistle above it
      wind: mk((bus) => {
        const bp = node('createBiquadFilter', { type: 'bandpass', frequency: 520, Q: 0.8 }); const g = node('createGain', { gain: 0.6 });
        loop(brown, t, 3.7).connect(bp); bp.connect(g); lfo(0.055, 260, t).connect(bp.frequency); lfo(0.09, 0.3, t).connect(g.gain);
        const wh = node('createBiquadFilter', { type: 'bandpass', frequency: 1700, Q: 9 }); const wg = node('createGain', { gain: 0.05 });
        loop(white, t, 4.4).connect(wh); wh.connect(wg); lfo(0.035, 420, t).connect(wh.frequency); lfo(0.07, 0.04, t, 3).connect(wg.gain);
        const pan = node('createStereoPanner'); lfo(0.03, 0.5, t).connect(pan.pan);
        g.connect(pan); wg.connect(pan); pan.connect(bus);
      }),
      // air: the high hiss of open sky and sunlight, barely there
      air: mk((bus) => {
        const hp = node('createBiquadFilter', { type: 'highpass', frequency: 5500 }); const g = node('createGain', { gain: 0.5 });
        loop(white, t, 0.7).connect(hp); hp.connect(g); lfo(0.06, 0.25, t).connect(g.gain); g.connect(bus);
      }),
      // night: a deep, still rumble under everything
      night: mk((bus) => {
        const lp = node('createBiquadFilter', { type: 'lowpass', frequency: 240 }); const g = node('createGain', { gain: 0.7 });
        loop(brown, t, 5.1).connect(lp); lp.connect(g); lfo(0.05, 0.2, t).connect(g.gain); g.connect(bus);
      }),
      // room: the warm hush of a quiet room or paper, a breath of tape hiss
      room: mk((bus) => {
        const lp = node('createBiquadFilter', { type: 'lowpass', frequency: 420 }); const g = node('createGain', { gain: 0.5 });
        loop(brown, t, 2.9).connect(lp); lp.connect(g); g.connect(bus);
        const hs = node('createBiquadFilter', { type: 'bandpass', frequency: 3200, Q: 0.4 }); const hg = node('createGain', { gain: 0.03 });
        loop(white, t, 3.3).connect(hs); hs.connect(hg); hg.connect(bus);
      }),
    };
  }
  function bedsTo(c, t, tc) { if (!beds) beds = makeBeds(t); for (const k in beds) set(beds[k].gain, (c.amb?.[k] ?? 0) * BED[k], t, tc); }

  // ---------- notes ----------
  // glass: two-operator FM, a bell with a soft strike. Lives mostly in the reverb and the echo.
  function glass(m, t, vel = 0.5, pan = 0) {
    const f = hz(m), dur = 2.2 + vel * 2;
    const car = node('createOscillator', { type: 'sine', frequency: f }), mod = node('createOscillator', { type: 'sine', frequency: f * 3.5 });
    const mg = node('createGain', { gain: 0 }); mg.gain.setValueAtTime(f * 1.4 * vel, t); mg.gain.exponentialRampToValueAtTime(f * 0.02 + 0.01, t + 0.7);
    mod.connect(mg); mg.connect(car.frequency);
    const g = node('createGain', { gain: 0 }); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.1 * vel, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const p = node('createStereoPanner', { pan }); car.connect(g); g.connect(p); send(p, { dry: 0.45, verb: 0.8, delay: 0.4 });
    car.start(t); mod.start(t); car.stop(t + dur + 0.1); mod.stop(t + dur + 0.1);
  }
  const upper = (oct = 1) => { const [, n] = chordNotes(chord || 'I'); return n.map((m) => m + 12 * oct); };
  function arpeggio(t, n = 4, gap = 0.07, vel = 0.45) {
    const pool = upper(1); const start = Math.floor(rnd() * 2);
    for (let i = 0; i < n; i++) glass(pool[(start + i * 2) % pool.length] + (i >= pool.length / 2 ? 12 : 0), t + i * gap, vel * (1 - i * 0.12), (i / Math.max(1, n - 1)) * 1.2 - 0.6);
  }
  // low swell on arrival: weight without a hit
  function bloom(t, amt = 1) {
    const [bass] = chordNotes(chord || 'I');
    const o = node('createOscillator', { type: 'sine' }); o.frequency.setValueAtTime(hz(bass + 12), t); o.frequency.exponentialRampToValueAtTime(hz(bass), t + 1.2);
    const g = node('createGain', { gain: 0 }); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12 * amt, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 3);
    o.connect(g); send(g, { dry: 1, verb: 0.3 }); o.start(t); o.stop(t + 3.1);
  }
  // riser: air drawn upward through the transition, released at the arrival
  function riser(t, td) {
    const s = loop(white, t, rnd() * 5); const bp = node('createBiquadFilter', { type: 'bandpass', Q: 1.1 });
    bp.frequency.setValueAtTime(260, t); bp.frequency.exponentialRampToValueAtTime(3200, t + td * 0.62);
    const g = node('createGain', { gain: 0 }); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + td * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + td * 0.62 + 0.9);
    const p = node('createStereoPanner'); p.pan.setValueAtTime(-0.4, t); p.pan.linearRampToValueAtTime(0.4, t + td);
    s.connect(bp); bp.connect(g); g.connect(p); send(p, { dry: 0.7, verb: 0.6 }); s.stop(t + td + 1.2);
  }
  function pulseAt(t, vel) {
    const o = node('createOscillator', { type: 'sine' }); o.frequency.setValueAtTime(78, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.18);
    const g = node('createGain', { gain: 0 }); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.2 * vel, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    o.connect(g); send(g, { dry: 1, verb: 0.12 }); o.start(t); o.stop(t + 0.4);
    const k = node('createOscillator', { type: 'sine', frequency: 2100 }); const kg = node('createGain', { gain: 0 });
    kg.gain.setValueAtTime(0, t + 0.5); kg.gain.linearRampToValueAtTime(0.025 * vel, t + 0.5 + 0.002); kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.5 + 0.05);
    k.connect(kg); send(kg, { dry: 0.6, verb: 0.3, delay: 0.25 }); k.start(t + 0.5); k.stop(t + 0.6);
  }

  // ---------- generators: fill the time between events ----------
  let nextGlass = 0, nextPulse = 0;
  function fill(until) {
    if (!cue) return;
    const d = cue.sparkle ?? 0.15, p = cue.pulse ?? 0;
    if (d > 0.01) {
      if (nextGlass < genUntil) nextGlass = genUntil + rnd() * 1.5;
      while (nextGlass < until) {
        const pool = upper(rnd() < 0.7 ? 1 : 2); glass(pool[Math.floor(rnd() * pool.length)], nextGlass, 0.2 + rnd() * 0.45 * (0.5 + d), rnd() * 1.4 - 0.7);
        nextGlass += (-Math.log(1 - rnd() * 0.999) / (0.12 + d * 1.1)) + 0.25; // Poisson spacing, never crowded
      }
    }
    if (p > 0.01) {
      const period = 60 / 64; if (nextPulse < genUntil) nextPulse = Math.ceil(genUntil / period) * period;
      while (nextPulse < until) { pulseAt(nextPulse, p); nextPulse += period; }
    }
    genUntil = Math.max(genUntil, until);
  }

  // ---------- events ----------
  return {
    // A scene arrives at t, through a transition td seconds long. jump: no riser (going back, scrubbing).
    scene(c, t, td = 0, { jump = false } = {}) {
      fill(t); cue = c; genUntil = Math.max(genUntil, t);
      const name = (c.chords && c.chords[0]) || c.chord || 'I';
      const xf = jump ? 1.2 : Math.max(1.4, td * 1.1);
      if (td > 0.05 && !jump) riser(t, td);
      changeChord(name, t + (jump ? 0 : td * 0.25), xf, c);
      bedsTo(c, t, jump ? 0.6 : Math.max(0.5, td * 0.6));
      if (!jump && c.bloom !== false) { const ta = t + td * 0.6; bloom(ta, c.boom ?? 0.8); arpeggio(ta + 0.05, 4, 0.08, 0.42); }
    },
    // Beat i of the current scene starts at t.
    beat(c, i, t) {
      fill(t); cue = c;
      const next = c.chords && c.chords[Math.min(i, c.chords.length - 1)];
      if (next && next !== chord) { changeChord(next, t, 1.8, c); arpeggio(t + 0.1, 3, 0.09, 0.4); bloom(t, 0.5); }
      else if (c.accent !== false) arpeggio(t, 2, 0.12, 0.3);
    },
    fill,
    end(t, fade = 4) { fill(t); cue = null; if (pad) pad.stop(t, fade); if (beds) for (const k in beds) set(beds[k].gain, 0, t, fade / 3); },
    get chord() { return chord; },
  };
}

// Default cue for a scene: what the recipe suggests, what the scene asks for, a chord from the progression.
export function cueFor(def, i, opts = {}) {
  const prog = opts.progression || PROGRESSION;
  const c = { ...(def.scoreDefaults || {}), ...(def.score || {}) };
  c.amb = { ...(def.scoreDefaults?.amb || {}), ...(def.score?.amb || {}) };
  if (!c.chord && !c.chords) c.chord = prog[i % prog.length];
  return c;
}

// Render a whole timeline offline (video export, the audio eval). events: [{ type: 'scene'|'beat'|'end', t, cue, td, i }]
export async function renderOffline(events, { seconds, sampleRate = 44100, key, seed, volume } = {}) {
  const ctx = new OfflineAudioContext(2, Math.ceil((seconds + 4) * sampleRate), sampleRate);
  const mix = createMix(ctx, { volume }); const score = createScore(ctx, mix, { key, seed });
  for (const e of events) {
    if (e.type === 'scene') score.scene(e.cue, e.t, e.td);
    else if (e.type === 'beat') score.beat(e.cue, e.i, e.t);
  }
  score.end(seconds, 3.5); score.fill(seconds);
  return ctx.startRendering();
}
