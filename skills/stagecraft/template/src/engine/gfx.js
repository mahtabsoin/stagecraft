import * as THREE from 'three';
import { common } from './glsl.js';

// The graphics layer: one WebGL renderer, render targets, and full-screen shader passes.
// Scenes draw into their own target. The deck composites targets, runs the transition, then the film finish.

export const W = 1920, H = 1080; // design space. Everything is laid out in these pixels and scaled to fit.

const tri = new THREE.BufferGeometry();
tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const orth = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

export function createGfx(canvas, { headless = false } = {}) {
  const r = new THREE.WebGLRenderer({
    canvas, antialias: false, alpha: false, powerPreference: 'high-performance',
    preserveDrawingBuffer: headless, // lets the eval loop read pixels
  });
  r.outputColorSpace = THREE.LinearSRGBColorSpace; // shaders write display colours directly
  r.autoClear = false;
  const targets = new Set();
  const gfx = {
    THREE, r, W, H, width: W, height: H, dpr: 1,
    get aspect() { return W / H; },
    // A render target sized to the stage. samples > 0 gives smooth edges on 3D geometry.
    target({ samples = 0, scale = 1, depth = true, float = false } = {}) {
      const t = new THREE.WebGLRenderTarget(1, 1, {
        samples, depthBuffer: depth, type: float ? THREE.HalfFloatType : THREE.UnsignedByteType,
        minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
      });
      t._scale = scale; targets.add(t); size(t); return t;
    },
    free(t) { targets.delete(t); t.dispose(); },
    // A full-screen shader. frag gets vUv (0..1), uRes (pixels) and the common chunk.
    pass(frag, uniforms = {}) {
      const u = { uRes: { value: new THREE.Vector2(gfx.width, gfx.height) } };
      for (const k in uniforms) u[k] = uniforms[k] && uniforms[k].value !== undefined ? uniforms[k] : { value: uniforms[k] };
      const mat = new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3, uniforms: u, depthTest: false, depthWrite: false,
        vertexShader: 'out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }',
        fragmentShader: 'precision highp float; in vec2 vUv; out vec4 o; uniform vec2 uRes;\n' + common + frag,
      });
      const mesh = new THREE.Mesh(tri, mat); mesh.frustumCulled = false;
      const scene = new THREE.Scene(); scene.add(mesh);
      return {
        u: new Proxy(u, { get: (o, k) => (o[k] ? o[k] : (o[k] = { value: null })) }), mat,
        render(target = null) {
          const rt = target || null; u.uRes.value.set(rt ? rt.width : gfx.width * gfx.dpr, rt ? rt.height : gfx.height * gfx.dpr);
          r.setRenderTarget(rt); r.render(scene, orth);
        },
        dispose() { mat.dispose(); },
      };
    },
    draw(scene, camera, target, clear = true, color = 0x000000) {
      r.setRenderTarget(target); if (clear) { r.setClearColor(color, 1); r.clear(true, true, true); } r.render(scene, camera);
    },
    resize(cssW, cssH, dpr) {
      gfx.dpr = dpr; r.setPixelRatio(1); r.setSize(Math.round(cssW * dpr), Math.round(cssH * dpr), false);
      canvas.style.width = cssW + 'px'; canvas.style.height = cssH + 'px';
      gfx.width = cssW; gfx.height = cssH; targets.forEach(size);
    },
  };
  function size(t) { t.setSize(Math.max(1, Math.round(gfx.width * gfx.dpr * t._scale)), Math.max(1, Math.round(gfx.height * gfx.dpr * t._scale))); }
  return gfx;
}
