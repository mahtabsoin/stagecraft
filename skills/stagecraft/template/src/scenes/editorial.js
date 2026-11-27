import { paper } from './_bg.js';

// Editorial: a magazine spread. Kicker, headline, standfirst, body with a drop cap, and a pull quote.
// For Pagecast chapters and for any beat the audience should read rather than watch. Hold it longer.
//   editorialScene({ id: 'ch1', kicker: 'Chapter one', headline: 'The nine-month problem', dek: '...', body: ['para', 'para'], pull: '...', pullWho: '...' })

export function editorialScene({ id, title, kicker, headline, dek, body = [], pull, pullWho, folio, notes = [], beats, ...rest }) {
  return {
    id, title: title || headline, ...rest,
    scoreDefaults: { amb: { room: 0.5 }, pad: 0.38, bright: 0.32, sparkle: 0.06, accent: false },
    beats: beats || [{ dur: 1.6, hold: 4, notes: notes[0] || '' }, { dur: 1.6, hold: 8, notes: notes[1] || '' }, ...(pull ? [{ dur: 1.4, hold: 8, notes: notes[2] || '' }] : [])],
    hud: { color: 'rgba(18,19,21,.45)' },
    create(ctx) {
      const { theme } = ctx;
      const bg = paper(ctx, { tone: 0.08 });
      const k = kicker && ctx.text(kicker, { x: 120, y: 120, size: 20, font: 'mono', upper: true, tracking: '0.2em', color: theme.accentInk });
      const h = ctx.text(headline, { x: 116, y: 170, size: 96, font: 'serif', weight: 500, leading: 1.0, tracking: '-0.02em', color: theme.ink, width: 760 });
      const d = dek && ctx.text(dek, { x: 120, y: 560, size: 32, font: 'serif', italic: true, weight: 400, leading: 1.3, color: theme.stone, width: 720 });
      const rule = ctx.html('', { left: '960px', top: '130px', width: '1px', height: '820px', background: theme.ink, opacity: 0.25, transformOrigin: '50% 0' });
      const col = ctx.html(body.map((p, i) => `<p data-sc-text="1" class="${i === 0 ? 'sc-dropcap' : ''}">${p}</p>`).join(''), {
        left: '1020px', top: '126px', width: '780px', columnCount: body.join(' ').length > 900 ? 2 : 1, columnGap: '44px',
        font: `400 32px/1.45 ${theme.fonts.serif}`, color: theme.ink, hyphens: 'auto', textAlign: 'left',
      });
      const paras = [...col.querySelectorAll('p')]; paras.forEach((p) => { p.style.margin = '0 0 0.8em'; });
      const pq = pull && ctx.html(`<div data-sc-text="1" style="font:500 italic 44px/1.18 ${theme.fonts.serif};color:${theme.ink}">“${pull}”</div>${pullWho ? `<div data-sc-text="1" style="margin-top:18px;font:500 18px ${theme.fonts.mono};letter-spacing:.14em;text-transform:uppercase;color:${theme.ink}">${pullWho}</div>` : ''}`,
        { left: '120px', top: '690px', width: '760px', borderTop: `3px solid ${theme.accent}`, paddingTop: '24px' });
      const fol = folio && ctx.text(folio, { x: 1800, y: 990, size: 18, font: 'mono', upper: true, tracking: '0.14em', color: theme.ink, align: 'right' });
      return {
        update(s) {
          bg.u.uT.value = s.t;
          k && k.show(s.k(0, 0, 0.6), { style: 'fade' });
          h.show(s.k(0, 0.1, 1.3, ctx.ease.out4), { style: 'rise', stagger: 0.06 });
          d && d.show(s.k(0, 0.8, 1.6), { style: 'fade', out: pull ? s.k(2, 0, 0.5) : 0 });
          rule.style.transform = `scaleY(${s.k(0, 0.3, 1.5, ctx.ease.io4)})`;
          paras.forEach((p, i) => { const e = s.k(1, i * 0.18, 0.9 + i * 0.18); p.style.opacity = String(e); p.style.transform = `translateY(${(1 - e) * 14}px)`; p.dataset.vis = e > 0.5 ? '1' : '0'; });
          if (pq) { const e = s.k(2, 0.2, 1.3, ctx.ease.out4); pq.style.opacity = String(e); pq.style.transform = `translateY(${(1 - e) * 20}px)`; pq.querySelectorAll('[data-sc-text]').forEach((x) => (x.dataset.vis = e > 0.5 ? '1' : '0')); }
          fol && fol.show(s.k(0, 1, 1.6), { style: 'fade' });
        },
        render(target) { bg.render(target); },
      };
    },
  };
}
