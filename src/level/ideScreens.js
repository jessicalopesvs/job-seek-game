// Stage 3's IDE windows come alive: the background panel (bg_editor_panel,
// tools/process-art-stage3.py) leaves their content areas empty, and this
// types code into them as she runs (Python, SQL, Java, with syntax colours
// and the output), and keeps a data dashboard moving (KPIs counting, bars
// growing, a line chart drawing itself).
//
// The panel repeats every PANEL_W px in a parallax layer; a window is never
// on screen twice at once (the screen is narrower than the panel), so each
// window is drawn once and moved to whichever repeat is nearest the view.
import { TUNING as T } from '../config/tuning.js';
import { DEPTH } from '../config/depth.js';
import { EDITOR_WINDOWS } from '../config/stageArt.js';
import { highlight, SNIPPETS } from './codeSnippets.js';

const PANEL_W = 800;
const TITLE_H = 12;
const LINE_H = 9;
const GUTTER = 16;
const FONT = { fontFamily: 'monospace', fontSize: '8px' };
const CHARS_PER_S = [22, 34];   // typing speed, picked per line
const LINE_PAUSE = [0.08, 0.35]; // s at the end of a line
const OUTPUT_PAUSE = 0.25;       // s between output lines (they print, not type)
const FILE_PAUSE = 2.6;          // s showing the finished file before the next one

const rand = (a, b) => a + Math.random() * (b - a);

/** A window's objects, placed relative to its top-left and moved together. */
class Screen {
  constructor(scene, win, baseY) {
    Object.assign(this, { scene, win, baseY });
    this.objects = new Set();
    this.ox = win.x;
    this.depth = DEPTH.BG_STREET + 0.05;
  }

  add(obj, rx, ry) {
    obj.rel = { x: rx, y: ry };
    obj.setScrollFactor(T.PARALLAX, 0).setDepth(this.depth).setPosition(this.ox + rx, this.baseY + this.win.y + ry);
    this.objects.add(obj);
    return obj;
  }

  remove(obj) {
    this.objects.delete(obj);
    obj.destroy();
  }

  /** Moves to the repeat of the panel nearest the middle of the screen. */
  follow(cam) {
    const view = cam.scrollX * T.PARALLAX + cam.width / 2;
    const k = Math.round((view - (this.win.x + this.win.w / 2)) / PANEL_W);
    const ox = this.win.x + k * PANEL_W;
    const onScreen = ox + this.win.w > cam.scrollX * T.PARALLAX - 8 && ox < cam.scrollX * T.PARALLAX + cam.width + 8;
    if (ox !== this.ox) {
      this.ox = ox;
      for (const o of this.objects) o.x = ox + o.rel.x;
    }
    return onScreen;
  }
}

/** An editor window typing its files one after another, with their output. */
class CodeScreen extends Screen {
  constructor(scene, win, baseY, lang) {
    super(scene, win, baseY);
    this.lang = lang;
    this.files = SNIPPETS[lang];
    this.fileIndex = Math.floor(Math.random() * this.files.length);
    this.maxLines = Math.floor((win.h - TITLE_H - 6) / LINE_H);
    this.cursor = this.add(scene.add.rectangle(0, 0, 4, 7, 0xd4d4d4).setOrigin(0), 0, 0);
    this.blink = 0;
    this.startFile();
  }

  startFile() {
    for (const o of [...this.objects]) if (o !== this.cursor) this.remove(o);
    this.lines = [];  // { y, objects: [] } on screen
    this.queue = this.files[this.fileIndex].map((l) => (l.startsWith('> ') ? { out: l.slice(2) } : { code: l }));
    this.fileIndex = (this.fileIndex + 1) % this.files.length;
    this.lineNo = 1;
    this.wait = 0.6;
    this.current = null;
  }

  /** A new row at the bottom, scrolling the window up when it's full. */
  newRow() {
    if (this.lines.length >= this.maxLines) {
      const top = this.lines.shift();
      top.objects.forEach((o) => this.remove(o));
      for (const l of this.lines) for (const o of l.objects) { o.rel.y -= LINE_H; o.y -= LINE_H; }
    }
    const row = { y: TITLE_H + 4 + this.lines.length * LINE_H, objects: [] };
    this.lines.push(row);
    return row;
  }

