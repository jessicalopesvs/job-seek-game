// Animates Stage 1's minions from their generated sprite (PixelLab v2
// animate-with-text-v3). Frames go to src/art/stage1/anim/<key>/frame_N.png;
// tools/process-art.py turns them into spritesheets.
// Usage: node tools/gen-minion-anims.mjs [key ...]
//        STAGE=stage2 node tools/gen-minion-anims.mjs [key ...]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pngFrom, v2, waitJob } from './pixellab.mjs';

const STAGE = process.env.STAGE ?? 'stage1';

const ANIMS = {};
ANIMS.stage1 = {
  child: [6, 'running fast, legs and arms swinging, a lively run cycle'],
  supervisor: [6, 'walking slowly with a stiff gait, a walk cycle'],
  deadline: [6, 'waddling forward on its little legs, bells shaking, a walk cycle'],
  exam: [4, 'floating and bobbing gently, paper corners flapping'],
  book: [4, 'flying, flapping its covers up and down like wings'],
  gull_raw: [4, 'flying, flapping its wings up and down, a flight cycle'], // scenery, not a minion
};
ANIMS.stage2 = {
  ghost: [6, 'walking forward at a relaxed pace, holding the tablet, a walk cycle'],
  scam: [6, 'walking forward with a sneaky swagger, coat swaying, waving the cash, a walk cycle'],
  autoReply: [4, 'stomping forward on its two short legs, body bobbing, a walk cycle'],
};
ANIMS.stage3 = {
  pandas: [4, 'walking forward on all fours, a waddling walk cycle'],
  numpy: [4, 'floating in place, the dots pulsing and the cube bobbing slightly'],
  overfitBot: [6, 'walking forward stiffly on its two legs, a walk cycle'],
  drone_techLead: [4, 'hovering in place, the four rotors spinning fast, body bobbing slightly'],
  jet_manager: [4, 'flying, a small flickering engine exhaust flame at the back, body still'],
};
export const MINION_ANIMS = ANIMS[STAGE];

const only = process.argv.slice(2);
const keys = only.length ? only : Object.keys(MINION_ANIMS);
await Promise.all(keys.map(async (key) => {
  const [frames, action] = MINION_ANIMS[key];
  const png = readFileSync(new URL(`../src/art/${STAGE}/raw/${key}.png`, import.meta.url));
  try {
    const r = await v2('POST', '/animate-with-text-v3', {
      first_frame: { type: 'base64', base64: `data:image/png;base64,${png.toString('base64')}` },
      action, frame_count: frames, no_background: true,
    });
    const job = await waitJob(r.background_job_id);
    const images = job.last_response?.images ?? [];
    const dir = new URL(`../src/art/${STAGE}/anim/${key}/`, import.meta.url);
    mkdirSync(dir, { recursive: true });
    images.forEach((img, i) => writeFileSync(new URL(`frame_${i}.png`, dir), pngFrom(img)));
    console.log(`ok   ${key}: ${images.length} frames`);
  } catch (e) {
    console.log(`FAIL ${key}: ${e.message.slice(0, 400)}`);
  }
}));
