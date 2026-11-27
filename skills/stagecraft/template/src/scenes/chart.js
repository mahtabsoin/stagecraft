import { paper, night } from './_bg.js';

// Chart: bars that build in order, with the one that matters in the accent colour.
// Real data only. Label the axis in words, put the source on screen, round to what people can say out loud.
//   chartScene({ id: 'trend', title: 'What is measured, in words', data: [['A', 12], ['B', 18], ['C', 31]], highlight: 2, unit: '', source: 'Publisher, year' })

export function chartScene({ id, title, headline, data = [], highlight = -1, unit = '', decimals = 0, source, tone = 'paper', notes = [], beats, ...rest }) {
  return {
    id, title: title || headline, ...rest,
    scoreDefaults: { amb: { room: 0.35 }, pad: 0.45, bright: 0.42, pulse: 0.35, sparkle: 0.08 },
    beats: beats || [{ dur: 2.6, hold: 5, notes: notes[0] || '' }, ...(highlight >= 0 ? [{ dur: 1.4, hold: 4, notes: notes[1] || '' }] : [])],
    hud: { color: tone === 'paper' ? 'rgba(18,19,21,.5)' : 'rgba(255,255,255,.5)' },
    create(ctx) {
      const { theme } = ctx; const dark = tone !== 'paper';
      const bg = dark ? night(ctx, { amount: 0.5 }) : paper(ctx, { grid: 0.5 });
      const ink = dark ? theme.paper : theme.ink, sub = dark ? theme.mist : theme.stone;
      const head = ctx.text(headline || title, { x: 120, y: 120, size: 76, color: ink, width: 1500 });
      const max = Math.max(...data.map((d) => d[1])) || 1;
      const x0 = 160, x1 = 1760, base = 900, top = 360, gap = 28;
      const bw = (x1 - x0 - gap * (data.length - 1)) / data.length;
      const axis = ctx.html('', { left: x0 - 20 + 'px', top: base + 'px', width: x1 - x0 + 40 + 'px', height: '2px', background: ink, opacity: 0.8, transformOrigin: '0 50%' });
      const bars = data.map((d, i) => {
        const h = ((d[1] / max) * (base - top)) | 0; const x = x0 + i * (bw + gap);
        const el = ctx.html('', { left: x + 'px', top: base - h + 'px', width: bw + 'px', height: h + 'px', background: dark ? '#3b4250' : '#c9c2b5', transformOrigin: '50% 100%' });
        const val = ctx.text('', { x: x + bw / 2, y: base - h - 64, size: 40, font: 'mono', align: 'center', color: ink, tabular: true, by: 'char' });
        const lab = ctx.text(d[0], { x: x + bw / 2, y: base + 22, size: 26, font: 'text', weight: 500, align: 'center', color: sub });
        return { el, val, lab, h, v: d[1], x };
      });
      const src = source && ctx.text(source, { x: 122, y: 990, size: 18, font: 'mono', upper: true, tracking: '0.12em', color: sub });
      return {
        update(s) {
          bg.u.uT.value = s.t;
          head.show(s.k(0, 0, 1.0), { style: 'mask' });
          axis.style.transform = `scaleX(${s.k(0, 0.3, 1.2, ctx.ease.io4)})`;
          const hk = highlight >= 0 ? s.k(1, 0, 0.8, ctx.ease.io3) : 0;
          bars.forEach((b, i) => {
            const k = s.k(0, 0.6 + i * 0.12, 1.8 + i * 0.12, ctx.ease.out4);
            b.el.style.transform = `scaleY(${k})`;
            const hot = i === highlight;
            b.el.style.background = hot && hk > 0 ? ctx.theme.accent : (dark ? '#3b4250' : '#c9c2b5');
            b.el.style.opacity = highlight >= 0 && !hot ? String(1 - 0.45 * hk) : '1';
            b.val.set((b.v * k).toFixed(decimals) + unit).at(b.x + bw / 2, base - b.h * k - 64); b.val.show(s.k(0, 0.8 + i * 0.12, 1.4 + i * 0.12), { style: 'fade' });
            b.lab.show(s.k(0, 0.5 + i * 0.1, 1.2 + i * 0.1), { style: 'fade' });
          });
          src && src.show(s.k(0, 1.6, 2.4), { style: 'fade' });
        },
        render(target) { bg.render(target); },
      };
    },
  };
}
