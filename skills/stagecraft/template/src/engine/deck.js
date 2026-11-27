import * as THREE from 'three';
import { createGfx, W, H } from './gfx.js';
import { createText } from './text.js';
import { createAudio } from './audio.js';
import { createScore, cueFor, renderOffline, PROGRESSION } from './score.js';
import { clamp, lerp, range, ease, rng } from './ease.js';
import { common, noise, finish } from './glsl.js';
import { makeTransitionPasses, resetDom } from '../transitions/index.js';
import { hex } from '../theme.js';

// The deck runner. It owns the clock, the input, the transitions and the final frame.
//
// A deck is a list of scenes. A scene is a list of beats. A beat is one idea: it animates for `dur`
// seconds, then holds. What moves time forward is the driver:
//   present (default): the speaker's clicks.     ?mode=auto: a clock.
//   ?mode=scroll: the reader's scroll position.  audio: an audio track (deck.audio).
// Scenes are pure functions of time, so any frame can be rebuilt exactly. That is what makes going
// back, the eval loop and video export work.

const BIG = 1e4; // "this beat finished long ago"
const LEAD = 0.55; // a new scene's first beat starts this far into its incoming transition

export function startDeck(deck) {
  const q = new URLSearchParams(location.search);
  const headless = q.has('headless');
  let mode = q.get('mode') || deck.mode || 'present';
  if (deck.audio && !q.get('mode')) mode = 'audio';
  const theme = deck.theme;
  const calm = !headless && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- page ----------
  document.title = deck.title || 'Stagecraft';
  const root = document.documentElement.style;
  root.setProperty('--display', theme.fonts.display); root.setProperty('--serif', theme.fonts.serif);
  root.setProperty('--text', theme.fonts.text); root.setProperty('--mono', theme.fonts.mono);
  const app = document.createElement('div'); app.className = 'sc-app'; document.body.appendChild(app);
  const canvas = document.createElement('canvas'); canvas.className = 'sc-canvas'; canvas.setAttribute('aria-hidden', 'true');
  const stage = document.createElement('div'); stage.className = 'sc-stage'; stage.setAttribute('role', 'region'); stage.setAttribute('aria-label', deck.title || 'Presentation');
  const live = document.createElement('div'); live.className = 'sc-sr'; live.setAttribute('aria-live', 'polite');
  const hud = document.createElement('div'); hud.className = 'sc-hud';
  const notes = document.createElement('div'); notes.className = 'sc-notes'; notes.hidden = true;
  const bar = document.createElement('div'); bar.className = 'sc-bar';
  app.append(canvas, stage, hud, bar, notes, live);
  let spacer = null;
  if (mode === 'scroll') { document.documentElement.classList.add('sc-scroll'); spacer = document.createElement('div'); spacer.className = 'sc-spacer'; document.body.appendChild(spacer); }

  let gfx = null, glOk = true;
  try { gfx = createGfx(canvas, { headless }); } catch (e) { glOk = false; console.warn('WebGL unavailable, showing text only', e); canvas.remove(); app.classList.add('sc-nogl'); }
  // The score: generative music and beds under the whole deck (engine/score.js). On by default, off for
  // decks that bring their own audio track (a podcast piece) unless deck.score asks for it.
  const scoreOpts = deck.sound === false || deck.score === false || (deck.audio && !deck.score) ? null
    : { key: 'D', seed: 1, volume: 0.9, progression: PROGRESSION, ...(deck.score || {}) };
  let score = null;
  const audio = createAudio({ muted: headless || deck.sound === false, volume: scoreOpts?.volume ?? 0.9, onStart(actx, mix) { if (scoreOpts) { score = createScore(actx, mix, scoreOpts); scoreJump(); } } });
  const pointer = { x: 0, y: 0, px: W / 2, py: H / 2, down: false };

  // ---------- scenes ----------
  const scenes = deck.scenes.map((def, i) => {
    const layer = document.createElement('div'); layer.className = 'sc-layer'; layer.dataset.scene = def.id; layer.style.display = 'none';
    if (def.bg) layer.style.background = 'transparent';
    stage.appendChild(layer);
    const target = glOk ? gfx.target({ samples: def.samples ?? 4 }) : null;
    const ctx = {
      THREE, gfx, W, H, theme, audio, layer, pointer, deck, index: i, calm,
      text: createText(layer, theme), ease, clamp, lerp, range, rng, glsl: { common, noise, finish }, hex,
      // drop raw HTML into the scene (cards, UI mockups, images). Positioned in design pixels.
      html(markup, style = {}) { const d = document.createElement('div'); d.className = 'sc-html'; d.innerHTML = markup; Object.assign(d.style, { position: 'absolute' }, style); layer.appendChild(d); return d; },
      sfx(name, opts) { if (state.playing) audio.play(name, opts); },
      // render a full-screen shader into this scene's target in one call
      background(frag, uniforms) { const p = gfx.pass(frag, uniforms); return { u: p.u, render(to) { p.render(to || target); } }; },
    };
    const inst = def.create(ctx) || {};
    const beats = (def.beats || [{ dur: 1, hold: 4 }]).map((b) => ({ dur: 1, hold: 4, notes: '', ...b }));
    return { def, ctx, inst, beats, layer, target, transition: def.transition || (i === 0 ? null : deck.transition || 'fade'), fired: new Set() };
  });
  const cues = scenes.map((sc, i) => cueFor(sc.def, i, scoreOpts || {}));
  const anow = () => audio.ctx.currentTime + 0.03;
  // score events. Present mode calls these from the clicks; linear modes from the timeline.
  function scoreScene(i, td) { if (score) score.scene(cues[i], anow(), td); }
  function scoreBeat(i, b) { if (score && b > 0) score.beat(cues[i], b, anow()); }
  function scoreJump(i = state.i, b = state.beat) {
    if (!score) return; const c = cues[i];
    score.scene(c.chords ? { ...c, chords: [c.chords[Math.min(b, c.chords.length - 1)]] } : c, anow(), 0, { jump: true });
  }

  // ---------- linear schedule (auto, scroll, audio, record) ----------
  // Each scene: [start, transition, beat 0 ... beat n]. A beat's length is dur + hold, unless a cue says otherwise.
  const tDur = (sc) => (sc.transition ? (calm ? 0.4 : (sc.def.transitionDur ?? (transDefs(sc.transition)?.dur ?? 1))) : 0);
  let schedule = [], total = 0;
  function buildSchedule() {
    schedule = []; let T = 0;
    scenes.forEach((sc, i) => {
      const td = i === 0 ? 0 : tDur(sc);
      const start = T, b0 = T + td * LEAD;
      const starts = []; let bt = b0;
      sc.beats.forEach((b) => { if (b.at != null) bt = Math.max(bt, b.at); starts.push(bt); bt += b.dur + b.hold; });
      const end = bt; schedule.push({ start, td, starts, end }); T = end;
    });
    total = T;
    if (spacer) spacer.style.height = Math.round(total * (deck.scrollPx ?? 260) + innerHeight) + 'px';
  }
  // Where is the story at time T? Returns the frame to draw.
  function locate(T) {
    T = clamp(T, 0, total - 1e-3);
    let i = schedule.findIndex((s) => T < s.end); if (i < 0) i = schedule.length - 1;
    const s = schedule[i];
    let beat = 0; for (let b = 0; b < s.starts.length; b++) if (T >= s.starts[b]) beat = b;
    const cur = { i, beat, beatTime: Math.max(0, T - s.starts[beat]), T };
    if (i > 0 && T < s.start + s.td) {
      const ps = schedule[i - 1], prev = scenes[i - 1];
      return { b: cur, a: { i: i - 1, beat: prev.beats.length - 1, beatTime: BIG, T }, p: (T - s.start) / s.td };
    }
    return { a: cur };
  }

  // ---------- present mode state ----------
  const state = { i: 0, beat: 0, beatStart: 0, trans: null, playing: !headless, dir: 1, notes: false, t0: performance.now() / 1000 };
  const now = () => performance.now() / 1000 - state.t0;
  function next() {
    unlockAudio(); state.dir = 1;
    if (state.trans) { finishTrans(); return; }
    const sc = scenes[state.i];
    if (state.beat < sc.beats.length - 1) { state.beat++; state.beatStart = now(); onBeat(); scoreBeat(state.i, state.beat); return; }
    if (state.i < scenes.length - 1) {
      const to = scenes[state.i + 1], td = tDur(to);
      state.trans = { from: state.i, start: now(), dur: td, name: to.transition };
      state.i++; state.beat = 0; state.beatStart = now() + td * LEAD; onBeat(); sfxTransition(to); scoreScene(state.i, td);
    }
  }
  function prev() {
    state.dir = -1;
    if (state.trans) { state.trans = null; }
    if (state.beat > 0) { state.beat--; state.beatStart = now() - BIG; onBeat(); scoreJump(); return; }
    if (state.i > 0) { state.i--; state.beat = scenes[state.i].beats.length - 1; state.beatStart = now() - BIG; onBeat(); scoreJump(); }
  }
  function finishTrans() { const tr = state.trans; if (!tr) return; state.trans = null; state.beatStart = Math.min(state.beatStart, now()); }
  function goto(i, beat = 0) { state.trans = null; state.i = clamp(i, 0, scenes.length - 1) | 0; state.beat = clamp(beat, 0, scenes[state.i].beats.length - 1) | 0; state.beatStart = now(); onBeat(); scoreJump(); }
  function sfxTransition(to) { if (!scoreOpts && to.def.sound !== false && deck.sound !== false) audio.play('whoosh', { gain: 0.22, dur: tDur(to) * 0.9 }); }
  function onBeat() {
    const sc = scenes[state.i], b = sc.beats[state.beat];
    notes.innerHTML = `<b>${sc.def.title || sc.def.id}</b> · beat ${state.beat + 1}/${sc.beats.length}<p>${(b.notes || '').replace(/\n/g, '<br>')}</p>`;
    live.textContent = sc.layer.innerText.replace(/\s+/g, ' ').slice(0, 400);
    if (mode === 'present') history.replaceState(null, '', `#${sc.def.id}/${state.beat + 1}`);
  }

  // ---------- frame state passed to scenes ----------
  function sceneState(f, sc, t, dt, enter, exit) {
    const at = (i) => (i < f.beat ? BIG : i > f.beat ? 0 : f.beatTime);
    return {
      t, dt, beat: f.beat, enter, exit, dir: state.dir, calm, headless, playing: state.playing,
      mouse: { x: pointer.x, y: pointer.y }, at,
      // eased progress from a to b seconds into beat i
      k: (i, a, b, fn = ease.out3) => fn(range(at(i), a, b)),
      // run once when a beat passes a moment, only while playing forward (sound, haptics)
      once: (key, cond, fn) => { if (cond && !sc.fired.has(key)) { sc.fired.add(key); if (state.playing && state.dir > 0) fn(); } else if (!cond) sc.fired.delete(key); },
    };
  }

  // ---------- rendering ----------
  let mixT = null, finishPass = null, getTrans = null;
  if (glOk) {
    mixT = gfx.target({ samples: 0, depth: false });
    finishPass = gfx.pass(finish + `uniform sampler2D tA; uniform float uTime,uGrain,uVig; void main(){ vec3 c=texture(tA,vUv).rgb; c=grade(c,vUv,uTime,uGrain,uVig); o=vec4(c,1.); }`,
      { tA: null, uTime: 0, uGrain: theme.finish.grain, uVig: theme.finish.vignette });
    getTrans = makeTransitionPasses(gfx);
  }
  function transDefs(name) { return getTrans ? getTrans(name).def : { dur: 1 }; }

  let visible = new Set();
  function show(set) { scenes.forEach((sc, i) => { const on = set.has(i); if (on !== visible.has(i)) sc.layer.style.display = on ? '' : 'none'; if (!on) resetDom(sc.layer); }); visible = set; }

  function drawScene(f, t, dt, enter, exit) {
    const sc = scenes[f.i]; const s = sceneState(f, sc, t, dt, enter, exit);
    try {
      sc.inst.update && sc.inst.update(s);
      if (glOk && sc.inst.render) sc.inst.render(sc.target, s);
      else if (glOk) { gfx.r.setRenderTarget(sc.target); gfx.r.setClearColor(new THREE.Color(sc.def.bg || theme.night), 1); gfx.r.clear(); }
    } catch (e) { if (!sc.err) { sc.err = 1; console.error(`scene "${sc.def.id}" failed: ${e.message}`, e); } }
    return sc;
  }

  function frame(F, t, dt) {
    const { a, b, p } = F;
    show(new Set(b ? [a.i, b.i] : [a.i]));
    const A = drawScene(a, t, dt, 1, b ? p : 0);
    let out = A.target;
    if (b) {
      const B = drawScene(b, t, dt, p, 0);
      const name = B.transition || 'fade';
      const pp = clamp(p);
      if (glOk) {
        const { def, pass } = getTrans(calm ? 'fade' : name);
        pass.u.tA.value = A.target.texture; pass.u.tB.value = B.target.texture; pass.u.p.value = pp; pass.u.uTime.value = t;
        pass.u.uAsp.value = W / H; const tint = B.def.transitionTint || theme.accent; pass.u.uTint.value.set(...hex(tint));
        const org = B.def.transitionOrigin || [0.5, 0.5]; pass.u.uOrigin.value.set(org[0], org[1]);
        pass.render(mixT); out = mixT;
        def.dom(pp, A.layer, B.layer);
      }
    } else resetDom(A.layer);
    if (glOk) {
      finishPass.u.tA.value = out.texture; finishPass.u.uTime.value = t; finishPass.render(null);
    }
    // HUD
    const cur = b || a, sc = scenes[cur.i];
    const page = String(cur.i + 1).padStart(2, '0') + ' / ' + String(scenes.length).padStart(2, '0');
    const hc = sc.def.hud?.color || theme.hud.color;
    if (hud.dataset.k !== page + hc) { hud.dataset.k = page + hc; hud.innerHTML = `<span>${deck.title || ''}</span><span>${page}</span>`; hud.style.color = hc; }
    hud.style.opacity = sc.def.hud === false ? 0 : 1;
    bar.style.transform = `scaleX(${total ? clamp(((schedule[cur.i]?.starts[cur.beat] ?? 0) + Math.min(cur.beatTime, sc.beats[cur.beat].dur + sc.beats[cur.beat].hold)) / total) : 0})`;
  }

  function presentFrame(t) {
    const tr = state.trans;
    const cur = { i: state.i, beat: state.beat, beatTime: Math.max(0, t - state.beatStart) };
    if (tr) {
      const p = (t - tr.start) / tr.dur;
      if (p >= 1) { state.trans = null; return { a: cur }; }
      const from = scenes[tr.from];
      return { a: { i: tr.from, beat: from.beats.length - 1, beatTime: BIG }, b: cur, p };
    }
    // auto-advance in auto mode is handled by the linear driver; present mode waits for the speaker
    return { a: cur };
  }

  // ---------- layout ----------
  let scale = 1;
  function fit() {
    const vw = innerWidth, vh = innerHeight;
    scale = Math.min(vw / W, vh / H);
    const w = Math.round(W * scale), h = Math.round(H * scale), x = Math.round((vw - w) / 2), y = Math.round((vh - h) / 2);
    Object.assign(stage.style, { width: W + 'px', height: H + 'px', transform: `translate(${x}px,${y}px) scale(${scale})` });
    canvas.style.transform = `translate(${x}px,${y}px)`;
    hud.style.cssText += `;left:${x + 28 * scale}px;right:${vw - x - w + 28 * scale}px;bottom:${vh - y - h + 18 * scale}px;font-size:${Math.max(10, 15 * scale)}px`;
    bar.style.left = x + 'px'; bar.style.width = w + 'px'; bar.style.top = y + h - 3 + 'px';
    if (glOk) gfx.resize(w, h, headless ? 1 : Math.min(devicePixelRatio || 1, w * h > 2.4e6 ? 1.25 : 2));
    scenes.forEach((sc) => sc.inst.resize && sc.inst.resize());
  }

  // ---------- input ----------
  function toDesign(e) { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) / scale, (e.clientY - r.top) / scale]; }
  function activeInst() { return scenes[(state.trans ? state.i : state.i)].inst; }
  function unlockAudio() { if (!headless && deck.sound !== false) audio.unlock(); }
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (mode === 'present' && ['ArrowRight', ' ', 'PageDown', 'Enter'].includes(k)) { e.preventDefault(); next(); }
    else if (mode === 'present' && ['ArrowLeft', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); prev(); }
    else if (k === 'Home') goto(0);
    else if (k === 'n' || k === 'N') { notes.hidden = !notes.hidden; }
    else if (k === 'f' || k === 'F') { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); }
    else if (k === 'm' || k === 'M') { audio.unlock(); audio.mute(!audio.muted); }
  });
  stage.addEventListener('pointerdown', (e) => {
    const [x, y] = toDesign(e); pointer.down = true;
    const inst = activeInst(); if (inst.pointer && inst.pointer('down', x, y)) { stage.setPointerCapture(e.pointerId); return; }
    pointer.tap = [e.clientX, e.clientY];
  });
  stage.addEventListener('pointermove', (e) => {
    const [x, y] = toDesign(e); pointer.px = x; pointer.py = y; pointer.x = (x / W) * 2 - 1; pointer.y = -((y / H) * 2 - 1);
    const inst = activeInst(); if (inst.pointer) inst.pointer('move', x, y);
  });
  stage.addEventListener('pointerup', (e) => {
    const [x, y] = toDesign(e); pointer.down = false; const inst = activeInst();
    if (inst.pointer && inst.pointer('up', x, y)) return;
    if (mode === 'present' && pointer.tap) { const dx = e.clientX - pointer.tap[0]; if (Math.abs(dx) > 50) (dx < 0 ? next : prev)(); else next(); }
    pointer.tap = null; unlockAudio();
  });

  // ---------- loop ----------
  buildSchedule(); fit(); addEventListener('resize', () => { fit(); buildSchedule(); });
  const hash = location.hash.slice(1).split('/');
  if (hash[0]) { const i = scenes.findIndex((s) => s.def.id === hash[0]); if (i >= 0) goto(i, (parseInt(hash[1]) || 1) - 1); } else onBeat();

  // a quiet sound toggle: browsers only allow sound after a click, and some viewers want silence
  if (!headless && scoreOpts) {
    const sb = document.createElement('button'); sb.className = 'sc-sound'; sb.type = 'button';
    const paint = () => { const on = audio.ready && !audio.muted; sb.dataset.on = on ? '1' : ''; sb.setAttribute('aria-label', on ? 'Mute sound' : 'Turn sound on'); sb.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>${on ? '<path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/>' : '<path d="M16.5 9.5l5 5M21.5 9.5l-5 5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>'}</svg><span>${on ? 'Sound on' : 'Sound off'}</span>`; };
    sb.addEventListener('pointerdown', (e) => e.stopPropagation());
    sb.addEventListener('click', (e) => { e.stopPropagation(); if (!audio.ready) { audio.unlock(); audio.mute(false); } else audio.mute(!audio.muted); setTimeout(paint, 60); });
    app.appendChild(sb); paint(); setInterval(paint, 1000);
  }
  let audioEl = null;
  if (mode === 'audio' && deck.audio) {
    audioEl = new Audio(deck.audio.src); audioEl.preload = 'auto';
    const btn = document.createElement('button'); btn.className = 'sc-play'; btn.textContent = 'Play'; app.appendChild(btn);
    btn.onclick = () => { if (audioEl.paused) { audioEl.play(); btn.textContent = 'Pause'; } else { audioEl.pause(); btn.textContent = 'Play'; } };
  }
  let last = now(), autoStart = now();
  function linearTime(t) {
    if (mode === 'auto') { const T = (t - autoStart) % (total + 2); return T; }
    if (mode === 'scroll') return (scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)) * total;
    if (mode === 'audio') return audioEl ? audioEl.currentTime : 0;
    return 0;
  }
  // linear modes: turn movement along the timeline into score events
  let lin = null;
  function scoreFollow(F) {
    if (!score) return; const cur = F.b || F.a;
    if (!lin) { lin = { i: cur.i, beat: cur.beat, T: cur.T }; scoreJump(cur.i, cur.beat); return; }
    const fwd = cur.T >= lin.T;
    if (cur.i !== lin.i) {
      const s = schedule[cur.i];
      if (fwd && cur.i === lin.i + 1 && F.b) scoreScene(cur.i, Math.max(0.3, s.start + s.td - cur.T)); else scoreJump(cur.i, cur.beat);
    } else if (cur.beat !== lin.beat) { if (fwd && cur.beat === lin.beat + 1) scoreBeat(cur.i, cur.beat); else scoreJump(cur.i, cur.beat); }
    lin = { i: cur.i, beat: cur.beat, T: cur.T };
  }
  if (!headless) setInterval(() => { if (score && audio.ctx) score.fill(audio.ctx.currentTime + 0.6); }, 150);
  function loop() {
    const t = now(), dt = Math.min(0.1, t - last); last = t;
    if (mode === 'present') frame(presentFrame(t), t, dt);
    else { const F = locate(linearTime(t)); frame(F, t, dt); scoreFollow(F); }
    requestAnimationFrame(loop);
  }

  // ---------- headless API (eval loop and video export) ----------
  const api = {
    ready: false, mode,
    info: () => ({ title: deck.title, total, glOk, score: !!scoreOpts, scenes: scenes.map((sc, i) => ({ id: sc.def.id, title: sc.def.title, transition: sc.transition, transitionDur: i ? tDur(sc) : 0, beats: sc.beats.map((b) => ({ dur: b.dur, hold: b.hold, notes: b.notes })) })) }),
    // Draw one exact frame: scene i, beat b, t seconds into that beat. With p (0..1), draw the transition into scene i.
    go(i, b = 0, bt = 0, p = null) {
      const sch = schedule[i]; const tGlobal = (sch?.starts[b] ?? 0) + bt;
      state.playing = false; state.dir = 1;
      const F = p == null ? { a: { i, beat: b, beatTime: bt } } : { a: { i: i - 1, beat: scenes[i - 1].beats.length - 1, beatTime: BIG }, b: { i, beat: 0, beatTime: Math.max(0, (p - LEAD) * tDur(scenes[i])) }, p };
      frame(F, tGlobal, 1 / 60); gfx && gfx.r.getContext().finish(); return true;
    },
    // Draw the linear timeline at time T (video export).
    at(T) { state.playing = false; frame(locate(T), T, 1 / 30); gfx && gfx.r.getContext().finish(); return true; },
    // Render the score for [from, to] offline, exactly as the auto timeline would play it.
    async soundtrack(from = 0, to = total, sampleRate = 44100) {
      if (!scoreOpts) return null;
      const ev = [];
      schedule.forEach((s, i) => {
        if (s.end <= from || s.start >= to) return;
        const st = s.start - from;
        ev.push({ type: 'scene', t: Math.max(0, st), td: st >= 0 ? s.td : 0, cue: st >= 0 ? cues[i] : { ...cues[i], bloom: false } });
        s.starts.forEach((bt, b) => { if (b > 0 && bt >= from && bt < to) ev.push({ type: 'beat', t: bt - from, i: b, cue: cues[i] }); });
      });
      ev.sort((a, b) => a.t - b.t);
      const buf = await renderOffline(ev, { seconds: to - from, sampleRate, key: scoreOpts.key, seed: scoreOpts.seed, volume: scoreOpts.volume });
      const L = buf.getChannelData(0), R = buf.getChannelData(1), n = buf.length, pcm = new Int16Array(n * 2);
      let peak = 0, sum = 0; const perSec = []; let acc = 0, cnt = 0;
      for (let k = 0; k < n; k++) {
        const l = L[k], r = R[k]; pcm[2 * k] = Math.max(-1, Math.min(1, l)) * 32767; pcm[2 * k + 1] = Math.max(-1, Math.min(1, r)) * 32767;
        const a = Math.max(Math.abs(l), Math.abs(r)); if (a > peak) peak = a; const e = (l * l + r * r) / 2; sum += e; acc += e; cnt++;
        if (cnt === sampleRate) { perSec.push(acc / cnt); acc = 0; cnt = 0; }
      }
      api._pcm = pcm; const db = (x) => +(10 * Math.log10(x + 1e-12)).toFixed(1);
      let quiet = 0, run = 0; const music = perSec.slice(0, Math.floor(to - from));
      music.forEach((e) => { run = db(e) < -48 ? run + 1 : 0; quiet = Math.max(quiet, run); });
      return { sampleRate, frames: n, seconds: n / sampleRate, peakDb: +(20 * Math.log10(peak + 1e-12)).toFixed(2), rmsDb: db(sum / n), quietestSecDb: Math.min(...music.map(db)), longestSilence: quiet, chunks: Math.ceil(pcm.byteLength / 3e6) };
    },
    soundtrackChunk(k) {
      const bytes = new Uint8Array(api._pcm.buffer, k * 3e6, Math.min(3e6, api._pcm.byteLength - k * 3e6));
      let s = ''; for (let j = 0; j < bytes.length; j += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(j, j + 0x8000)); return btoa(s);
    },
    stats() { return glOk ? { calls: gfx.r.info.render.calls, triangles: gfx.r.info.render.triangles, textures: gfx.r.info.memory.textures, geometries: gfx.r.info.memory.geometries } : null; },
    inspect() { return inspect(); },
    resize(w, h) { fit(); },
  };
  window.__stagecraft = api;

  // Measure what is on screen: text size, position, contrast, word count. The eval loop reads this.
  function inspect() {
    const out = { texts: [], words: 0, scale };
    const sr = stage.getBoundingClientRect();
    let px = null, cw = 0, ch = 0;
    if (glOk) { const gl = gfx.r.getContext(); cw = gl.drawingBufferWidth; ch = gl.drawingBufferHeight; px = new Uint8Array(cw * ch * 4); gfx.r.setRenderTarget(null); gl.readPixels(0, 0, cw, ch, gl.RGBA, gl.UNSIGNED_BYTE, px); }
    if (px) { // how much is going on in the picture: a near-zero spread means a blank frame
      let n = 0, m = 0, m2 = 0;
      for (let y = 0; y < ch; y += 8) for (let x = 0; x < cw; x += 8) { const o = (y * cw + x) * 4; const l = (px[o] * 0.2126 + px[o + 1] * 0.7152 + px[o + 2] * 0.0722); n++; const d = l - m; m += d / n; m2 += d * (l - m); }
      out.lumaMean = +m.toFixed(1); out.lumaStd = +Math.sqrt(m2 / n).toFixed(2);
    }
    const lum = (r, g, b) => { const f = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const parse = (c) => (c.match(/[\d.]+/g) || [0, 0, 0, 1]).map(Number);
    stage.querySelectorAll('[data-sc-text]').forEach((el) => {
      const layer = el.closest('.sc-layer'); if (!layer || layer.style.display === 'none') return;
      if (el.dataset.vis !== '1' || +getComputedStyle(layer).opacity < 0.5 || +getComputedStyle(el).opacity < 0.5) return;
      const r = el.getBoundingClientRect(); const box = { x: (r.left - sr.left) / scale, y: (r.top - sr.top) / scale, w: r.width / scale, h: r.height / scale };
      const cs = getComputedStyle(el); const fg = parse(cs.color); const words = (el.innerText.match(/\S+/g) || []).length;
      // background: a DOM panel behind the text wins, otherwise sample the canvas under the box
      let bgL = null, panel = el.parentElement;
      while (panel && panel !== stage) { const bc = parse(getComputedStyle(panel).backgroundColor); if (bc[3] > 0.9 && getComputedStyle(panel).backgroundColor !== 'rgba(0, 0, 0, 0)') { bgL = [lum(bc[0], bc[1], bc[2])]; break; } panel = panel.parentElement; }
      if (!bgL && px) {
        bgL = []; const kx = cw / sr.width, ky = ch / sr.height;
        for (let iy = 0; iy < 8; iy++) for (let ix = 0; ix < 16; ix++) {
          const X = Math.floor(((r.left - sr.left) + ((ix + 0.5) / 16) * r.width) * kx), Y = Math.floor(ch - 1 - ((r.top - sr.top) + ((iy + 0.5) / 8) * r.height) * ky);
          if (X < 0 || Y < 0 || X >= cw || Y >= ch) continue; const o = (Y * cw + X) * 4; bgL.push(lum(px[o], px[o + 1], px[o + 2]));
        }
      }
      const fl = lum(fg[0], fg[1], fg[2]); let contrast = null;
      if (bgL && bgL.length) { const cr = bgL.map((b) => (Math.max(fl, b) + 0.05) / (Math.min(fl, b) + 0.05)).sort((a, b) => a - b); contrast = cr[Math.floor(cr.length * 0.1)]; }
      out.texts.push({ text: el.innerText.slice(0, 80), font: parseFloat(cs.fontSize), box, words, contrast: contrast && +contrast.toFixed(2) });
      out.words += words;
    });
    return out;
  }

  if (headless) { api.ready = true; }
  else { requestAnimationFrame(loop); api.ready = true; }
  return api;
}
