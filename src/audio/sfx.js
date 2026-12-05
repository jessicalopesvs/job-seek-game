// Short sound effects, preloaded through Phaser (they're small; the music and
// ambience stream in music.js). All from Epidemic Sound; the long .wav files
// were converted to .m4a, and the 4-shot file was cut to a single shot.
import shotUrl from './shot-one (from ES_Guns, Suppressed, Pistol x4).m4a?url';
import jumpUrl from './jump (ES_Footsteps, Land, Jump).m4a?url';
import coinUrl from './ES_Objects, Coin, Coins, Ting, Digital, Cluster, Money - Epidemic Sound.mp3?url';
import notifyUrl from './ES_Games, Video, Menu UI, Notification 02 - Epidemic Sound.mp3?url';
import clickUrl from './ES_User Interface, Click, UI Buttons, Press, Menu - Epidemic Sound.mp3?url';
import bellUrl from './ES_User Interface, Misc, Pings, Tings, Bell, Desk, Tings - Epidemic Sound.mp3?url';
import airplaneUrl from './airplane.m4a?url';
import bugUrl from './flyingbug.m4a?url';
import dashUrl from './ES_Swooshes, Swish, Stick, Fast Swipe Through Air 02 - Epidemic Sound.mp3?url';
import hurtUrl from './ooff ES_Rubber, Impact, Balloon, Hit, Thud 01 - Epidemic Sound.mp3?url';
import bossIntroUrl from './bossapears-ES_Musical, Stinger, Cartoon, Dramatic, Big Hit, Horns, Open Hi Hat - Epidemic Sound.mp3?url';
import approvedUrl from './reach end stages -ES_Musical, Synthesized, Victory Musical Snippet, Positive, 8Bit, Retro, Video Game 02 - Epidemic Sound.mp3?url';
import hitUrl from './enemyhit - ES_Windows, Knock, Hand, Finger Taps, Glass Pane, Small, Single - Epidemic Sound.mp3?url';
import telegraphUrl from './telegraph — short rising warning beep, attack incomingES_Scifi, Alarm, Alerts 03 - Epidemic Sound.mp3?url';
import offerUrl from './offer-ES_Musical, Sample, Victory, Achievement, Positive, Orchestra, Video Game 01 - Epidemic Sound.mp3?url';
import spamBlockUrl from './spam_block-ES_Cartoon, Impact, Thud, Anvil Hit, Goofy, Meme Redesign - Epidemic Sound.mp3?url';
import mailPingUrl from './mail_ping-ES_User Interface, Alert, Notification, Email, Get 01 - Epidemic Sound.mp3?url';
import appliedUrl from './applied - ES_User Interface, Alert, Notifications, Notification, Vintage, Sent - Epidemic Sound.mp3?url';
import uiBackUrl from './ui_back - ES_User Interface, Click, UI Buttons, Select, Previous - Epidemic Sound.mp3?url';
import fallUrl from './falling-ES_Games, Video, Retro, 8 Bit, Fall Tone 03 - Epidemic Sound.mp3?url';
import burnoutUrl from './burnedout.m4a?url'; // from the Epidemic "Frustrated, Angry, Grunts" .wav (kept as the source)
import seagullUrl from './seagull sound.mp3?url';
import kid1Url from './kids1-uva.MP3?url';
import kid2Url from './kids2-balbuciando.MP3?url';
import kid3Url from './kids3-cachorrolate.MP3?url';
import { Settings } from '../state/Settings.js';

/**
 * key -> [url, base volume]. Keys are loaded as `sfx_<key>`. The url may be a
 * list: each file loads as `sfx_<key>_<i>` and every play picks one at random.
 */
