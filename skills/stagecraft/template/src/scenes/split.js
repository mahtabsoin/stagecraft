// Split: two worlds side by side, divided by a line the audience can drag. Before and after, old way
// and new way. The line moves on its own each beat; dragging takes over until the next beat.
//   splitScene({ id: 'shift', left: 'Training', right: 'Rehearsal', lines: ['Same hours.', 'Different result.'], at: [0.5, 0.18] })

export function splitScene({ id, title, left = 'Before', right = 'After', lines = [], at = [0.5], notes = [], beats, ...rest }) {
  const n = Math.max(lines.length, at.length, 1);
  return {
    id, title: title || `${left} / ${right}`, ...rest,
    scoreDefaults: { amb: { night: 0.3 }, pad: 0.5, bright: 0.42, pulse: 0.45, sparkle: 0.12 },
    beats: beats || Array.from({ length: n }, (_, i) => ({ dur: 2.2, hold: 5, notes: notes[i] || '' })),
    hud: { color: 'rgba(255,255,255,.5)' },
    create(ctx) {
      const { theme, THREE, hex, glsl, W } = ctx;
      const bg = ctx.background(glsl.noise + /* glsl */ `uniform float uT,uX,uHot; uniform vec3 uAcc,uInk,uPaper;
        void main(){ vec2 px=vUv*vec2(1920.,1080.); vec2 q=(vUv-.5)*vec2(1.7778,1.); vec3 c;
          if(vUv.x<uX){ // before: a rigid grid where every cell does the same thing at the same time
            vec2 g=fract(px/36.)-.5; float on=step(max(abs(g.x),abs(g.y)),.32); float pulse=.5+.5*sin(uT*1.2);
            c=mix(vec3(.075,.08,.09),vec3(.20,.21,.23)*(.75+.25*pulse),on); c*=.85+.15*step(.5,fract(floor(px.y/36.)*.5));
          } else { // after: a living field, every part moving in its own way
            float w=warp(q*.85+vec2(0.,uT*.015),uT*.9); vec3 a=mix(vec3(.05,.04,.06),uAcc*.85,smoothstep(-.1,.8,w)); a=mix(a,uPaper,smoothstep(.55,1.,w)*.6); c=a; }
          float d=abs(vUv.x-uX)*1920.; c=mix(c,uPaper,(1.-smoothstep(1.,2.5,d))); c+=uPaper*exp(-d*.05)*.10*(1.+uHot);
          vec2 v=vUv-.5; c*=1.-.3*dot(v,v); o=vec4(c,1.); }`,
        { uT: 0, uX: 0.5, uHot: 0, uAcc: new THREE.Vector3(...hex(theme.accent)), uInk: new THREE.Vector3(...hex(theme.ink)), uPaper: new THREE.Vector3(...hex(theme.paper)) });
      const L = ctx.text(left, { x: 120, y: 140, size: 30, font: 'mono', upper: true, tracking: '0.16em', color: theme.mist });
      const R = ctx.text(right, { x: 1800, y: 140, size: 30, font: 'mono', upper: true, tracking: '0.16em', color: theme.paper, align: 'right' });
      const heads = lines.map((l) => ctx.text(l, { x: 960, y: 930, size: 64, align: 'center', valign: 'middle', color: theme.paper }));
      const handle = ctx.html('<div style="width:56px;height:56px;border-radius:50%;border:2px solid currentColor;display:grid;place-items:center;"><svg width="26" height="14" viewBox="0 0 26 14" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 1L1 7l6 6M19 1l6 6-6 6"/></svg></div>', { top: '512px', color: theme.paper, transform: 'translate(-50%,-50%)', pointerEvents: 'none' });
      let drag = null, hot = 0;
      const posAt = (s) => { let x = 0.5; at.forEach((a, i) => { x = ctx.lerp(x, a, s.k(i, 0.2, 2.0, ctx.ease.io4)); }); return x; };
      let lastBeat = -1;
      return {
        pointer(type, x) {
          const cur = bg.u.uX.value * W;
          if (type === 'down' && Math.abs(x - cur) < 70) { drag = ctx.clamp(x / W, 0.04, 0.96); return true; }
          if (type === 'move') { hot = Math.abs(x - cur) < 70 ? 1 : 0; if (drag != null) drag = ctx.clamp(x / W, 0.04, 0.96); document.body.style.cursor = hot || drag != null ? 'ew-resize' : ''; return drag != null; }
          if (type === 'up' && drag != null) return true;
          return false;
        },
        update(s) {
          if (s.beat !== lastBeat) { drag = null; lastBeat = s.beat; }
          const x = drag != null ? drag : posAt(s);
          bg.u.uT.value = s.t; bg.u.uX.value = x; bg.u.uHot.value = hot;
          handle.style.left = x * W + 'px'; handle.style.opacity = String(s.k(0, 0.6, 1.4));
          L.show(s.k(0, 0.2, 1.0), { style: 'fade' }); R.show(s.k(0, 0.4, 1.2), { style: 'fade' });
          heads.forEach((h, i) => h.show(s.k(i, 1.0, 2.2, ctx.ease.out4), { style: 'mask', out: i < heads.length - 1 ? s.k(i + 1, 0, 0.5) : 0 }));
        },
        render(target) { bg.render(target); },
      };
    },
  };
}
