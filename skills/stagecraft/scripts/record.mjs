#!/usr/bin/env node
// Export a deck as an MP4 (LinkedIn, X, YouTube, email). Because every scene is a function of time,
// we can step the clock frame by frame in a headless browser and hand each frame to ffmpeg.
//
//   node <skill>/scripts/record.mjs dist/index.html [--out deck.mp4] [--fps 30] [--from 0] [--to 40] [--size 1920x1080] [--audio track.mp3 | --silent]
//
// Needs ffmpeg on PATH. Rendering runs on the CPU in headless Chrome, so expect a few frames per second:
// a 2-minute deck at 30 fps is 3,600 frames. Use --fps 24 or --to for a quick draft.
import { createRequire } from 'node:module';
import { existsSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const file = resolve(args.find((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--'))) || 'dist/index.html');
const out = resolve(opt('--out', 'deck.mp4'));
const fps = +opt('--fps', 30);
const [w, h] = opt('--size', '1920x1080').split('x').map(Number);
const req = createRequire(join(process.cwd(), 'package.json'));
const { chromium } = req('playwright-core');
const exe = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find((p) => p && existsSync(p));

const browser = await chromium.launch({ executablePath: exe, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(file).href + '?headless&mode=auto');
await page.waitForFunction(() => window.__stagecraft && window.__stagecraft.ready, null, { timeout: 60000 });
const info = await page.evaluate(() => window.__stagecraft.info());
const from = +opt('--from', 0), to = Math.min(+opt('--to', info.total), info.total);
const frames = Math.ceil((to - from) * fps);
console.log(`${info.title}: ${frames} frames, ${(to - from).toFixed(1)}s at ${fps} fps -> ${out}`);

// Sound: --audio file.mp3 uses your track (offset to match --from). Otherwise the deck's own score is
// rendered offline, frame-exact with the picture. --silent for none.
let track = opt('--audio', null), trackOffset = from;
if (!track && info.score && !args.includes('--silent')) {
  process.stdout.write('Rendering the score... ');
  const st = await page.evaluate(([f, t]) => window.__stagecraft.soundtrack(f, t), [from, to]);
  const parts = []; for (let k = 0; k < st.chunks; k++) parts.push(Buffer.from(await page.evaluate((k) => window.__stagecraft.soundtrackChunk(k), k), 'base64'));
  const pcm = Buffer.concat(parts), h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8); h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22);
  h.writeUInt32LE(st.sampleRate, 24); h.writeUInt32LE(st.sampleRate * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  track = join(tmpdir(), `stagecraft-score-${process.pid}.wav`); writeFileSync(track, Buffer.concat([h, pcm])); trackOffset = 0;
  console.log(`peak ${st.peakDb} dBFS, average ${st.rmsDb} dBFS`);
}
const audioIn = track ? ['-ss', String(trackOffset), '-i', resolve(track)] : [];
const audioOut = track ? ['-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '192k', '-shortest'] : [];
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', ...audioIn, ...audioOut,
  '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
const t0 = Date.now();
for (let f = 0; f < frames; f++) {
  await page.evaluate((T) => window.__stagecraft.at(T), from + f / fps);
  const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
  if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  if (f % fps === 0) process.stdout.write(`\r${((f / frames) * 100).toFixed(0)}%  ${(f / ((Date.now() - t0) / 1000)).toFixed(1)} fps   `);
}
ff.stdin.end();
await new Promise((r) => ff.on('close', r));
await browser.close();
console.log(`\nDone: ${out}.${track ? '' : ' No sound.'}`);