export const SFX = Object.freeze({
  shot: [shotUrl, 0.3],        // every shot she fires
  jump: [jumpUrl, 0.6],        // she jumps
  coin: [coinUrl, 0.45],       // a KN picked up
  notify: [notifyUrl, 0.7],    // a text from home; the interview invitation
  click: [clickUrl, 1],        // menus: move (higher) and choose (lower); a quiet 0.12 s file, so full
  bell: [bellUrl, 0.55],       // APPROVED; IMPRESSED
  airplane: [airplaneUrl, 0.5], // the paper plane takes off
  bug: [bugUrl, 0.35],         // the numpy cubes buzzing (a loop, by distance)
  dash: [dashUrl, 0.6],        // the dash
  hurt: [hurtUrl, 0.8],        // she loses Motivation
  bossIntro: [bossIntroUrl, 0.7], // a boss's name card
  approved: [approvedUrl, 1],   // APPROVED: a stage cleared
  hit: [hitUrl, 0.6],          // a shot lands on a minion (lower and louder on a boss)
  telegraph: [telegraphUrl, 0.35], // a boss attack winding up (the red flash)
  offer: [offerUrl, 1],      // "We'd like to offer you the job!"
  spamBlock: [spamBlockUrl, 0.5], // a shot stops on the Spam filter or the ATS wall
  mailPing: [mailPingUrl, 0.45],  // the inbox answers with rejections
  applied: [appliedUrl, 0.35],    // an APPLY lands on the job board: an application sent
  uiBack: [uiBackUrl, 0.8],       // menus: back / cancel
  fall: [fallUrl, 0.6],           // she falls into a pit
  burnout: [burnoutUrl, 1.6],     // Motivation hits zero: BURNED OUT (louder: it was lost under the music)
  seagull: [seagullUrl, 0.35],    // gulls crossing the sky (now and then, not every flock)
  kid: [[kid1Url, kid2Url, kid3Url], 1.4], // children: one of the three, shuffled (louder: lost under the music)
});

// The last time each effect played (ms), for `gap`: sounds that can fire many
// times a second (hits, applications) play at most once per gap.
const last = new Map();

/** Queues every effect in a scene's loader (PreloadScene). */
export function loadSfx(scene) {
  for (const [key, [url]] of Object.entries(SFX)) {
    if (Array.isArray(url)) url.forEach((u, i) => scene.load.audio(`sfx_${key}_${i}`, u));
    else scene.load.audio(`sfx_${key}`, url);
  }
}

// Variants are dealt from a shuffled bag, so each one plays before any repeats
// (plain Math.random could give the same file several times in a row).
const bags = new Map();

/** The cache key to play: the next variant from its bag, or the only one. */
function pickKey(key) {
  const url = SFX[key][0];
  if (!Array.isArray(url)) return `sfx_${key}`;
  let bag = bags.get(key);
  if (!bag?.length) {
    bag = url.map((_, i) => i);
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    bags.set(key, bag);
  }
  return `sfx_${key}_${bag.pop()}`;
}

/** Plays an effect once at its base volume x the Sound setting. Safe if missing or muted. */
export function playSfx(scene, key, { volume = 1, rate = 1, gap = 0 } = {}) {
  const s = SFX[key];
  if (!s || !scene?.sound) return null;
  if (gap) {
    const now = performance.now();
    if (now - (last.get(key) ?? -Infinity) < gap) return null;
    last.set(key, now);
  }
  const cacheKey = pickKey(key);
  if (!scene.cache.audio.exists(cacheKey)) return null;
  const v = s[1] * volume * Settings.get('sfxVolume');
  if (v <= 0) return null;
  return scene.sound.play(cacheKey, { volume: v, rate });
}

/** A looping effect whose volume is set every frame (0..1 before the Sound setting). */
export function loopSfx(scene, key) {
  const s = SFX[key];
  if (!s || !scene.cache.audio.exists(`sfx_${key}`)) return null;
  const sound = scene.sound.add(`sfx_${key}`, { loop: true, volume: 0 });
  sound.play();
  scene.events.once('shutdown', () => sound.destroy());
  return {
    set: (level) => sound.setVolume(Math.max(0, Math.min(1, level)) * s[1] * Settings.get('sfxVolume')),
  };
}
