import { common, noise } from '../engine/glsl.js';
import { ease } from '../engine/ease.js';

// Transitions blend two rendered frames (tA = leaving, tB = arriving) over progress p (0..1).
// Each also moves the two HTML text layers (dom), so type and pictures leave together.
// Pick one signature transition for a deck and use others sparingly. A transition is punctuation.

const head = /* glsl */ `uniform sampler2D tA,tB; uniform float p,uTime,uAsp; uniform vec3 uTint; uniform vec2 uOrigin;\n` + noise;

const domFade = (p, a, b) => { a.style.opacity = 1 - ease.io3(Math.min(1, p * 1.6)); b.style.opacity = ease.io3(Math.max(0, (p - 0.35) / 0.65)); };

export const transitions = {
  // Plain cross-fade with a slight exposure dip. The safe default.
  fade: {
    dur: 1.0,
    frag: `void main(){ vec3 a=texture(tA,vUv).rgb,b=texture(tB,vUv).rgb; float k=smoothstep(0.,1.,p); vec3 c=mix(a,b,k); c*=1.-.12*sin(3.14159*p); o=vec4(c,1.); }`,
    dom: domFade,
  },
  // Ink spreading through paper: a noisy edge eats the old frame, with a dark lip.
  ink: {
    dur: 1.6,
    frag: `void main(){ vec2 q=(vUv-.5)*vec2(uAsp,1.); float n=fbm(q*2.2+3.)*.5+.5*fbm(q*7.+1.)*.35; float edge=mix(-.3,1.3,p); float d=(vUv.x*.6+(1.-vUv.y)*.4)+(n-.5)*.55; float m=smoothstep(edge-.06,edge+.06,d); float lip=exp(-pow((d-edge)*16.,2.)); vec3 a=texture(tA,vUv).rgb,b=texture(tB,vUv).rgb; vec3 c=mix(b,a,m); c=mix(c,uTint,lip*.85*sin(3.14159*p)); o=vec4(c,1.); }`,
    dom: (p, a, b) => { a.style.opacity = 1 - ease.io3(Math.min(1, p * 1.8)); b.style.opacity = ease.out3(Math.max(0, (p - 0.5) / 0.5)); },
  },
  // Burn through: noise threshold with a glowing edge. Good for "the old world dissolves".
  dissolve: {
    dur: 1.5,
    frag: `void main(){ vec2 q=(vUv-.5)*vec2(uAsp,1.); float n=fbm(q*3.5)*.5+.5; float th=mix(-.1,1.1,p); float m=smoothstep(th-.02,th+.02,n); float e=exp(-pow((n-th)*30.,2.)); vec3 a=texture(tA,vUv).rgb,b=texture(tB,vUv).rgb; vec3 c=mix(b,a,m)+uTint*e*1.4*sin(3.14159*p); o=vec4(c,1.); }`,
    dom: domFade,
  },
  // Fly through: the old frame rushes past the camera while the new one comes up from depth.
  zoom: {
    dur: 1.4,
    frag: `void main(){ vec2 c0=uOrigin; float k=p*p*(3.-2.*p); vec3 a=vec3(0.),b=vec3(0.); float j=hash12(gl_FragCoord.xy); for(int i=0;i<10;i++){ float f=(float(i)+j)/10.; float za=1.+k*k*3.5*(1.+f*.25); a+=texture(tA,c0+(vUv-c0)/za).rgb; float zb=mix(.55,1.,k)*(1.-(1.-k)*f*.06); vec2 ub=c0+(vUv-c0)/zb; vec2 eb=step(vec2(0.),ub)*step(ub,vec2(1.)); b+=texture(tB,ub).rgb*eb.x*eb.y; } a/=10.; b/=10.; float m=smoothstep(.35,.75,p); vec3 c=mix(a,b,m); c+=uTint*.25*sin(3.14159*p)*smoothstep(.8,0.,length((vUv-c0)*vec2(uAsp,1.))); o=vec4(c,1.); }`,
    dom: (p, a, b) => {
      const k = ease.io3(p); a.style.opacity = 1 - ease.io3(Math.min(1, p * 2)); a.style.scale = String(1 + k * 0.6);
      b.style.opacity = ease.out3(Math.max(0, (p - 0.45) / 0.55)); b.style.scale = String(0.92 + 0.08 * ease.out3(Math.max(0, (p - 0.3) / 0.7)));
    },
  },
  // A ring opens from a point, bending the light at its edge. Use origin to open from the thing you just talked about.
  iris: {
    dur: 1.3,
    frag: `void main(){ vec2 q=(vUv-uOrigin)*vec2(uAsp,1.); float r=length(q); float R=pow(p,1.6)*2.2; float e=r-R; float m=smoothstep(-.004,.004,e); vec2 dir=q/max(r,1e-4); float bend=exp(-abs(e)*28.)*.03; vec2 uvb=vUv-dir*bend/vec2(uAsp,1.); vec3 b=vec3(texture(tB,uvb+dir*.002).r,texture(tB,uvb).g,texture(tB,uvb-dir*.002).b); vec3 a=texture(tA,vUv+dir*bend*.5/vec2(uAsp,1.)).rgb; vec3 c=mix(b,a,m); c+=uTint*exp(-abs(e)*60.)*.6*sin(3.14159*p); o=vec4(c,1.); }`,
    dom: domFade,
  },
  // Venetian slats turn over, left to right. Crisp, editorial, a little mechanical.
  slats: {
    dur: 1.5,
    frag: `void main(){ float N=12.,M=9.; float row=floor(vUv.y*N); float colx=floor(vUv.x*M); float f=fract(vUv.y*N);
      float d=(N-1.-row)/N*.3+colx/M*.5; float k=clamp((p*1.8-d)/1.,0.,1.); k=k*k*(3.-2.*k); float a=k*3.14159; float c0=cos(a); bool front=c0>0.; float h=abs(c0);
      float y=(f-.5)/max(h,1e-3)+.5; vec3 col=vec3(0.);
      if(y>=0.&&y<=1.){ vec2 uv=vec2(vUv.x,(row+(front?y:1.-y))/N); col=front?texture(tA,uv).rgb:texture(tB,uv).rgb; col*=.6+.4*h; }
      o=vec4(col,1.); }`,
    dom: domFade,
  },
  // Clean horizontal push, like a camera pan. Good inside a chapter.
  push: {
    dur: 1.1,
    frag: `void main(){ float k=p<.5?4.*p*p*p:1.-pow(-2.*p+2.,3.)/2.; vec2 ua=vUv+vec2(k,0.),ub=vUv-vec2(1.-k,0.); vec3 c=ua.x<=1.?texture(tA,ua).rgb*(1.-.35*k):texture(tB,ub).rgb; o=vec4(c,1.); }`,
    dom: (p, a, b) => { const k = ease.io3(p); a.style.translate = `${-k * 1920}px 0`; b.style.translate = `${(1 - k) * 1920}px 0`; a.style.opacity = 1; b.style.opacity = 1; },
  },
};

export function makeTransitionPasses(gfx) {
  const cache = {};
  return (name) => {
    const def = transitions[name] || transitions.fade;
    if (!cache[name]) cache[name] = gfx.pass(head + def.frag, { tA: null, tB: null, p: 0, uTime: 0, uAsp: 16 / 9, uTint: new gfx.THREE.Vector3(1, 1, 1), uOrigin: new gfx.THREE.Vector2(0.5, 0.5) });
    return { def, pass: cache[name] };
  };
}

export const resetDom = (el) => { el.style.opacity = ''; el.style.scale = ''; el.style.translate = ''; };
export { common };
