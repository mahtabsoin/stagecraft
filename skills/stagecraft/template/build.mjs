// Build: bundle the deck, its libraries, fonts and images into ONE self-contained HTML file.
// A bundler (esbuild) gathers every file the code imports and squashes them into one compact script.
// Then we inline that script and the fonts (as base64) into dist/index.html. No network needed to run it.
//
//   node build.mjs            -> dist/index.html
//   node build.mjs --dev      -> unminified, faster to debug
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';

const dev = process.argv.includes('--dev');
const require = createRequire(import.meta.url);

// Fonts to embed: [family, package, file stem, weights, italic weights]. Keep this list short; each face costs ~20-40 KB.
const FONTS = [
  ['Schibsted Grotesk', '@fontsource/schibsted-grotesk', 'schibsted-grotesk-latin', [400, 500, 700, 800], []],
  ['Newsreader', '@fontsource/newsreader', 'newsreader-latin', [400, 500], [400, 500]],
  ['JetBrains Mono', '@fontsource/jetbrains-mono', 'jetbrains-mono-latin', [500], []],
];

function fontFaces() {
  let css = '';
  for (const [family, pkg, stem, weights, italics] of FONTS) {
    const dir = require.resolve(pkg + '/package.json').replace(/package\.json$/, 'files/');
    const add = (w, style) => {
      const f = `${dir}${stem}-${w}-${style}.woff2`;
      if (!existsSync(f)) { console.warn('missing font', f); return; }
      css += `@font-face{font-family:'${family}';font-style:${style};font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${readFileSync(f).toString('base64')}) format('woff2')}\n`;
    };
    weights.forEach((w) => add(w, 'normal')); italics.forEach((w) => add(w, 'italic'));
  }
  return css;
}

const res = await build({
  entryPoints: ['src/main.js'], bundle: true, write: false, format: 'iife', target: 'es2020',
  minify: !dev, legalComments: 'inline',
  loader: { '.png': 'dataurl', '.jpg': 'dataurl', '.jpeg': 'dataurl', '.webp': 'dataurl', '.svg': 'dataurl', '.mp3': 'dataurl', '.m4a': 'dataurl' },
});
const js = res.outputFiles[0].text.replace(/<\/script>/g, '<\\/script>');
const title = (readFileSync('src/main.js', 'utf8').match(/title:\s*'([^']+)'/) || [, 'Stagecraft'])[1];
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${title}</title><style>${fontFaces()}</style></head><body>
<noscript>This presentation needs JavaScript.</noscript>
<script>${js}</script>
</body></html>`;
mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', html);
console.log(`dist/index.html  ${(html.length / 1024).toFixed(0)} KB`);
