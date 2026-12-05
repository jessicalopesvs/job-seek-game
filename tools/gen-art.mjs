// Generates a stage's art with the PixelLab API from a manifest
// (tools/art-stage1.json). Raw images go to src/art/<stage>/raw/; run
// tools/process-art.py afterwards to make the game-ready files.
// Usage: node tools/gen-art.mjs stage1 [key ...]   (keys = regenerate only those)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pixflux } from './pixellab.mjs';

const stage = process.argv[2] ?? 'stage1';
const only = new Set(process.argv.slice(3));
const manifest = JSON.parse(readFileSync(new URL(`./art-${stage}.json`, import.meta.url), 'utf8'));
const outDir = new URL(`../src/art/${stage}/raw/`, import.meta.url);
mkdirSync(outDir, { recursive: true });

const todo = manifest.assets.filter((a) => (only.size ? only.has(a.key) : !existsSync(new URL(`${a.key}.png`, outDir))));
let used = 0;
const run = async (a) => {
  const params = {
    description: `${a.prompt}, ${manifest.style}`,
    image_size: { width: a.w, height: a.h },
    no_background: !a.bg && !a.tile,
    outline: a.bg ? 'selective outline' : a.tile ? 'lineless' : 'single color black outline',
    shading: a.bg ? 'medium shading' : 'basic shading',
    detail: a.bg ? 'highly detailed' : 'medium detail',
    view: 'side',
    ...(a.bg || a.tile ? {} : { direction: 'east' }),
    ...(a.seed !== undefined ? { seed: a.seed } : {}),
  };
  try {
    const { png, usage } = await pixflux(params);
    writeFileSync(new URL(`${a.key}.png`, outDir), png);
    used += usage?.generations ?? 0;
    console.log(`ok   ${a.key}`);
  } catch (e) {
    console.log(`FAIL ${a.key}: ${e.message}`);
  }
};
// A few at a time, to stay polite to the API.
for (let i = 0; i < todo.length; i += 4) await Promise.all(todo.slice(i, i + 4).map(run));
console.log(`${todo.length} requested, ${used} generations used`);
