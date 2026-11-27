import { night, paper } from './_bg.js';

// Product: a real screen (an image, or HTML you write) inside a quiet window, with a cursor that
// does the thing you are describing. The demo moment of a pitch. Show the real product, not a mock-up.
//   productScene({ id: 'demo', screen: 'img/app.png', lines: ['Reps rehearse the call.', 'It scores every answer.'],
//                  cursor: [{ x: 640, y: 420 }, { x: 1120, y: 560, click: true, box: [980, 500, 360, 120] }] })
// Cursor and box coordinates are in screen pixels of a 1440 x 900 window.

export function productScene({ id, title, screen, html, lines = [], cursor = [], tone = 'night', notes = [], beats, ...rest }) {
  const n = Math.max(lines.length, cursor.length, 1);
  return {
    id, title: title || lines[0], ...rest,
    scoreDefaults: { amb: { room: 0.3 }, pad: 0.45, bright: 0.45, pulse: 0.22, sparkle: 0.15 },
    beats: beats || Array.from({ length: n }, (_, i) => ({ dur: 1.8, hold: 4.5, notes: notes[i] || '' })),
    hud: { color: tone === 'night' ? 'rgba(255,255,255,.5)' : 'rgba(18,19,21,.5)' },
    create(ctx) {
      const { theme } = ctx; const dark = tone === 'night';
      const bg = dark ? night(ctx, { glow: '#28324a', amount: 0.7 }) : paper(ctx, { grid: 0.4 });
      const SW = 1440, SH = 900, sc = 0.78; // window size and its scale on stage
      const wx = 1880 - SW * sc, wy = (1080 - SH * sc) / 2 + 10;
      const win = ctx.html(`<div style="height:34px;display:flex;align-items:center;gap:8px;padding:0 14px;background:${dark ? '#1b1e24' : '#e3ddd2'}">
          <i style="width:11px;height:11px;border-radius:50%;background:#ff5f57"></i><i style="width:11px;height:11px;border-radius:50%;background:#febc2e"></i><i style="width:11px;height:11px;border-radius:50%;background:#28c840"></i></div>
        <div class="sc-screen" style="position:relative;width:${SW}px;height:${SH}px;overflow:hidden;background:#fff">${screen ? `<img src="${screen}" style="width:100%;height:100%;object-fit:cover;display:block">` : html || ''}</div>`,
        { left: wx + 'px', top: wy + 'px', width: SW + 'px', transform: `scale(${sc})`, transformOrigin: '0 0', borderRadius: '12px', overflow: 'hidden',
          boxShadow: dark ? '0 40px 120px rgba(0,0,0,.55), 0 0 0 1px rgba(255,255,255,.08)' : '0 30px 90px rgba(40,30,20,.25), 0 0 0 1px rgba(0,0,0,.08)' });
      const scr = win.querySelector('.sc-screen');
      const box = document.createElement('div'); Object.assign(box.style, { position: 'absolute', border: `3px solid ${theme.accent2}`, borderRadius: '6px', boxShadow: `0 0 0 9999px rgba(10,12,16,.0)`, opacity: 0 }); scr.appendChild(box);
      const cur = document.createElement('div'); cur.innerHTML = '<svg width="34" height="34" viewBox="0 0 24 24"><path d="M4 2l15 9-6.5 1.6L9 19z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
      Object.assign(cur.style, { position: 'absolute', left: 0, top: 0, width: '34px', height: '34px', pointerEvents: 'none' }); scr.appendChild(cur);
      const ring = document.createElement('div'); Object.assign(ring.style, { position: 'absolute', width: '60px', height: '60px', marginLeft: '-30px', marginTop: '-30px', borderRadius: '50%', border: `3px solid ${theme.accent2}`, opacity: 0 }); scr.appendChild(ring);
      const heads = lines.map((l) => ctx.text(l, { x: 100, y: 540, size: 72, valign: 'middle', color: dark ? theme.paper : theme.ink, width: wx - 160 }));
      return {
        update(s) {
          bg.u.uT.value = s.t;
          const e = s.k(0, 0, 1.4, ctx.ease.out4);
          win.style.opacity = String(e); win.style.translate = `0 ${(1 - e) * 60}px`;
          // walk the cursor through its stops, one per beat
          let x = SW * 0.5, y = SH * 0.62, clickK = 0, bx = null, bk = 0;
          cursor.forEach((c, i) => {
            const k = s.k(i, 0.3, 1.3, ctx.ease.io3); x = ctx.lerp(x, c.x, k); y = ctx.lerp(y, c.y, k);
            if (s.beat === i) { if (c.click) clickK = s.k(i, 1.3, 1.9, ctx.ease.lin); if (c.box) { bx = c.box; bk = s.k(i, 1.4, 1.9, ctx.ease.outBack); } }
          });
          cur.style.transform = `translate(${x}px,${y}px) scale(${1 - 0.15 * Math.sin(Math.PI * clickK)})`;
          ring.style.left = x + 'px'; ring.style.top = y + 'px'; ring.style.opacity = String(clickK > 0 && clickK < 1 ? 1 - clickK : 0); ring.style.transform = `scale(${0.4 + clickK * 1.4})`;
          s.once('click' + s.beat, clickK > 0.01, () => ctx.sfx('tick', { gain: 0.15 }));
          if (bx) Object.assign(box.style, { left: bx[0] + 'px', top: bx[1] + 'px', width: bx[2] + 'px', height: bx[3] + 'px', opacity: String(Math.min(1, bk)), transform: `scale(${0.9 + 0.1 * bk})` });
          else box.style.opacity = 0;
          heads.forEach((h, i) => h.show(s.k(i, 0.4, 1.5, ctx.ease.out4), { style: 'mask', out: i < heads.length - 1 ? s.k(i + 1, 0, 0.5) : 0 }));
        },
        render(target) { bg.render(target); },
      };
    },
  };
}
