// Sound, synthesised with the browser's built-in Web Audio API. No files, no licences, no subscriptions.
// Sound is a garnish: quiet, short, and tied to a moment the audience already sees.

export function createAudio({ muted = false } = {}) {
  let ctx = null, master = null, bed = null, enabled = !muted;
  const ensure = () => {
    if (!enabled) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.5;
      const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  };
  const noiseBuf = () => {
    const b = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b;
  };
  const env = (g, t, a, peak, rel) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + rel); };

  const sfx = {
    // air moving past: for transitions
    whoosh({ gain = 0.35, dur = 1.1 } = {}) {
      const n = ctx.createBufferSource(); n.buffer = noiseBuf();
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.8;
      const g = ctx.createGain(), t = ctx.currentTime;
      f.frequency.setValueAtTime(280, t); f.frequency.exponentialRampToValueAtTime(2400, t + dur * 0.55); f.frequency.exponentialRampToValueAtTime(500, t + dur);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + dur * 0.45); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      n.connect(f); f.connect(g); g.connect(master); n.start(t); n.stop(t + dur + 0.05);
    },
    // a small mechanical click: counters, selections
    tick({ gain = 0.18, pitch = 1 } = {}) {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
      o.type = 'square'; o.frequency.setValueAtTime(1800 * pitch, t); o.frequency.exponentialRampToValueAtTime(600 * pitch, t + 0.03);
      env(g, t, 0.001, gain, 0.04); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.08);
    },
    // glassy partials: a reveal, a moment of clarity
    shimmer({ gain = 0.22, pitch = 1 } = {}) {
      const t = ctx.currentTime;
      [1, 2.01, 3.02, 4.2].forEach((m, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = 660 * pitch * m;
        env(g, t + i * 0.03, 0.01, gain / (i + 1.5), 1.6 - i * 0.2); o.connect(g); g.connect(master); o.start(t); o.stop(t + 2);
      });
    },
    // weight landing: a big number, a hard stop
    thud({ gain = 0.5 } = {}) {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
      o.type = 'sine'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.35);
      env(g, t, 0.004, gain, 0.5); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.6);
    },
    type({ gain = 0.08 } = {}) { sfx.tick({ gain, pitch: 1.6 + Math.random() * 0.3 }); },
  };

  return {
    get ready() { return !!ctx; },
    unlock() { ensure(); },
    play(name, opts) { if (!ensure() || !sfx[name]) return; try { sfx[name](opts); } catch (e) { /* audio never breaks a show */ } },
    // A low, slowly breathing pad under the whole deck. level 0..1.
    bed(level) {
      if (!ensure()) return;
      if (!bed) {
        const g = ctx.createGain(); g.gain.value = 0; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700;
        [55, 82.4, 110.2, 164.9].forEach((fr, i) => { const o = ctx.createOscillator(); o.type = i % 2 ? 'triangle' : 'sine'; o.frequency.value = fr; o.detune.value = (i - 1.5) * 6; o.connect(f); o.start(); });
        f.connect(g); g.connect(master); bed = g;
      }
      bed.gain.setTargetAtTime(level * 0.08, ctx.currentTime, 0.6);
    },
    mute(m) { enabled = !m; if (master) master.gain.value = m ? 0 : 0.5; },
  };
}
