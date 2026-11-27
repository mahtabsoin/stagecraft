// Swarm: tens of thousands of points that fly between shapes, one shape per beat.
// The classic use: chaos becomes order. A cloud of noise settles into a word, a number, a grid.
//
// forms: one per beat. Each is 'cloud' | 'sphere' | 'grid' | 'ring' | { text: 'WORD' } | { text, font }.
// lines: optional headline per beat.

export function swarmScene({ id, title, forms = ['cloud', { text: 'ORDER' }], lines = [], notes = [], count = 36000, tone = 'night', beats, ...rest }) {
  return {
    id, title: title || lines[0] || 'Swarm', ...rest,
    scoreDefaults: { amb: { air: 0.4, night: 0.25 }, pad: 0.6, bright: 0.58, sparkle: 0.6 },
    beats: beats || forms.map((_, i) => ({ dur: 2.4, hold: 4, notes: notes[i] || '' })),
    hud: { color: tone === 'night' ? 'rgba(255,255,255,.5)' : 'rgba(18,19,21,.5)' },
    create(ctx) {
      const { THREE, theme, glsl, hex, gfx, rng } = ctx;
      const R = rng(7);
      const dark = tone === 'night';
      const F = Math.min(4, forms.length);
      // Each form is a target position for every point, computed once.
      const build = (f) => {
        const a = new Float32Array(count * 3);
        if (typeof f === 'object' && f.text) return textForm(f, a);
        for (let i = 0; i < count; i++) {
          let x, y, z;
          if (f === 'sphere') { const u = R() * 2 - 1, t = R() * 6.2832, r = 3.1 * Math.cbrt(0.85 + 0.15 * R()); x = r * Math.sqrt(1 - u * u) * Math.cos(t); y = r * u; z = r * Math.sqrt(1 - u * u) * Math.sin(t); }
          else if (f === 'grid') { const n = Math.ceil(Math.sqrt(count)); const gx = i % n, gy = (i / n) | 0; x = (gx / n - 0.5) * 13; y = (gy / n - 0.5) * 7.3; z = 0; }
          else if (f === 'ring') { const t = R() * 6.2832, r = 3 + (R() - 0.5) * 0.35; x = Math.cos(t) * r; y = Math.sin(t) * r; z = (R() - 0.5) * 0.4; }
          else { const t = R() * 6.2832, u = R() * 2 - 1, r = 9 * Math.pow(R(), 0.6); x = r * Math.sqrt(1 - u * u) * Math.cos(t) * 1.4; y = r * u * 0.7; z = r * Math.sqrt(1 - u * u) * Math.sin(t) - 2; }
          a[i * 3] = x; a[i * 3 + 1] = y; a[i * 3 + 2] = z;
        }
        return a;
      };
      // Rasterise text on a 2D canvas and drop points on the filled pixels.
      function textForm(f, a) {
        const c = document.createElement('canvas'); c.width = 1600; c.height = 600; const g = c.getContext('2d');
        g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
        let size = 420; g.font = `${theme.displayWeight} ${size}px ${theme.fonts.display}`;
        while (g.measureText(f.text).width > 1500 && size > 60) { size -= 10; g.font = `${theme.displayWeight} ${size}px ${theme.fonts.display}`; }
        g.fillText(f.text, 800, 310);
        const d = g.getImageData(0, 0, 1600, 600).data; const pts = [];
        for (let y = 0; y < 600; y += 2) for (let x = 0; x < 1600; x += 2) if (d[(y * 1600 + x) * 4] > 128) pts.push(x, y);
        const n = pts.length / 2 || 1;
        for (let i = 0; i < count; i++) { const j = (R() * n) | 0; a[i * 3] = ((pts[j * 2] ?? 800) - 800) / 1600 * 13 + (R() - 0.5) * 0.02; a[i * 3 + 1] = -((pts[j * 2 + 1] ?? 300) - 310) / 1600 * 13; a[i * 3 + 2] = (R() - 0.5) * 0.25; }
        return a;
      }
      const geo = new THREE.BufferGeometry();
      const seeds = new Float32Array(count * 4); for (let i = 0; i < count * 4; i++) seeds[i] = R();
      geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
      const forms3 = []; for (let i = 0; i < 4; i++) forms3.push(build(forms[Math.min(i, F - 1)]));
      forms3.forEach((f, i) => geo.setAttribute('aF' + i, new THREE.BufferAttribute(f, 3)));
      geo.setAttribute('position', new THREE.BufferAttribute(forms3[0], 3));
      geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 100);
      const uni = { uT: { value: 0 }, uFrom: { value: 0 }, uTo: { value: 0 }, uK: { value: 0 }, uPx: { value: 1 }, uDark: { value: dark ? 1 : 0 },
        uInk: { value: new THREE.Vector3(...hex(dark ? '#e8e4dc' : theme.ink)) }, uAcc: { value: new THREE.Vector3(...hex(theme.accent)) } };
      const mat = new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3, uniforms: uni, transparent: true, depthWrite: false,
        blending: dark ? THREE.AdditiveBlending : THREE.NormalBlending,
        vertexShader: glsl.noise + /* glsl */ `
          in vec4 aSeed; in vec3 aF0,aF1,aF2,aF3; uniform float uT,uFrom,uTo,uK,uPx; out float vA; out float vHot;
          vec3 form(float i){ return i<.5?aF0:i<1.5?aF1:i<2.5?aF2:aF3; }
          void main(){
            // each point leaves a little later than its neighbour, so the move ripples instead of jumping
            float d=aSeed.x*.45; float k=clamp((uK-d)/(1.-.45),0.,1.); k=k*k*(3.-2.*k);
            vec3 a=form(uFrom), b=form(uTo); vec3 p=mix(a,b,k);
            // in flight, the point is pushed around by smooth noise: it swirls rather than slides
            float fly=sin(3.14159*k); vec3 n=vec3(snoise(p*.35+aSeed.xyz*3.+uT*.1),snoise(p*.35+7.+uT*.1),snoise(p*.35+13.))*fly*1.6;
            p+=n; p+=vec3(snoise(vec3(aSeed.yz*40.,uT*.15)),snoise(vec3(aSeed.zw*40.,uT*.15+3.)),0.)*.025;
            vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
            gl_PointSize=uPx*(1.8+2.6*aSeed.w*aSeed.w)*(14./-mv.z); vA=.55+.45*aSeed.z; vHot=step(.985,aSeed.y);
          }`,
        fragmentShader: 'precision highp float;\n' + /* glsl */ `uniform vec3 uInk,uAcc; uniform float uDark; in float vA; in float vHot; out vec4 o;
          void main(){ vec2 d=gl_PointCoord-.5; float r=dot(d,d); if(r>.25) discard; float a=smoothstep(.25,.05,r)*vA; vec3 c=mix(uInk,uAcc,vHot);
            o=uDark>.5?vec4(c*a*.95,1.):vec4(c,a*.9); }`,
      });
      const pts = new THREE.Points(geo, mat); pts.frustumCulled = false;
      const scene = new THREE.Scene(); scene.add(pts);
      const cam = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 100); cam.position.set(0, 0, 14);
      const bgc = new THREE.Color(dark ? theme.night : theme.paper);
      const heads = lines.map((l) => l && ctx.text(l, { x: 960, y: 930, size: 44, font: 'text', weight: 500, align: 'center', valign: 'middle', color: dark ? theme.paper : theme.ink }));
      return {
        update(s) {
          uni.uT.value = s.t; uni.uPx.value = gfx.height / 1080 * (gfx.dpr || 1);
          let from = 0, to = 0, k = 1;
          for (let i = 1; i < F; i++) if (s.at(i) > 0) { from = i - 1; to = i; k = s.k(i, 0, 2.4, ctx.ease.lin); }
          uni.uFrom.value = from; uni.uTo.value = to; uni.uK.value = k;
          pts.rotation.y = Math.sin(s.t * 0.12) * 0.12 + s.mouse.x * 0.15; pts.rotation.x = s.mouse.y * -0.08;
          cam.position.z = 14 + (1 - ctx.ease.out3(s.enter)) * 8;
          s.once('land' + to, k > 0.92 && to > 0, () => ctx.sfx('shimmer', { gain: 0.14 }));
          heads.forEach((h, i) => h && h.show(s.k(i, 1.4, 2.4), { style: 'rise', out: i < heads.length - 1 ? s.k(i + 1, 0, 0.4) : 0 }));
        },
        render(target) { gfx.draw(scene, cam, target, true, bgc); },
      };
    },
  };
}
