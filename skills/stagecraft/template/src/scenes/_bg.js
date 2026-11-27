// Backgrounds shared by scenes. Each returns { u, render(target) }.

// Paper: warm, slightly uneven, with fibre and an optional drafting grid. For editorial and data beats.
export function paper(ctx, { color, grid = 0, tone = 0.06 } = {}) {
  const { hex, theme, glsl } = ctx;
  const c = hex(color || theme.paper);
  return ctx.background(glsl.noise + /* glsl */ `
    uniform vec3 uC; uniform float uGrid,uTone,uT;
    void main(){ vec2 px=vUv*vec2(1920.,1080.);
      float f=fbm(px*.004)*.5+fbm(px*.03)*.25+(hash12(px)-.5)*.35; vec3 c=uC*(1.+f*uTone);
      if(uGrid>0.){ vec2 g=abs(fract(px/60.-.5)-.5)*60.; float l=1.-smoothstep(0.,1.1,min(g.x,g.y)); vec2 G=abs(fract(px/300.-.5)-.5)*300.; float L=1.-smoothstep(0.,1.4,min(G.x,G.y)); c*=1.-uGrid*(l*.045+L*.07); }
      vec2 d=vUv-.5; c*=1.-.10*dot(d,d); o=vec4(c,1.); }`, { uC: new ctx.THREE.Vector3(...c), uGrid: grid, uTone: tone, uT: 0 });
}

// Night: deep colour with a slow domain-warped glow. For openings, worlds and big statements.
export function night(ctx, { color, glow, amount = 1 } = {}) {
  const { hex, theme, glsl } = ctx;
  return ctx.background(glsl.noise + /* glsl */ `
    uniform vec3 uC,uG; uniform float uT,uAmt; uniform vec2 uM;
    void main(){ vec2 q=(vUv-.5)*vec2(1.7778,1.)+uM*.03; float w=warp(q*.75,uT*.6); float band=smoothstep(.05,.9,w*.5+.5);
      vec3 c=uC; c=mix(c,uG,pow(band,3.)*.55*uAmt); c+=uG*.05*uAmt*exp(-length(q-vec2(.45,.25))*2.);
      vec2 d=vUv-.5; c*=1.-.35*dot(d,d); o=vec4(c,1.); }`,
    { uC: new ctx.THREE.Vector3(...hex(color || theme.night)), uG: new ctx.THREE.Vector3(...hex(glow || '#3a4a66')), uT: 0, uAmt: amount, uM: new ctx.THREE.Vector2() });
}
