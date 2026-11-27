#!/usr/bin/env node
// Stagecraft eval loop. Renders every beat of a built deck in a headless browser, measures it, and
// writes a report an agent (or a person) can act on.
//
//   node <skill>/scripts/eval.mjs dist/index.html [--out eval] [--quick]
//
// Writes: eval/report.md (read this first), eval/report.json, eval/contact.png (every settled frame),
// eval/squint.png (the same, blurred: hierarchy check), eval/frames/*.png.
// Exit code 1 if any error-level check fails.

import { createRequire } from 'node:module';
import { existsSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const file = resolve(args.find((a) => !a.startsWith('--')) || 'dist/index.html');
const outDir = resolve(args[args.indexOf('--out') + 1] && args.includes('--out') ? args[args.indexOf('--out') + 1] : 'eval');
const quick = args.includes('--quick');
if (!existsSync(file)) { console.error('No such file:', file, '\nBuild first: node build.mjs'); process.exit(2); }

// playwright-core is a dependency of the deck project, so resolve it from there.
const req = createRequire(join(process.cwd(), 'package.json'));
let chromium;
try { ({ chromium } = req('playwright-core')); } catch { console.error('Install playwright-core in the deck project: npm i -D playwright-core'); process.exit(2); }
const exe = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find((p) => p && existsSync(p));

// ---------- thresholds (see references/evals.md for the reasoning) ----------
const T = {
  minFont: 18, warnFont: 24, // design px at 1920 x 1080
  contrastLarge: 3, contrastSmall: 4.5, largeAt: 40,
  wordsWarn: 30, wordsReading: 170, // reading beats (hold >= 8s) may carry more
  safe: 56, // px margin
  calls: 150, tris: 2.5e6,
  beatDurMin: 0.4, beatDurMax: 4.5, holdMin: 2, transMax: 2.2, transitionKinds: 4,
};
const BANNED = ['revolutionary', 'revolutionize', 'seamless', 'seamlessly', 'leverage', 'cutting-edge', 'game-changing', 'game changer', 'unlock', 'delve', 'elevate', 'empower', 'synergy', 'next-gen', 'world-class', 'best-in-class', 'supercharge', 'harness the power', 'in today\'s fast-paced'];

const findings = []; // { level: 'error'|'warn', where, check, detail, fix }
const add = (level, where, check, detail, fix) => findings.push({ level, where, check, detail, fix });

rmSync(outDir, { recursive: true, force: true }); mkdirSync(join(outDir, 'frames'), { recursive: true });
const browser = await chromium.launch({ executablePath: exe, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
const consoleErrors = [];
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
page.on('pageerror', (e) => consoleErrors.push(String(e)));
await page.goto(pathToFileURL(file).href + '?headless');
await page.waitForFunction(() => window.__stagecraft && window.__stagecraft.ready, null, { timeout: 60000 }).catch(() => {});
const info = await page.evaluate(() => window.__stagecraft?.info());
if (!info) { console.error('Deck did not start. Console:', consoleErrors.join('\n')); await browser.close(); process.exit(1); }
if (!info.glOk) add('error', 'deck', 'webgl', 'WebGL failed to start in headless Chrome.', 'Check the console errors below; a shader may not compile.');

// ---------- static checks: timing, transitions, copy ----------
const kinds = new Set(info.scenes.map((s) => s.transition).filter(Boolean));
if (kinds.size > T.transitionKinds) add('warn', 'deck', 'transitions', `${kinds.size} different transitions (${[...kinds].join(', ')}).`, 'Pick one signature transition and use at most two or three others, on purpose.');
info.scenes.forEach((s, i) => {
  if (s.transitionDur > T.transMax) add('warn', s.id, 'transition length', `${s.transitionDur}s transition.`, `Keep transitions under ${T.transMax}s. Long transitions make the audience wait.`);
  s.beats.forEach((b, j) => {
    const where = `${s.id}/${j + 1}`;
    if (b.dur < T.beatDurMin) add('warn', where, 'beat timing', `Animates for ${b.dur}s.`, 'Under 0.4s reads as a glitch. Give the reveal room.');
    if (b.dur > T.beatDurMax) add('warn', where, 'beat timing', `Animates for ${b.dur}s.`, 'Over 4.5s of motion before the point lands loses the room. Shorten or split the beat.');
    if (b.hold < T.holdMin) add('warn', where, 'beat timing', `Holds for ${b.hold}s.`, 'In auto and video modes people need at least 2s to read a settled frame.');
    if (!b.notes || b.notes.trim().length < 8) add('warn', where, 'speaker notes', 'No speaker notes.', 'Write what the speaker says on this beat. It is the other half of the story.');
    lintCopy(b.notes || '', where + ' (notes)');
  });
});
function lintCopy(text, where) {
  if (/[\u2014\u2013]/.test(text)) add('error', where, 'em dash', `Dash found: "${text.match(/.{0,30}[\u2014\u2013].{0,30}/)?.[0]}"`, 'Rewrite without the dash: a full stop, a comma, or two sentences.');
  const low = text.toLowerCase();
  BANNED.forEach((w) => { if (new RegExp(`\\b${w.replace(/[-']/g, '.')}\\b`).test(low)) add('warn', where, 'stock phrase', `"${w}"`, 'Say the specific thing instead. What exactly changes, for whom, by how much?'); });
}

// ---------- render every beat ----------
const shots = [];
const snap = async (name) => { const p = join(outDir, 'frames', name + '.png'); await page.screenshot({ path: p }); return p; };
for (let i = 0; i < info.scenes.length; i++) {
  const s = info.scenes[i];
  if (i > 0 && !quick) { await page.evaluate(([i]) => window.__stagecraft.go(i, 0, 0, 0.5), [i]); await settle(); await snap(`${pad(i)}-${s.id}-transition`); const ins = await page.evaluate(() => window.__stagecraft.inspect()); if (ins.lumaStd != null && ins.lumaStd < 1.2) add('error', `${s.id} (transition)`, 'blank frame', 'The middle of the transition is a flat colour.', 'A transition should always show something from one side or the other.'); }
  for (let b = 0; b < s.beats.length; b++) {
    const beat = s.beats[b], where = `${s.id}/${b + 1}`;
    if (!quick) { await page.evaluate(([i, b, t]) => window.__stagecraft.go(i, b, t), [i, b, beat.dur * 0.45]); await settle(); await snap(`${pad(i)}-${s.id}-b${b + 1}-mid`); }
    const tSet = beat.dur + Math.min(1, beat.hold * 0.5);
    await page.evaluate(([i, b, t]) => window.__stagecraft.go(i, b, t), [i, b, tSet]); await settle();
    const path = await snap(`${pad(i)}-${s.id}-b${b + 1}`);
    const ins = await page.evaluate(() => window.__stagecraft.inspect());
    const stats = await page.evaluate(() => window.__stagecraft.stats());
    shots.push({ where, path, scene: s.id, beat: b + 1, ins, stats });
    checkFrame(where, ins, stats, beat);
    ins.texts.forEach((t) => lintCopy(t.text, where));
  }
}
function checkFrame(where, ins, stats, beat) {
  if (ins.lumaStd != null && ins.lumaStd < 1.2 && ins.texts.length === 0) add('error', where, 'blank frame', 'Nothing on screen once the beat settles.', 'Every beat must show its idea when it settles.');
  if (ins.texts.length === 0 && (ins.lumaStd ?? 99) < 6) add('warn', where, 'empty beat', 'No text and very little in the picture.', 'If the beat is a pure image, make the image carry the idea. Otherwise add the line.');
  const reading = beat.hold >= 8;
  if (ins.words > (reading ? T.wordsReading : T.wordsWarn)) add('warn', where, 'too many words', `${ins.words} words on screen.`, reading ? 'Even a reading beat should fit on a magazine page. Cut.' : 'Over 30 words and people read instead of listening. Move the rest to the notes, or split the beat.');
  ins.texts.forEach((t) => {
    const short = `"${t.text.replace(/\s+/g, ' ').slice(0, 40)}"`;
    if (t.font < T.minFont) add('error', where, 'text too small', `${short} is ${t.font}px.`, `Nothing under ${T.minFont}px at 1080p. On a projector it is unreadable.`);
    else if (t.font < T.warnFont && t.words > 6) add('warn', where, 'small body text', `${short} is ${t.font}px with ${t.words} words.`, 'Small sizes are for labels. Sentences want 24px or more.');
    if (t.contrast != null) {
      const need = t.font >= T.largeAt ? T.contrastLarge : T.contrastSmall;
      if (t.contrast < need) add(t.contrast < need * 0.7 ? 'error' : 'warn', where, 'low contrast', `${short} has contrast ${t.contrast}:1, needs ${need}:1.`, 'Darken or calm the background behind it, move the text, or change its colour.');
    }
    const b = t.box;
    if (b.x < 0 || b.y < 0 || b.x + b.w > 1920 || b.y + b.h > 1080) add('error', where, 'off stage', `${short} runs off the edge (${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.w)}x${Math.round(b.h)}).`, 'Pull it in, or shorten it.');
    else if (b.x < T.safe || b.y < T.safe * 0.6 || b.x + b.w > 1920 - T.safe || b.y + b.h > 1080 - T.safe * 0.6) add('warn', where, 'outside safe area', `${short} sits within ${T.safe}px of the edge.`, 'Projectors and video players crop edges. Keep text inside the margin.');
  });
  for (let a = 0; a < ins.texts.length; a++) for (let c = a + 1; c < ins.texts.length; c++) {
    const A = ins.texts[a].box, B = ins.texts[c].box;
    const ox = Math.min(A.x + A.w, B.x + B.w) - Math.max(A.x, B.x), oy = Math.min(A.y + A.h, B.y + B.h) - Math.max(A.y, B.y);
    if (ox > 8 && oy > 8 && ox * oy > 0.08 * Math.min(A.w * A.h, B.w * B.h)) add('warn', where, 'text overlap', `"${ins.texts[a].text.slice(0, 24)}" overlaps "${ins.texts[c].text.slice(0, 24)}".`, 'Give each piece of text its own space.');
  }
  if (stats && stats.calls > T.calls) add('warn', where, 'draw calls', `${stats.calls} draw calls.`, 'Use instancing or merge geometry. Over 150 calls will stutter on laptops.');
  if (stats && stats.triangles > T.tris) add('warn', where, 'triangles', `${(stats.triangles / 1e6).toFixed(1)}M triangles.`, 'Lower the mesh resolution; distant detail is invisible anyway.');
}
async function settle() { await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); }
function pad(n) { return String(n + 1).padStart(2, '0'); }

// ---------- sound: render the score offline and listen with numbers ----------
let sound = null;
if (info.score && !quick) {
  sound = await page.evaluate(() => window.__stagecraft.soundtrack()).catch((e) => ({ error: String(e) }));
  if (sound?.error) add('error', 'sound', 'score failed', sound.error.slice(0, 200), 'The score threw while rendering. Check engine/score.js and the scene cues.');
  else if (sound) {
    if (sound.peakDb > -1) add('error', 'sound', 'clipping', `Peak ${sound.peakDb} dBFS.`, 'Lower deck.score.volume or the pad and bed levels.');
    if (sound.rmsDb > -14) add('warn', 'sound', 'too loud', `Average ${sound.rmsDb} dBFS.`, 'A score sits under the story. Aim for about -24 to -18 dBFS.');
    if (sound.rmsDb < -34) add('warn', 'sound', 'too quiet', `Average ${sound.rmsDb} dBFS.`, 'Raise deck.score.volume, or pad levels in the cues.');
    if (sound.longestSilence > 3) add('warn', 'sound', 'dead air', `${sound.longestSilence}s of near silence.`, 'Give that scene a bed (amb) or pad so the room never drops out.');
  }
}
consoleErrors.forEach((e) => add('error', 'console', 'console error', e.slice(0, 300), 'Fix the error before judging anything else.'));

// ---------- contact sheet and squint test ----------
const flagged = new Set(findings.filter((f) => f.where.includes('/')).map((f) => f.where.split(' ')[0]));
const tiles = shots.map((s) => `<figure><img src="${pathToFileURL(s.path).href}"><figcaption ${flagged.has(s.where) ? 'class=bad' : ''}>${s.where}</figcaption></figure>`).join('');
const sheet = (blur) => `<html><body style="margin:0;background:#111;padding:24px;font:600 14px monospace;color:#bbb"><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px;${blur ? 'filter:blur(6px) grayscale(1)' : ''}">${tiles}</div>
  <style>figure{margin:0} img{width:100%;display:block;border-radius:3px} figcaption{padding:6px 2px} .bad{color:#ff6a3d}</style></body></html>`;
const cpage = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
for (const [name, blur] of [['contact', false], ['squint', true]]) {
  writeFileSync(join(outDir, name + '.html'), sheet(blur));
  await cpage.goto(pathToFileURL(join(outDir, name + '.html')).href); await cpage.waitForTimeout(300);
  await cpage.screenshot({ path: join(outDir, name + '.png'), fullPage: true });
}
await browser.close();

// ---------- report ----------
const errors = findings.filter((f) => f.level === 'error'), warns = findings.filter((f) => f.level === 'warn');
const score = Math.max(0, 100 - errors.length * 15 - warns.length * 4);
const report = { file, title: info.title, scenes: info.scenes.length, beats: shots.length, durationSeconds: +info.total.toFixed(1), score, pass: errors.length === 0, errors: errors.length, warnings: warns.length, sound, findings, frames: shots.map(({ where, path, ins, stats }) => ({ where, path, words: ins.words, lumaStd: ins.lumaStd, texts: ins.texts, stats })) };
writeFileSync(join(outDir, 'report.json'), JSON.stringify(report, null, 2));
const md = [`# Stagecraft eval: ${info.title}`, '',
  `**${report.pass ? 'PASS' : 'FAIL'}** · score ${score}/100 · ${errors.length} errors · ${warns.length} warnings · ${info.scenes.length} scenes · ${shots.length} beats · ${report.durationSeconds}s in auto mode`, '',
  ...(sound && !sound.error ? [`Sound: peak ${sound.peakDb} dBFS · average ${sound.rmsDb} dBFS · quietest second ${sound.quietestSecDb} dBFS · longest silence ${sound.longestSilence}s`, ''] : []),
  '## Measured findings', '',
  findings.length ? '| Level | Where | Check | What | Fix |\n|---|---|---|---|---|\n' + findings.map((f) => `| ${f.level} | ${f.where} | ${f.check} | ${f.detail.replace(/\|/g, '/')} | ${f.fix} |`).join('\n') : 'None.', '',
  '## Now look', '',
  'Numbers cannot judge taste. Open `contact.png` and `squint.png` and answer the rubric in references/evals.md, scene by scene. Write the answers to `eval/critique.md`, then fix the worst three things and run the eval again.', '',
  '- Squint test: in `squint.png`, can you still tell what each frame is about? The biggest, brightest thing should be the point.',
  '- Rhythm: scrolling the contact sheet, do light and dark, busy and calm, alternate? Five similar frames in a row is a flat stretch.',
  '- One idea per frame: say each frame\'s idea in five words. If you cannot, the frame is doing two jobs.',
  '- Generic tells: purple-blue gradients, glass cards, three equal boxes, centred everything, stock phrases.', '',
  `Frames: \`${join(outDir, 'frames')}\``,
].join('\n');
writeFileSync(join(outDir, 'report.md'), md);
console.log(md.split('\n').slice(0, 3).join('\n'));
console.log(`\nReport: ${join(outDir, 'report.md')}\nContact sheet: ${join(outDir, 'contact.png')}`);
process.exit(errors.length ? 1 : 0);
