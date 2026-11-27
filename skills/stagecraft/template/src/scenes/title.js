import { night, paper } from './_bg.js';

// Title: one big line of type over a slow living field. Openers, chapter cards, the last word.
//
// beats: each beat can swap the headline. Give `lines` as an array, one entry per beat.
//   titleScene({ id: 'open', kicker: 'Master Ed', lines: ['First line\nof the claim.', 'The turn\nthat answers it.'] })

export function titleScene({ id, title, kicker, lines = [], sub, notes = [], tone = 'night', glow, align = 'left', size = 140, beats, ...rest }) {
  return {
    id, title: title || lines[0]?.split('\n')[0], ...rest,
    scoreDefaults: tone === 'paper' ? { amb: { room: 0.45, air: 0.3 }, pad: 0.55, bright: 0.5, sparkle: 0.2 } : { amb: { night: 0.5, air: 0.35 }, pad: 0.6, bright: 0.38, sparkle: 0.22 },
    beats: beats || lines.map((_, i) => ({ dur: 1.6, hold: 4, notes: notes[i] || '' })),
    hud: { color: tone === 'night' ? 'rgba(255,255,255,.5)' : 'rgba(18,19,21,.5)' },
    create(ctx) {
      const { theme } = ctx;
      const dark = tone === 'night';
      const bg = dark ? night(ctx, { glow: glow || '#30436b', amount: 1.0 }) : paper(ctx, { grid: 0.6 });
      const ink = dark ? theme.paper : theme.ink;
      const x = align === 'center' ? 960 : 132;
      const k = kicker && ctx.text(kicker, { x, y: 300, size: 22, font: 'mono', upper: true, tracking: '0.18em', color: dark ? theme.accent : theme.accentInk, align });
      const heads = lines.map((l) => ctx.text(l, { x, y: 540, size, valign: 'middle', color: ink, align }));
      const s2 = sub && ctx.text(sub, { x, y: 790, size: 34, font: 'text', weight: 400, color: dark ? theme.mist : theme.stone, align, width: 1100 });
      return {
        update(s) {
          bg.u.uT.value = s.t * (s.calm ? 0.2 : 1);
          if (bg.u.uM.value) bg.u.uM.value.set(s.mouse.x, s.mouse.y);
          k && k.show(s.k(0, 0, 0.9), { style: 'blur' });
          heads.forEach((h, i) => {
            const inP = s.k(i, 0.15, 1.35, ctx.ease.out4);
            const outP = i < heads.length - 1 ? s.k(i + 1, 0, 0.5, ctx.ease.in2) : 0;
            h.show(inP, { style: 'mask', stagger: 0.12, out: outP });
          });
          s2 && s2.show(s.k(0, 0.9, 1.9), { style: 'rise', stagger: 0.03 });
        },
        render(target) { bg.render(target); },
      };
    },
  };
}