  update(dt) {
    this.blink = (this.blink + dt) % 1;
    this.cursor.setVisible(this.blink < 0.55);
    if (this.wait > 0) { this.wait -= dt; return; }
    if (this.current) { this.typeSome(dt); return; }
    const next = this.queue.shift();
    if (!next) { this.startFile(); return; }
    const row = this.newRow();
    if (next.out !== undefined) { // output: printed at once, no line number
      const t = this.text(next.out, '#8b949e', GUTTER + 2, row.y);
      row.objects.push(t);
      this.placeCursor(t.x - this.ox + t.width + 1, row.y);
      this.wait = OUTPUT_PAUSE;
      return;
    }
    row.objects.push(this.text(String(this.lineNo++).padStart(2), '#4b5263', 3, row.y));
    this.current = {
      row, tokens: highlight(next.code, this.lang), token: 0, shown: 0, obj: null,
      x: GUTTER + 2, speed: rand(...CHARS_PER_S), carry: 0,
    };
    this.placeCursor(GUTTER + 2, row.y);
  }

  typeSome(dt) {
    const c = this.current;
    c.carry += dt * c.speed;
    while (c.carry >= 1) {
      c.carry -= 1;
      const tok = c.tokens[c.token];
      if (!tok) { // the line is done
        this.current = null;
        this.wait = rand(...LINE_PAUSE);
        return;
      }
      if (!c.obj) {
        c.obj = this.text('', tok.color, c.x, c.row.y);
        c.row.objects.push(c.obj);
      }
      c.shown += 1;
      c.obj.setText(tok.text.slice(0, c.shown));
      if (c.shown >= tok.text.length) {
        c.x += c.obj.width;
        c.token += 1;
        c.shown = 0;
        c.obj = null;
      }
    }
    const w = c.obj ? c.obj.width : 0;
    this.placeCursor(c.x + w + 1, c.row.y);
  }

  placeCursor(rx, ry) {
    this.cursor.rel = { x: Math.min(rx, this.win.w - 6), y: ry + 1 };
    this.cursor.setPosition(this.ox + this.cursor.rel.x, this.baseY + this.win.y + this.cursor.rel.y);
    this.blink = 0;
  }

  text(s, color, rx, ry) {
    return this.add(this.scene.add.text(0, 0, s, { ...FONT, color }).setOrigin(0), rx, ry);
  }
}

/** The data dashboard: three KPIs counting, a bar chart and a line chart. */
class DashboardScreen extends Screen {
  constructor(scene, win, baseY) {
    super(scene, win, baseY);
    const pad = 6;
    const top = TITLE_H + 4;
    const tileW = Math.floor((win.w - pad * 4) / 3);
    this.kpis = [
      { label: 'REVENUE', value: 1.2, step: 0.07, fmt: (v) => `€${v.toFixed(2)}M`, color: '#4ec9b0' },
      { label: 'USERS', value: 8431, step: 120, fmt: (v) => Math.round(v).toLocaleString('en'), color: '#9cdcfe' },
      { label: 'CHURN', value: 2.4, step: -0.1, fmt: (v) => `${v.toFixed(1)}%`, color: '#e8604c' },
    ].map((k, i) => {
      const x = pad + i * (tileW + pad);
      this.add(scene.add.rectangle(0, 0, tileW, 24, 0x2a2e3a).setOrigin(0), x, top);
      this.add(scene.add.text(0, 0, k.label, { ...FONT, color: '#8b949e' }).setOrigin(0), x + 3, top + 2);
      const t = this.add(scene.add.text(0, 0, k.fmt(k.value), { ...FONT, color: k.color }).setOrigin(0), x + 3, top + 12);
      return { ...k, text: t, shown: k.value, target: k.value };
    });
    const chartTop = top + 32;
    const chartH = win.h - chartTop - 8;
    const half = Math.floor((win.w - pad * 3) / 2);
    this.bars = { x: pad, y: chartTop, w: half, h: chartH, n: 6, values: [], targets: [] };
    this.line = { x: pad * 2 + half, y: chartTop, w: half, h: chartH, n: 12, values: [], drawn: 0 };
    for (const c of [this.bars, this.line]) {
      this.add(scene.add.rectangle(0, 0, c.w, c.h, 0x20232d).setOrigin(0), c.x, c.y);
    }
    this.add(scene.add.text(0, 0, 'sales / month', { ...FONT, color: '#8b949e' }).setOrigin(0), this.bars.x + 3, chartTop + 1);
    this.add(scene.add.text(0, 0, 'forecast', { ...FONT, color: '#8b949e' }).setOrigin(0), this.line.x + 3, chartTop + 1);
    this.gfx = this.add(scene.add.graphics(), 0, 0);
    this.gfx.setDepth(this.depth + 0.01);
    this.bars.values = Array.from({ length: this.bars.n }, () => 0);
    this.newBars();
    this.newLine();
    this.kpiIn = 1;
    this.barsIn = 3;
  }

