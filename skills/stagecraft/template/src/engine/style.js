// Page styles, injected once. The stage is 1920 x 1080 design pixels, scaled to fit the window.
export function injectStyle(theme) {
  const css = `
  *{box-sizing:border-box} html,body{margin:0;height:100%;background:${theme.frame};overflow:hidden;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
  html.sc-scroll,html.sc-scroll body{overflow-y:auto;height:auto} html.sc-scroll .sc-app{position:fixed;inset:0}
  .sc-app{position:fixed;inset:0;overflow:hidden;font-family:var(--text);user-select:none;-webkit-user-select:none;touch-action:pan-y}
  .sc-canvas{position:absolute;left:0;top:0;display:block}
  .sc-stage{position:absolute;left:0;top:0;transform-origin:0 0;overflow:hidden;contain:layout paint}
  .sc-nogl .sc-stage{background:${theme.night}}
  .sc-layer{position:absolute;inset:0;transform-origin:50% 50%;will-change:opacity,transform}
  .sc-text{font-kerning:normal;font-feature-settings:"kern","liga","calt"} .sc-text>span>span{will-change:transform,opacity}
  .sc-html{font-family:var(--text)}
  .sc-dropcap::first-letter{float:left;font-size:4.1em;line-height:.82;padding:.06em .08em 0 0;font-weight:600;color:${theme.accent}}
  .sc-hud{position:fixed;display:flex;justify-content:space-between;font:500 13px var(--mono);letter-spacing:.14em;text-transform:uppercase;pointer-events:none;transition:opacity .4s}
  .sc-bar{position:fixed;height:3px;background:${theme.accent};transform-origin:0 50%;opacity:.7;pointer-events:none}
  .sc-notes{position:fixed;left:16px;right:16px;bottom:16px;max-height:32vh;overflow:auto;padding:16px 20px;border-radius:10px;background:rgba(12,12,14,.92);color:#eee;font:16px/1.45 var(--text);z-index:10}
  .sc-notes b{font:600 12px var(--mono);letter-spacing:.12em;text-transform:uppercase;color:${theme.accent}} .sc-notes p{margin:.5em 0 0}
  .sc-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
  .sc-play{position:fixed;right:20px;top:20px;z-index:11;font:600 13px var(--mono);letter-spacing:.12em;text-transform:uppercase;padding:10px 16px;border-radius:999px;border:1px solid rgba(255,255,255,.3);background:rgba(10,10,12,.6);color:#fff;cursor:pointer}
  .sc-sound{position:fixed;right:18px;top:18px;z-index:11;display:flex;align-items:center;gap:8px;font:500 12px var(--mono);letter-spacing:.06em;padding:8px 13px 8px 11px;border-radius:999px;border:1px solid rgba(255,255,255,.22);background:rgba(10,10,12,.45);color:rgba(255,255,255,.8);cursor:pointer;opacity:.55;transition:opacity .3s,background .3s;backdrop-filter:blur(6px)}
  .sc-sound:hover,.sc-sound:focus-visible,.sc-sound:not([data-on]){opacity:1}.sc-sound:focus-visible{outline:2px solid #fff;outline-offset:2px}
  @media (prefers-reduced-motion: reduce){ .sc-text>span>span{transition:none!important} }`;
  const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
}
