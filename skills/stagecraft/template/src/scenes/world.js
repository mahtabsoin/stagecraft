// World: a procedural landscape that the camera flies over. Hills come from fractal noise, not models.
// Use it for "the shift", the promised land, or any beat that needs a sense of place and scale.
//
// style: 'dusk' (lit landscape, low sun), 'contour' (ink contour lines on paper, like a survey drawing),
//        'night' (dark ground, glowing contours).
// lines: one headline per beat. cams: optional camera per beat { height, pitch, speed }.
// water: height of a river and lakes in the valleys (dusk and night), or false. Default -1 for dusk.

export function worldScene({ id, title, style = 'dusk', lines = [], captions = [], notes = [], cams = [], beats, seed = 0, water, ...rest }) {
  return {
    id, title: title || lines[0]?.split('\n')[0], ...rest,
    scoreDefaults: style === 'contour' ? { amb: { room: 0.35, wind: 0.3 }, pad: 0.45, bright: 0.5, sparkle: 0.4 } : style === 'night' ? { amb: { night: 0.6, wind: 0.4 }, pad: 0.55, bright: 0.35, sparkle: 0.2 } : { amb: { wind: 0.7, air: 0.6, water: 0.25 }, pad: 0.65, bright: 0.62, sparkle: 0.25 },
    beats: beats || lines.map((_, i) => ({ dur: 2.2, hold: 5, notes: notes[i] || '' })),
    hud: { color: style === 'contour' ? 'rgba(18,19,21,.5)' : 'rgba(255,255,255,.55)' },
    create(ctx) {
      const { THREE, theme, glsl, hex, gfx } = ctx;
      const scene = new THREE.Scene();
      const cam = new THREE.PerspectiveCamera(42, 16 / 9, 0.5, 1400);
      const S = { dusk: 0, contour: 1, night: 2 }[style] ?? 0;
      const uni = {
        uT: { value: 0 }, uFly: { value: 0 }, uStyle: { value: S }, uSeed: { value: seed },
        uSun: { value: new THREE.Vector3(0.62, 0.15, -1).normalize() },
        uPaper: { value: new THREE.Vector3(...hex(theme.paper)) }, uInk: { value: new THREE.Vector3(...hex(theme.ink)) },
        uAcc: { value: new THREE.Vector3(...hex(theme.accent)) }, uAcc2: { value: new THREE.Vector3(...hex(theme.accent2)) },
        uMark: { value: 0 },
      };
      const terrainFn = glsl.noise + /* glsl */ `
        uniform float uFly,uSeed;
        float height(vec2 p){ p.y-=uFly; p+=uSeed*37.;
            float base=fbm(p*.0045)*.5+.5;
          float r=1.-abs(snoise(p*.0085)); r=pow(r,1.6);
          float ridge=1.-abs(snoise(p*.021+3.)); ridge*=ridge;
          float h=base*34.+r*60.*smoothstep(.25,.8,base)+ridge*6.*base+fbm(p*.06)*2.2;
          float valley=smoothstep(26.,120.,abs(p.x+18.*sin(p.y*.006)));
          return h*mix(.18,1.,valley)-6.;
        }`;
      // Ground: a big grid of vertices, pushed up by the height function in the vertex shader.
      const geo = new THREE.PlaneGeometry(1100, 1100, 300, 300); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, -480);
      const ground = new THREE.Mesh(geo, new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3, uniforms: uni,
        vertexShader: terrainFn + /* glsl */ `out vec3 vW; out float vH; void main(){ vec3 p=position; float h=height(p.xz); p.y=h; vW=p; vH=h; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
        fragmentShader: 'precision highp float;\n' + glsl.common + terrainFn + /* glsl */ `
          uniform float uT,uStyle,uMark; uniform vec3 uSun,uPaper,uInk,uAcc,uAcc2; in vec3 vW; in float vH; out vec4 o;
          vec3 sky(vec3 d){ float h=max(d.y,0.); vec3 hz=uStyle>1.5?vec3(.05,.07,.11):vec3(.96,.62,.40); vec3 top=uStyle>1.5?vec3(.01,.015,.03):vec3(.10,.16,.32); return mix(hz,top,pow(h,.45)); }
          void main(){
            vec3 V=cameraPosition-vW; float dist=length(V); V/=dist;
            float e=.6; vec3 N=normalize(vec3(height(vW.xz-vec2(e,0.))-height(vW.xz+vec2(e,0.)),2.*e,height(vW.xz-vec2(0.,e))-height(vW.xz+vec2(0.,e))));
            float fog=1.-exp(-dist*(uStyle>.5?.0042:.0033));
            if(uStyle>.5){
              // contour lines: draw where height crosses every 2.5 units, heavier every 5th
              float h=vH/2.5; float w=fwidth(h); float l=1.-smoothstep(0.,w*1.2,abs(fract(h-.5)-.5));
              float H5=vH/12.5; float w5=fwidth(H5); float L=1.-smoothstep(0.,w5*1.5,abs(fract(H5-.5)-.5));
              float mk=uMark>0.?(1.-smoothstep(0.,fwidth(vH)*1.6,abs(vH-uMark))):0.;
              float shade=.5+.5*dot(N,normalize(vec3(-.5,.8,.3)));
              vec3 bg=uStyle<1.5?uPaper*(.93+.07*shade):mix(vec3(.02,.03,.05),vec3(.05,.07,.1),shade);
              vec3 ln=uStyle<1.5?uInk:uAcc2*1.25;
              vec3 c=mix(bg,ln,clamp(l*.55+L*.6,0.,1.)*(1.-fog*.85));
              c=mix(c,uAcc,mk*(1.-fog*.5));
              vec3 fc=uStyle<1.5?uPaper:vec3(.03,.04,.07); c=mix(c,fc,smoothstep(.0,1.,fog*1.15)); o=vec4(c,1.); return; }
            // lit landscape
            float slope=1.-N.y; float n=fbm(vW.xz*.05)*.5+.5;
            vec3 grass=mix(vec3(.10,.14,.08),vec3(.22,.24,.12),n); vec3 rock=mix(vec3(.24,.21,.19),vec3(.42,.38,.33),n);
            vec3 alb=mix(grass,rock,smoothstep(.25,.55,slope+(n-.5)*.2)); alb=mix(alb,vec3(.88,.9,.94),smoothstep(46.,62.,vH+n*8.)*smoothstep(.6,.3,slope));
            float dif=max(dot(N,uSun),0.); vec3 sunC=vec3(1.5,1.08,.74); vec3 amb=mix(vec3(.12,.15,.24),vec3(.30,.36,.52),N.y*.5+.5);
            vec3 c=alb*(sunC*dif+amb*.55); float rim=pow(1.-max(dot(N,V),0.),3.)*max(dot(-V,uSun)*.5+.5,0.); c+=vec3(1.,.7,.45)*rim*.15;
            vec3 fc=sky(normalize(vec3(-V.x,.04,-V.z)))*vec3(1.,.9,.85); c=mix(c,fc,fog); o=vec4(c,1.); }`,
      }));
      ground.frustumCulled = false; scene.add(ground);
      // Sky dome: colour by direction, with a low sun.
      const sky = new THREE.Mesh(new THREE.SphereGeometry(1300, 32, 16), new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3, uniforms: uni, side: THREE.BackSide, depthWrite: false,
        vertexShader: 'out vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: 'precision highp float;\n' + glsl.common + glsl.noise + /* glsl */ `uniform float uStyle,uT; uniform vec3 uSun,uPaper; in vec3 vD; out vec4 o;
          void main(){ vec3 d=normalize(vD); float h=max(d.y,0.);
            if(uStyle>.5&&uStyle<1.5){ o=vec4(uPaper,1.); return; }
            if(uStyle>1.5){ vec3 c=mix(vec3(.03,.04,.07),vec3(.005,.008,.02),pow(h,.5)); vec2 st=d.xz/(d.y+.2)*180.; float s=step(.996,hash12(floor(st)))*smoothstep(.0,.3,d.y); c+=s*.7; o=vec4(c,1.); return; }
            vec3 c=mix(vec3(.96,.62,.40),vec3(.10,.16,.32),pow(h,.45)); float m=max(dot(d,uSun),0.);
            c+=vec3(1.,.75,.45)*(pow(m,900.)*6.+pow(m,40.)*.35+pow(m,6.)*.12);
            vec2 q=d.xz/(d.y+.1); float cl=smoothstep(.15,.75,fbm(q*1.2+vec2(uT*.01,0.))*.5+.5)*smoothstep(0.,.25,d.y); c=mix(c,c*1.18+vec3(.06,.03,.02),cl*.45);
            o=vec4(c,1.); }`,
      }));
      sky.frustumCulled = false; scene.add(sky);
      // Water: a flat plane at one height. Where the valleys dip below it, a river appears. It reflects
      // the sky, catches the sun as glitter, and ripples with animated noise. Contour style skips it.
      const level = water ?? (style === 'dusk' ? -1 : false);
      if (level !== false && style !== 'contour') {
        uni.uLevel = { value: level };
        const wgeo = new THREE.PlaneGeometry(1100, 1100, 1, 1); wgeo.rotateX(-Math.PI / 2); wgeo.translate(0, level, -480);
        const sea = new THREE.Mesh(wgeo, new THREE.ShaderMaterial({
          glslVersion: THREE.GLSL3, uniforms: uni,
          vertexShader: 'out vec3 vW; void main(){ vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
          fragmentShader: 'precision highp float;\n' + glsl.common + terrainFn + /* glsl */ `
            uniform float uT,uStyle,uLevel; uniform vec3 uSun; in vec3 vW; out vec4 o;
            vec3 skyC(vec3 d){ float h=max(d.y,0.); vec3 hz=uStyle>1.5?vec3(.05,.07,.11):vec3(.96,.62,.40); vec3 top=uStyle>1.5?vec3(.01,.015,.03):vec3(.10,.16,.32); return mix(hz,top,pow(h,.45)); }
            void main(){
              vec3 V=cameraPosition-vW; float dist=length(V); V/=dist;
              vec2 q=vec2(vW.x,vW.z-uFly);
              float depth=uLevel-height(vW.xz);
              if(depth<0.) discard;
              // ripples: two layers of noise drifting against each other, flattening with distance
              float e=.3, a=mix(.8,.12,smoothstep(40.,500.,dist));
              vec2 r1=q*.15+vec2(uT*.16,uT*.06), r2=q*.37-vec2(uT*.11,uT*.2);
              float hx=snoise(r1+vec2(e,0.))-snoise(r1-vec2(e,0.))+.5*(snoise(r2+vec2(e,0.))-snoise(r2-vec2(e,0.)));
              float hz=snoise(r1+vec2(0.,e))-snoise(r1-vec2(0.,e))+.5*(snoise(r2+vec2(0.,e))-snoise(r2-vec2(0.,e)));
              vec3 N=normalize(vec3(-hx*a*.18,1.,-hz*a*.18));
              vec3 R=reflect(-V,N); R.y=abs(R.y);
              float fr=.04+.96*pow(1.-max(dot(N,V),0.),5.);
              vec3 deep=uStyle>1.5?vec3(.005,.01,.02):vec3(.03,.06,.08);
              vec3 c=mix(deep,skyC(R)*1.05,clamp(fr*1.25,0.,1.));
              float m=max(dot(R,uSun),0.); c+=vec3(1.,.78,.5)*(pow(m,600.)*5.+pow(m,60.)*.25)*(uStyle>1.5?.1:1.);
              c=mix(c*1.15+.04,c,smoothstep(0.,.9,depth)); // a soft lighter line at the shore
              float fog=1.-exp(-dist*.0033); c=mix(c,skyC(normalize(vec3(-V.x,.04,-V.z)))*vec3(1.,.9,.85),fog);
              o=vec4(c,1.); }`,
        }));
        sea.frustumCulled = false; scene.add(sea);
      }

      const ink = style === 'contour' ? theme.ink : theme.paper;
      const heads = lines.map((l) => ctx.text(l, { x: 132, y: 210, size: 104, color: ink }));
      const caps = captions.map((c) => c && ctx.text(c, { x: 136, y: 940, size: 24, font: 'mono', upper: true, tracking: '0.14em', color: style === 'contour' ? theme.ink : theme.paper }));
      const camAt = (i) => ({ height: 26, pitch: -0.12, speed: 7, ...(cams[i] || cams[cams.length - 1] || {}) });

      return {
        update(s) {
          uni.uT.value = s.t;
          // blend camera settings between beats so moves are continuous
          let c = camAt(0);
          for (let i = 1; i < Math.max(1, lines.length); i++) { const k = s.k(i, 0, 2.6, ctx.ease.io3); const n = camAt(i); c = { height: ctx.lerp(c.height, n.height, k), pitch: ctx.lerp(c.pitch, n.pitch, k), speed: ctx.lerp(c.speed, n.speed, k) }; }
          uni.uFly.value = s.t * c.speed * (s.calm ? 0.3 : 1);
          const enterLift = (1 - ctx.ease.out3(s.enter)) * 18;
          cam.position.set(s.mouse.x * 2.5, c.height + enterLift + 6 * Math.sin(s.t * 0.07), 40);
          cam.rotation.set(c.pitch + s.mouse.y * 0.015, s.mouse.x * -0.02, 0);
          uni.uMark.value = cams.mark ?? 0;
          heads.forEach((h, i) => h.show(s.k(i, 0.5, 1.9, ctx.ease.out4), { style: 'mask', stagger: 0.14, out: i < heads.length - 1 ? s.k(i + 1, 0, 0.5, ctx.ease.in2) : 0 }));
          caps.forEach((h, i) => h && h.show(s.k(i, 1.4, 2.2), { style: 'fade', out: i < caps.length - 1 ? s.k(i + 1, 0, 0.4) : 0 }));
        },
        render(target) { gfx.draw(scene, cam, target, true, 0x000000); },
      };
    },
  };
}
