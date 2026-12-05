// Music and ambience, streamed with plain <audio> elements rather than
// Phaser's sound manager. Phaser's Web Audio decodes a whole file into
// memory: a 3-minute track would take tens of MB. Streaming keeps it small.
// Short effects are in sfx.js (Phaser, preloaded).
//
// Browsers block sound until the player clicks or presses a key, so the first
// play may fail; the first gesture retries it.
//
// All tracks are from Epidemic Sound (licence through the author's
// subscription); the credits list them (docs/sound-list.md).
import menuTheme from './Menu - ES_Pagan Rituals - Roy Edwin Williams.mp3?url';
import stage1Theme from './StageOne-ES_The Fiddle Tamer - Roy Edwin Williams.mp3?url';
import stage2Theme from './StageTwo-ES_Seashore - Adriel Fair.mp3?url';
import stage3Theme from './Stage 3 - ES_Hill Walk - Rune Dale.mp3?url';
import endingTheme from './Final celebration - ES_Toma - Sonido Mundial.mp3?url';
import landingTheme from './Harp and Bodhrán.mp3?url';
import streetAmb from './ES_Ambience, Urban, Ambience, People, Shops, Little Traffic, Conversations, Oxford Circus, UK 03 (AmbiX B) - Epidemic Sound.mp3?url';
import rainAmb from './ES_Rain, General, Light Rain, Rainfall 01 - Epidemic Sound.mp3?url';
import windAmb from './ES_Wind, Designed, Cold Wind - Epidemic Sound.mp3?url';
import { Settings } from '../state/Settings.js';

// The tracks sit under the effects: the Music setting is scaled by this
// (playtest: the music drowned the children and the gulls).
const MUSIC_GAIN = 0.6;
const musicLevel = () => Settings.get('musicVolume') * MUSIC_GAIN;

const TRACKS = Object.freeze({
  menu: menuTheme,       // title, settings, controls, credits
  stage1: stage1Theme,   // Dublin in the rain (the thesis defence too)
  stage2: stage2Theme,   // inside the laptop (the inbox too)
  stage3: stage3Theme,   // the IDE (the interview flight too)
  landing: landingTheme, // bringing the CV in to land
  ending: endingTheme,   // the celebration
});

// Ambience loops, quiet under the music; several can play at once.
const AMBIENCE = Object.freeze({
  street: { url: streetAmb, level: 0.35 }, // Stage 1: people, shops, a little traffic
  rain: { url: rainAmb, level: 0.5 },      // Stage 1 outdoors
  wind: { url: windAmb, level: 0.45 },     // the flight and the landing
});

/**
 * Fades `a` to `to` over `ms`, then calls `done`. Timers, not
 * requestAnimationFrame: browsers hold rAF back while the window is hidden or
 * covered, so a fade-out never finished and the old track went on playing under
 * the new one (the menu music mixed with a stage's). `done` is guaranteed too.
 */
function fade(a, to, ms, done) {
  const from = a.volume;
  const start = performance.now();
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    clearInterval(timer);
    a.volume = to;
    done?.();
  };
  const timer = setInterval(() => {
    const t = Math.min(1, (performance.now() - start) / ms);
    a.volume = from + (to - from) * t;
    if (t >= 1) finish();
  }, 30);
  setTimeout(finish, ms + 100); // hard stop, whatever happens to the interval
}

/** Stops `a` for good: fades it out and pauses it, and pauses it again if a late play() starts it. */
function retire(a, ms) {
  a.dataset.retired = '1';
  a.addEventListener('playing', () => a.pause()); // a play() that resolved after the switch
  fade(a, 0, ms, () => a.pause());
}

class MusicPlayer {
  constructor() {
    this.audio = null;
    this.key = null;

    Settings.on('changed', (key) => {
      if (key === 'musicVolume' && this.audio) this.audio.volume = musicLevel();
    });
    // Silent in a background tab, back where it was on return.
    document.addEventListener('visibilitychange', () => {
      if (!this.audio) return;
      if (document.hidden) this.audio.pause();
      else this.tryPlay();
    });
    const retry = () => { if (this.audio?.paused && !document.hidden) this.tryPlay(); };
    window.addEventListener('pointerdown', retry);
    window.addEventListener('keydown', retry);
  }

