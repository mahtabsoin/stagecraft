import { paper, night } from './_bg.js';

// Stat: one number, very large, counting up as you say it. Then the line that makes it mean something.
//   statScene({ id: 'ramp', value: 42, suffix: '%', label: 'What the number means, in words', source: 'Publisher, year (real source only)' })
// Never invent a number. If there is no source, there is no stat beat.

export function statScene({ id, title, value, from = 0, decimals = 0, prefix = '', suffix = '', label = '', after, source, tone = 'paper', notes = [], beats, ...rest }) {
  const n = after ? 2 : 1;
  return {
    id, title: title || label, ...rest,
    scoreDefaults: { amb: tone === 'paper' ? { room: 0.35 } : { night: 0.35 }, pad: 0.45, bright: 0.4, pulse: 0.3, sparkle: 0.08 },
    beats: beats || Array.from({ length: n }, (_, i) => ({ dur: i ? 1.2 : 2.2, hold: 4, notes: notes[i] || '' })),
    hud: { color: tone === 'paper' ? 'rgba(18,19,21,.5)' : 'rgba(255,255,255,.5)' },
    create(ctx) {
      const { theme } = ctx; const dark = tone !== 'paper';
      const bg = dark ? night(ctx, { glow: '#2a3550', amount: 0.6 }) : paper(ctx, { grid: 1 });
      const ink = dark ? theme.paper : theme.ink, sub = dark ? theme.mist : theme.stone;
      const fmt = (v) => prefix + v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;
      const big = ctx.text(fmt(value), { x: 120, y: 520, size: 300, valign: 'middle', color: ink, tabular: true, by: 'char' });
      const lab = ctx.text(label, { x: 128, y: 720, size: 40, font: 'text', weight: 500, color: ink, width: 1300 });
      const aft = after && ctx.text(after, { x: 128, y: 820, size: 40, font: 'text', weight: 400, color: dark ? theme.accent : theme.accentInk, width: 1300 });
      const src = source && ctx.text(source, { x: 130, y: 990, size: 18, font: 'mono', upper: true, tracking: '0.12em', color: sub });
      const rule = ctx.html('', { left: '128px', top: '682px', height: '3px', width: '1300px', background: theme.accent, transformOrigin: '0 50%' });
      let lastShown = '';
      return {
        update(s) {
          bg.u.uT.value = s.t;
          const k = s.k(0, 0.2, 2.0, ctx.ease.outExpo);
          const v = from + (value - from) * k; const str = fmt(decimals ? v : Math.round(v));
          if (str !== lastShown) { big.set(str); lastShown = str; if (k < 0.98 && k > 0.02) ctx.sfx('tick', { gain: 0.05, pitch: 0.8 + k }); }
          big.show(s.k(0, 0, 0.5), { style: 'fade' });
          s.once('land', k > 0.99, () => ctx.sfx('thud', { gain: 0.35 }));
          rule.style.transform = `scaleX(${s.k(0, 0.6, 2.0, ctx.ease.io4)})`;
          lab.show(s.k(0, 1.2, 2.2), { style: 'rise', stagger: 0.03 });
          aft && aft.show(s.k(1, 0, 1.2), { style: 'rise', stagger: 0.04 });
          src && src.show(s.k(0, 1.8, 2.4), { style: 'fade' });
        },
        render(target) { bg.render(target); },
      };
    },
  };
}
