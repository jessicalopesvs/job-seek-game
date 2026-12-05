// Minimal PixelLab API client (v1). Reads PIXELLAB_API_KEY from .env.local and
// never prints it. Used by tools/gen-art-stage1.mjs.
import { readFileSync } from 'node:fs';

function apiKey() {
  if (process.env.PIXELLAB_API_KEY) return process.env.PIXELLAB_API_KEY.trim();
  const env = readFileSync(new URL('../.env.local', import.meta.url), 'utf8');
  const line = env.split('\n').find((l) => l.startsWith('PIXELLAB_API_KEY='));
  if (!line) throw new Error('PIXELLAB_API_KEY missing from .env.local');
  return line.slice('PIXELLAB_API_KEY='.length).trim().replace(/^['"]|['"]$/g, '');
}

const BASE = 'https://api.pixellab.ai/v1';

async function call(method, path, body) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(`${BASE}${path}`, {
      method,
      headers: { Authorization: `Bearer ${apiKey()}`, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.status === 429 || res.status === 529) {
      await new Promise((r) => setTimeout(r, 3000 * (attempt + 1)));
      continue;
    }
    const text = await res.text();
    if (!res.ok) throw new Error(`${path}: HTTP ${res.status} ${text.slice(0, 300)}`);
    return JSON.parse(text);
  }
  throw new Error(`${path}: rate limited`);
}

export const balance = () => call('GET', '/balance');

/** Returns PNG bytes. */
export async function pixflux(params) {
  const r = await call('POST', '/generate-image-pixflux', params);
  return { png: Buffer.from(r.image.base64.replace(/^data:image\/png;base64,/, ''), 'base64'), usage: r.usage };
}

export async function bitforge(params) {
  const r = await call('POST', '/generate-image-bitforge', params);
  return { png: Buffer.from(r.image.base64.replace(/^data:image\/png;base64,/, ''), 'base64'), usage: r.usage };
}

export const b64 = (buf) => ({ type: 'base64', base64: buf.toString('base64') });

// --- v2 (async: jobs are polled) -------------------------------------------

const BASE2 = 'https://api.pixellab.ai/v2';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function v2(method, path, body, { raw = false } = {}) {
  for (let attempt = 0; attempt < 6; attempt++) {
    let res;
    try {
      res = await fetch(`${BASE2}${path}`, {
        method,
        headers: { Authorization: `Bearer ${apiKey()}`, 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch (e) { // network blip: retry, but never re-POST a generation (it could be charged twice)
      if (method !== 'GET') throw e;
      await sleep(4000 * (attempt + 1));
      continue;
    }
    if ([423, 429, 503, 529].includes(res.status)) { await sleep(5000 * (attempt + 1)); continue; }
    if (raw && res.ok) return Buffer.from(await res.arrayBuffer());
    const text = await res.text();
    if (!res.ok) throw new Error(`${path}: HTTP ${res.status} ${text.slice(0, 500)}`);
    return text ? JSON.parse(text) : {};
  }
  throw new Error(`${path}: still busy after retries`);
}

/** Polls a background job until it completes. Returns the job. */
export async function waitJob(id, { every = 6000, timeout = 15 * 60000 } = {}) {
  const start = Date.now();
  for (;;) {
    const job = await v2('GET', `/background-jobs/${id}`);
    if (job.status === 'completed') return job;
    if (job.status === 'failed') throw new Error(`job ${id} failed: ${JSON.stringify(job.last_response ?? job).slice(0, 400)}`);
    if (Date.now() - start > timeout) throw new Error(`job ${id} timed out`);
    await sleep(every);
  }
}

/** Base64 PNG out of whatever shape a result image arrives in. */
export function pngFrom(img) {
  const s = typeof img === 'string' ? img : img.base64 ?? img.data;
  return Buffer.from(String(s).replace(/^data:image\/png;base64,/, ''), 'base64');
}