  /**
   * Starts a track looping from the top, unless it is already the one playing.
   * `restart`: from the top even then (a stage starting over after a burnout).
   */
  play(key, { restart = false } = {}) {
    if (!TRACKS[key] || (this.key === key && !restart)) return;
    this.stop();
    this.rate = 1;
    const a = new Audio(TRACKS[key]);
    a.preservesPitch = true; // faster, not higher (the boss fights speed the stage's track up)
    a.loop = true; // straight back to the start when it ends
    a.volume = musicLevel();
    this.audio = a;
    this.key = key;
    this.tryPlay();
  }

  /**
   * Speeds the current track up (or back down) over `ms`: the boss fights play
   * their stage's track faster at each stage of the fight instead of a track
   * of their own. 1 = normal.
   */
  setRate(rate, ms = 800) {
    const a = this.audio;
    if (!a || this.rate === rate) return;
    this.rate = rate;
    const from = a.playbackRate;
    const start = performance.now();
    const timer = setInterval(() => {
      const t = Math.min(1, (performance.now() - start) / ms);
      if (this.audio === a) a.playbackRate = from + (rate - from) * t;
      if (t >= 1) clearInterval(timer);
    }, 30);
  }

  /**
   * Lowers the music to `amount` (0-1) for `holdMs`, then brings it back: the
   * jingles (APPROVED, the offer) are mastered much quieter than the tracks and
   * vanished under them.
   */
  duck(amount, holdMs) {
    const a = this.audio;
    if (!a) return;
    clearTimeout(this.duckTimer);
    fade(a, musicLevel() * amount, 150);
    this.duckTimer = setTimeout(() => {
      if (this.audio === a) fade(a, musicLevel(), 800);
    }, holdMs);
  }

  /**
   * Burned out: the track slows down and drops back under her groan, and
   * stays that way until the next track (a retry starts it over at normal
   * speed and volume).
   */
  sag(rate = 0.65, amount = 0.35) {
    const a = this.audio;
    if (!a) return;
    clearTimeout(this.duckTimer);
    this.setRate(rate, 900);
    fade(a, musicLevel() * amount, 400);
  }

  tryPlay() {
    this.audio?.play().catch(() => {}); // blocked until the first gesture: retried then
  }

  /** Fades the current track out and forgets it (for good: see retire). */
  stop(ms = 600) {
    const a = this.audio;
    this.audio = null;
    this.key = null;
    if (a) retire(a, ms);
  }
}

/** Ambience loops at the Sound volume: play(['street', 'rain']) keeps those, fades the rest. */
class AmbiencePlayer {
  constructor() {
    this.loops = new Map(); // key -> { audio, duck }
    Settings.on('changed', (key) => { if (key === 'sfxVolume') this.loops.forEach((l, k) => this.apply(k)); });
    document.addEventListener('visibilitychange', () => {
      this.loops.forEach(({ audio }) => (document.hidden ? audio.pause() : audio.play().catch(() => {})));
    });
    const retry = () => this.loops.forEach(({ audio }) => { if (audio.paused && !document.hidden) audio.play().catch(() => {}); });
    window.addEventListener('pointerdown', retry);
    window.addEventListener('keydown', retry);
  }

  target(key) {
    const l = this.loops.get(key);
    return AMBIENCE[key].level * (l?.duck ?? 1) * Settings.get('sfxVolume');
  }

  apply(key) {
    const l = this.loops.get(key);
    if (l) l.audio.volume = this.target(key);
  }

  play(keys = []) {
    for (const k of [...this.loops.keys()]) if (!keys.includes(k)) this.stopOne(k);
    for (const k of keys) {
      if (this.loops.has(k) || !AMBIENCE[k]) continue;
      const audio = new Audio(AMBIENCE[k].url);
      audio.loop = true;
      audio.volume = 0;
      this.loops.set(k, { audio, duck: 1 });
      audio.play().catch(() => {});
      fade(audio, this.target(k), 800);
    }
  }

  /** Quieter for a while (the rain heard from inside the hall). 1 = full. */
  duck(key, amount) {
    const l = this.loops.get(key);
    if (!l || l.duck === amount) return;
    l.duck = amount;
    fade(l.audio, this.target(key), 400);
  }

  stopOne(key, ms = 600) {
    const l = this.loops.get(key);
    if (!l) return;
    this.loops.delete(key);
    retire(l.audio, ms);
  }

  stop() { this.play([]); }
}

export const Music = new MusicPlayer();
export const Ambience = new AmbiencePlayer();