  newBars() { this.bars.targets = this.bars.values.map(() => rand(0.25, 1)); }

  newLine() {
    let v = rand(0.3, 0.5);
    this.line.values = Array.from({ length: this.line.n }, () => (v = Math.max(0.08, Math.min(0.95, v + rand(-0.12, 0.17)))));
    this.line.drawn = 0;
  }

  update(dt) {
    this.kpiIn -= dt;
    if (this.kpiIn <= 0) {
      this.kpiIn = rand(1.2, 2.2);
      for (const k of this.kpis) k.target = Math.max(0, k.target + k.step * rand(-0.4, 1));
    }
    for (const k of this.kpis) {
      k.shown += (k.target - k.shown) * Math.min(1, dt * 3);
      k.text.setText(k.fmt(k.shown));
    }
    this.barsIn -= dt;
    if (this.barsIn <= 0) { this.barsIn = rand(2.5, 3.5); this.newBars(); }
    const b = this.bars;
    b.values = b.values.map((v, i) => v + (b.targets[i] - v) * Math.min(1, dt * 4));
    const l = this.line;
    l.drawn += dt * 3; // points per second
    if (l.drawn > l.n + 6) this.newLine(); // hold the full line a moment, then a new forecast
    this.draw();
  }

  draw() {
    const g = this.gfx.clear(); // drawn relative to the window: follow() moves the graphics
    const ox = 0;
    const oy = 0;
    const b = this.bars;
    const inner = b.h - 14;
    const bw = Math.floor((b.w - 8) / b.n) - 2;
    const colors = [0x569cd6, 0x4ec9b0, 0xe0b130, 0x569cd6, 0x4ec9b0, 0xe0b130];
    b.values.forEach((v, i) => {
      const h = Math.max(1, Math.round(inner * v));
      g.fillStyle(colors[i], 1).fillRect(ox + b.x + 5 + i * (bw + 2), oy + b.y + b.h - 3 - h, bw, h);
    });
    const l = this.line;
    const lh = l.h - 14;
    const px = (i) => ox + l.x + 4 + (i * (l.w - 8)) / (l.n - 1);
    const py = (v) => oy + l.y + l.h - 3 - v * lh;
    g.lineStyle(1, 0x30343f, 1).lineBetween(ox + l.x + 3, py(0.5), ox + l.x + l.w - 3, py(0.5)); // a guide
    const upTo = Math.min(l.n - 1, l.drawn);
    g.lineStyle(1, 0xe8604c, 1).beginPath();
    g.moveTo(px(0), py(l.values[0]));
    for (let i = 1; i <= Math.floor(upTo); i++) g.lineTo(px(i), py(l.values[i]));
    const f = upTo - Math.floor(upTo);
    let endX = px(Math.floor(upTo));
    let endY = py(l.values[Math.floor(upTo)]);
    if (f > 0 && Math.floor(upTo) < l.n - 1) {
      const i = Math.floor(upTo);
      endX = px(i) + (px(i + 1) - px(i)) * f;
      endY = py(l.values[i] + (l.values[i + 1] - l.values[i]) * f);
      g.lineTo(endX, endY);
    }
    g.strokePath();
    g.fillStyle(0xffffff, 1).fillRect(Math.round(endX) - 1, Math.round(endY) - 1, 2, 2); // the pen
  }
}

/**
 * Adds the live windows over the editor panel. `panelTop` is the world y of
 * the panel's top edge (the tileSprite's y; its scroll factor y is 0).
 */
export function createIdeScreens(scene, panelTop) {
  const screens = EDITOR_WINDOWS.map((win) => (win.kind === 'dashboard'
    ? new DashboardScreen(scene, win, panelTop)
    : new CodeScreen(scene, win, panelTop, win.kind)));
  const update = (_time, delta) => {
    const dt = Math.min(0.1, delta / 1000);
    const cam = scene.cameras.main;
    for (const s of screens) if (s.follow(cam)) s.update(dt);
  };
  scene.events.on('update', update);
  scene.events.once('shutdown', () => scene.events.off('update', update));
  return screens;
}
