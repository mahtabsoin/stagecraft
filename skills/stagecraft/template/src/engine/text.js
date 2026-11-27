import { clamp, ease } from './ease.js';

// Text lives in HTML laid over the canvas, positioned in design pixels (1920 x 1080).
// It stays sharp at any size, screen readers can read it, and the eval loop can measure it.
//
//   const h = s.text('Same power.\nDifferent aim.', { x: 120, y: 160, size: 96, font: 'display' });
//   h.show(s.k(0, 0.2, 1.4), { style: 'mask', by: 'line', stagger: 0.12 });
//
// Styles: mask (lines slide up out of a clip), rise (words lift and fade), blur (words sharpen in),
// type (characters type on), fade. "by" is line, word or char. "out" (0..1) takes it away again.

const FONTS = { display: 'var(--display)', serif: 'var(--serif)', text: 'var(--text)', mono: 'var(--mono)' };

export function createText(layer, theme) {
  return function text(content, o = {}) {
    const el = document.createElement('div');
    el.className = 'sc-text';
    el.dataset.scText = '1';
    const font = o.font || 'display';
    Object.assign(el.style, {
      position: 'absolute', left: (o.x ?? 120) + 'px', top: (o.y ?? 120) + 'px',
      width: o.width ? o.width + 'px' : 'auto', maxWidth: (o.maxWidth ?? (o.width ? o.width : 1680)) + 'px',
      fontFamily: FONTS[font] || font, fontSize: (o.size ?? 64) + 'px', lineHeight: String(o.leading ?? (font === 'display' ? 1.02 : 1.3)),
      fontWeight: String(o.weight ?? (font === 'display' ? theme.displayWeight : 400)),
      letterSpacing: o.tracking ?? (font === 'display' ? theme.displayTracking : '0'),
      color: o.color || theme.ink, textAlign: o.align || 'left', whiteSpace: o.width ? 'normal' : 'pre',
      fontStyle: o.italic ? 'italic' : 'normal', textTransform: o.upper ? 'uppercase' : 'none',
      fontVariantNumeric: o.tabular ? 'tabular-nums' : 'normal', pointerEvents: 'none',
    });
    if (o.align === 'center') el.style.transform = 'translateX(-50%)';
    if (o.align === 'right') el.style.transform = 'translateX(-100%)';
    if (o.valign === 'middle') el.style.transform = (el.style.transform || '') + ' translateY(-50%)';
    if (o.valign === 'bottom') el.style.transform = (el.style.transform || '') + ' translateY(-100%)';
    layer.appendChild(el);

    let pieces = [];
    let current = null, by = o.by || 'word';
    function build(str, mode) {
      el.textContent = ''; pieces = []; current = str; by = mode;
      const lines = String(str).split('\n');
      lines.forEach((line, li) => {
        const lineEl = document.createElement('span');
        lineEl.style.display = 'block';
        if (mode === 'line') {
          // mask: the line sits inside a clip and slides up into view
          lineEl.style.overflow = 'hidden'; lineEl.style.paddingBottom = '0.08em'; lineEl.style.marginBottom = '-0.08em';
          const inner = document.createElement('span'); inner.style.display = 'inline-block'; inner.textContent = line || ' ';
          lineEl.appendChild(inner); pieces.push(inner);
        } else {
          const parts = mode === 'char' ? Array.from(line) : line.split(/(\s+)/);
          parts.forEach((w) => {
            if (/^\s+$/.test(w)) { lineEl.appendChild(document.createTextNode(w)); return; }
            const sp = document.createElement('span'); sp.style.display = 'inline-block'; sp.style.whiteSpace = 'pre'; sp.textContent = w;
            lineEl.appendChild(sp); pieces.push(sp);
          });
          if (!line) lineEl.textContent = ' ';
        }
        el.appendChild(lineEl);
      });
    }
    build(content, by);

    const h = {
      el,
      get text() { return current; },
      // Replace the words (for counters, live labels). Keeps the reveal mode.
      set(str) { if (str !== current) build(str, by); return h; },
      style(css) { Object.assign(el.style, css); return h; },
      at(x, y) { el.style.left = x + 'px'; el.style.top = y + 'px'; return h; },
      // p: 0..1 progress of the reveal. out: 0..1 progress of leaving.
      show(p, { style = 'rise', by: mode, stagger = 0.08, out = 0, ease: e = ease.out3 } = {}) {
        const want = mode || (style === 'mask' ? 'line' : style === 'type' ? 'char' : by);
        if (want !== by) build(current, want);
        const n = pieces.length || 1;
        // Stagger: each piece starts a little after the last, and all finish by p = 1.
        const stg = n > 1 ? Math.min(stagger, 0.75 / (n - 1)) : 0;
        const pieceLen = 1 - stg * (n - 1);
        pieces.forEach((pc, i) => {
          const local = clamp((p - i * stg) / pieceLen);
          const k = e(local);
          let tf = '', op = 1, flt = '';
          if (style === 'mask') { tf = `translateY(${(1 - k) * 108}%)`; }
          else if (style === 'rise') { tf = `translateY(${(1 - k) * 0.42}em)`; op = clamp(local * 1.6); }
          else if (style === 'blur') { flt = `blur(${(1 - k) * 14}px)`; op = clamp(local * 1.4); tf = `scale(${1.04 - 0.04 * k})`; }
          else if (style === 'type') { op = local > 0 ? 1 : 0; }
          else { op = k; }
          pc.style.transform = tf; pc.style.opacity = String(op); pc.style.filter = flt;
        });
        const o2 = clamp(out);
        el.style.opacity = String(1 - ease.io3(o2));
        el.style.translate = o2 > 0 ? `0 ${-ease.in2(o2) * 0.3}em` : '';
        el.dataset.vis = p > 0.02 && o2 < 0.98 ? '1' : '0';
        return h;
      },
      hide() { return h.show(0); },
      remove() { el.remove(); },
    };
    h.show(0);
    return h;
  };
}
