import { paper, night } from './_bg.js';

// Quote: a pull quote set large in the serif, lit word by word as it is said. The heart of a podcast piece.
// Quotes are verbatim and attributed. Cut with an ellipsis, never reword.
//   quoteScene({ id: 'q1', quote: 'We stopped training people and started rehearsing them.', who: 'Guest Name', role: 'VP Sales, Company', at: 754.2, said: 4.1 })
// at: seconds into the episode where the quote starts (audio mode). said: how long it takes to say.

export function quoteScene({ id, title, quote, who, role, tone = 'paper', said, at, chapter, notes, beats, ...rest }) {
  const words = quote.split(/\s+/);
  const speak = said || Math.max(2.2, words.length * 0.28);
  return {
    id, title: title || who, ...rest,
    scoreDefaults: { chord: 'sus', amb: tone === 'paper' ? { room: 0.4 } : { night: 0.4, air: 0.2 }, pad: 0.5, bright: 0.34, sparkle: 0.12, accent: false },
    beats: beats || [{ dur: speak + 0.8, hold: 3, notes: notes || '', at }],
    hud: { color: tone === 'paper' ? 'rgba(18,19,21,.5)' : 'rgba(255,255,255,.5)' },
    create(ctx) {
      const { theme, THREE, hex, glsl } = ctx; const dark = tone !== 'paper';
      const bg = dark ? night(ctx, { amount: 0.45 }) : paper(ctx, {});
      const ink = dark ? theme.paper : theme.ink, sub = dark ? theme.mist : theme.stone;
      const size = words.length > 26 ? 56 : words.length > 16 ? 68 : 84;
      const chap = chapter && ctx.text(chapter, { x: 160, y: 150, size: 20, font: 'mono', upper: true, tracking: '0.18em', color: dark ? theme.accent : theme.accentInk });
      const mark = ctx.text('“', { x: 62, y: 262, size: 170, font: 'serif', color: dark ? theme.accent : theme.accentInk, leading: 1 });
      const q = ctx.text(quote, { x: 160, y: 300, size, font: 'serif', italic: false, weight: 400, leading: 1.16, color: ink, width: 1500, by: 'word' });
      const name = ctx.text(who, { x: 162, y: 860, size: 30, font: 'text', weight: 700, color: ink });
      const r2 = role && ctx.text(role, { x: 162, y: 902, size: 24, font: 'text', weight: 400, color: sub });
      // the voice line: a waveform that is alive while the words are being said
      const wave = ctx.background(glsl.noise + /* glsl */ `uniform float uT,uLive; uniform vec3 uC,uBg; uniform sampler2D tBg;
        void main(){ vec3 c=texture(tBg,vUv).rgb; float x=vUv.x; if(vUv.y<.12&&x>.083&&x<.92){ float ph=x*80.-uT*6.; float a=uLive*(.35+.65*abs(snoise(vec2(x*9.,uT*1.7))))*sin(ph)*.5*sin(3.14159*(x-.083)/.837);
          float y=(vUv.y-.07)/.035; float l=1.-smoothstep(0.,fwidth(y)*1.4,abs(y-a)); c=mix(c,uC,l*.9); } o=vec4(c,1.); }`,
        { uT: 0, uLive: 0, uC: new THREE.Vector3(...hex(theme.accent)), uBg: new THREE.Vector3(), tBg: null });
      let bgT = null;
      return {
        update(s) {
          bg.u.uT.value = s.t;
          chap && chap.show(s.k(0, 0, 0.6), { style: 'fade' });
          mark.show(s.k(0, 0, 0.6), { style: 'blur' });
          // each word lifts in as it is said, then the whole quote settles to full ink
          const pieces = q.el.querySelectorAll('span > span');
          const tt = s.at(0) - 0.3;
          pieces.forEach((pc, i) => {
            const w0 = (i / words.length) * speak;
            const k = ctx.clamp((tt - w0) / 0.35); const e = ctx.ease.out3(k);
            pc.style.opacity = String(0.14 + 0.86 * e); pc.style.transform = `translateY(${(1 - e) * 0.18}em)`;
          });
          q.el.dataset.vis = s.at(0) > 0.3 ? '1' : '0';
          // centre the quote and its attribution as one block
          const qh = q.el.offsetHeight, top = Math.round(520 - (qh + 120) / 2);
          q.at(160, top); mark.at(62, top - 38); chap && chap.at(160, top - 90);
          const qy = top + qh + 56; name.at(162, qy); r2 && r2.at(162, qy + 44);
          name.show(s.k(0, speak * 0.6, speak * 0.6 + 0.8), { style: 'rise' });
          r2 && r2.show(s.k(0, speak * 0.6 + 0.2, speak * 0.6 + 1), { style: 'rise' });
          wave.u.uT.value = s.t; wave.u.uLive.value = ctx.clamp(Math.min(s.at(0) / 0.4, (speak + 0.6 - s.at(0)) / 0.8));
        },
        render(target) {
          if (!bgT) bgT = ctx.gfx.target({ depth: false });
          bg.render(bgT);
          wave.u.tBg.value = bgT.texture; wave.render(target);
        },
      };
    },
  };
}
