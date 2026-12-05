// Creates the new Jessica as a PixelLab character (v2) and animates her, one
// step at a time; progress is kept in src/art/Jessica2/state.json so a rerun
// resumes. Then downloads the export to src/art/Jessica2/.
// Usage: node tools/gen-jessica.mjs create | animate [name ...] | status | download
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { v2, waitJob } from './pixellab.mjs';

// JESSICA_DIR picks the working folder (Jessica3 = the 52 px canvas, to the game's scale).
const DIR = new URL(`../src/art/${process.env.JESSICA_DIR ?? 'Jessica2'}/`, import.meta.url);
mkdirSync(DIR, { recursive: true });
const STATE = new URL('state.json', DIR);
const state = existsSync(STATE) ? JSON.parse(readFileSync(STATE, 'utf8')) : { animations: {} };
const save = () => writeFileSync(STATE, JSON.stringify(state, null, 2));

export const DESCRIPTION = 'a young woman with long curly dark brown hair, round glasses, a puffy cozy puffer jacket, '
  + 'blue jeans and white trainers, cheerful determined face, cozy pixel art game style, warm soft palette, gentle shading';

// Same names as the old export; frame counts rounded to even (v3 takes 4-16, even).
export const ANIMATIONS = {
  idle: [4, 'standing still, breathing gently, idle'],
  run: [6, 'running forward, full run cycle'],
  jump: [10, 'jumping: crouch, take off, rise, peak, fall, land'],
  crouch: [6, 'crouching down from standing and staying low'],
  crouch_walk: [6, 'walking forward while crouching low'],
  crouch_shoot: [6, 'crouching low and pointing one arm straight forward, firing'],
  dash: [6, 'a quick forward dash, body leaning forward, motion'],
  hit: [6, 'getting hurt, flinching backward'],
  death: [8, 'collapsing exhausted, falling to the ground and lying down'],
  shoot_horizontal: [6, 'standing and pointing one arm straight forward, firing'],
  shoot_run: [8, 'running forward while pointing one arm straight forward'],
  shoot_up: [6, 'standing and pointing one arm diagonally up forward, firing'],
  shoot_down: [6, 'in mid-air pointing one arm diagonally down forward, firing'],
  // An idle when she's left standing (and her move at the party): Brazilian funk.
  dance_funk: [8, 'dancing Brazilian funk: knees bent, bouncing and swinging her hips side to side to the beat, arms swinging loose, a playful confident passinho, staying in place'],
  // The same, facing the camera (DIRECTION=south): what the game uses.
  dance_funk_front: [8, 'dancing Brazilian funk facing the viewer: knees bent and apart, bouncing to the beat and swinging her hips from side to side, arms up and swaying, a playful confident passinho, staying in place'],
};

const cmd = process.argv[2];
if (cmd === 'create') {
  const r = await v2('POST', '/create-character-v3', {
    description: DESCRIPTION, image_size: { width: Number(process.env.JESSICA_SIZE ?? 68), height: Number(process.env.JESSICA_SIZE ?? 68) }, view: 'side',
    no_background: true, outline: 'single color black outline', name: 'Jessica cozy',
  });
  state.character_id = r.character_id;
  save();
  console.log('character', r.character_id, 'usage', JSON.stringify(r.usage));
  await waitJob(r.background_job_id);
  console.log('created');
} else if (cmd === 'animate') {
  const names = process.argv.slice(3).length ? process.argv.slice(3) : Object.keys(ANIMATIONS);
  await Promise.all(names.map(async (name) => {
    const [frames, action] = ANIMATIONS[name];
    try {
      const r = await v2('POST', '/animate-character', {
        character_id: state.character_id, animation_name: name, mode: 'v3',
        action_description: action, frame_count: frames, directions: [process.env.DIRECTION ?? 'east'],
      });
      state.animations[name] = { group: r.animation_group_id, jobs: r.background_job_ids };
      save();
      for (const j of r.background_job_ids ?? []) await waitJob(j);
      console.log('ok  ', name);
    } catch (e) {
      console.log('FAIL', name, e.message.slice(0, 300));
    }
  }));
} else if (cmd === 'wait') {
  for (const [name, a] of Object.entries(state.animations)) {
    for (const j of a.jobs ?? []) {
      try { await waitJob(j); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, e.message.slice(0, 200)); }
    }
  }
} else if (cmd === 'status') {
  console.log(JSON.stringify(await v2('GET', `/characters/${state.character_id}`), null, 1).slice(0, 3000));
} else if (cmd === 'download') {
  const zip = await v2('GET', `/characters/${state.character_id}/zip`, null, { raw: true });
  writeFileSync(new URL('export.zip', DIR), zip);
  console.log('zip bytes', zip.length);
}
