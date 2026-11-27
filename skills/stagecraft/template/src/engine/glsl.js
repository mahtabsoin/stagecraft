// Shared GLSL. Paste these chunks into shaders with string templates.

// Hashes and value noise. Cheap, smooth, good for grain and texture.
export const common = /* glsl */ `
float sat(float x){ return clamp(x,0.,1.); }
float hash12(vec2 p){ vec3 p3=fract(vec3(p.xyx)*.1031); p3+=dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
vec2 hash22(vec2 p){ vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); p3+=dot(p3,p3.yzx+33.33); return fract((p3.xx+p3.yz)*p3.zy); }
float luma(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); }
vec3 toLin(vec3 c){ return pow(c,vec3(2.2)); }
vec3 toSrgb(vec3 c){ return pow(max(c,0.),vec3(1./2.2)); }
`;

// Simplex noise (Ashima/Stefan Gustavson, MIT) plus fbm and domain warping.
// "Noise" here means smooth randomness: hills, clouds, ripples, grain.
export const noise = /* glsl */ `
vec3 _m289(vec3 x){ return x-floor(x*(1./289.))*289.; }
vec2 _m289(vec2 x){ return x-floor(x*(1./289.))*289.; }
vec4 _m289(vec4 x){ return x-floor(x*(1./289.))*289.; }
vec3 _perm(vec3 x){ return _m289(((x*34.)+1.)*x); }
vec4 _perm(vec4 x){ return _m289(((x*34.)+1.)*x); }
float snoise(vec2 v){
  const vec4 C=vec4(.211324865405187,.366025403784439,-.577350269189626,.024390243902439);
  vec2 i=floor(v+dot(v,C.yy)); vec2 x0=v-i+dot(i,C.xx);
  vec2 i1=(x0.x>x0.y)?vec2(1.,0.):vec2(0.,1.); vec4 x12=x0.xyxy+C.xxzz; x12.xy-=i1;
  i=_m289(i); vec3 p=_perm(_perm(i.y+vec3(0.,i1.y,1.))+i.x+vec3(0.,i1.x,1.));
  vec3 m=max(.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.); m=m*m; m=m*m;
  vec3 x=2.*fract(p*C.www)-1.; vec3 h=abs(x)-.5; vec3 ox=floor(x+.5); vec3 a0=x-ox;
  m*=1.79284291400159-.85373472095314*(a0*a0+h*h);
  vec3 g; g.x=a0.x*x0.x+h.x*x0.y; g.yz=a0.yz*x12.xz+h.yz*x12.yw; return 130.*dot(m,g);
}
float snoise(vec3 v){
  const vec2 C=vec2(1./6.,1./3.); const vec4 D=vec4(0.,.5,1.,2.);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy; i=_m289(i);
  vec4 p=_perm(_perm(_perm(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
  float n_=.142857142857; vec3 ns=n_*D.wyz-D.xzx; vec4 j=p-49.*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.*x_); vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw); vec4 s0=floor(b0)*2.+1.; vec4 s1=floor(b1)*2.+1.; vec4 sh=-step(h,vec4(0.));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=1.79284291400159-.85373472095314*vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)); p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.); m=m*m;
  return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
// Fractal noise: several octaves of noise stacked, each finer and fainter. This is what makes terrain look like terrain.
float fbm(vec2 p){ float a=.5,v=0.; mat2 r=mat2(1.6,1.2,-1.2,1.6); for(int i=0;i<5;i++){ v+=a*snoise(p); p=r*p+7.3; a*=.5; } return v; }
float fbm(vec3 p){ float a=.5,v=0.; for(int i=0;i<5;i++){ v+=a*snoise(p); p=p*2.03+vec3(7.3,1.7,3.1); a*=.5; } return v; }
// Domain warping: feed noise into noise. Gives smoke, marble and slow liquid.
float warp(vec2 p,float t){ vec2 q=vec2(fbm(p+vec2(0.,t*.05)),fbm(p+vec2(5.2,1.3)-t*.04)); vec2 r=vec2(fbm(p+3.*q+vec2(1.7,9.2)+t*.03),fbm(p+3.*q+vec2(8.3,2.8))); return fbm(p+3.*r); }
`;

// Film finish: grain, vignette, gentle filmic tone map. Applied once, at the end.
export const finish = /* glsl */ `
vec3 aces(vec3 x){ const float a=2.51,b=.03,c=2.43,d=.59,e=.14; return clamp((x*(a*x+b))/(x*(c*x+d)+e),0.,1.); }
vec3 grade(vec3 c,vec2 uv,float t,float grain,float vig){
  float g=hash12(uv*1000.+fract(t*7.)*100.)-.5; c+=g*grain;
  vec2 d=uv-.5; c*=1.-vig*dot(d,d)*1.6; return c;
}
`;
