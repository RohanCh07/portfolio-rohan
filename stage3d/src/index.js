/* The home page in 3D: the thread as a real cord, the name as solid letters, the knot that winds on
   to a spool, the engine and the phone cable. main.js plans the thread and says how much of it is
   drawn; this file turns that into a scene. See README.md in this folder. */
import { Mesh, PlaneGeometry, ShadowMaterial } from 'three';
import { Stage } from './stage.js';
import { Cord } from './cord.js';
import { Coil } from './coil.js';
import { Engine } from './engine.js';
import { Leads } from './leads.js';
import { Letters, measure } from './letters.js';
import { Needle } from './needle.js';
import { Spool } from './spool.js';
import { Strung, tieTo } from './string.js';
import { blank, route } from './route.js';
import { clamp, easeBack, easeOut, mix } from './util.js';

const root = document.documentElement;
const main = document.querySelector('main');
const bridge = window.portfolioThread;
const touch = window.matchMedia('(hover: none)').matches;
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const byId = (id) => document.getElementById(id);
const onPage = (el) => !!(el && el.getClientRects().length);
const thickness = () => clamp(main.clientWidth * 0.0039, 3, 6);

const none = { on: false, pull() {} };                   // stands in until the real thing has been made
let stage, cord, letters, needle, spool = none, engine = none, coil = none, leads, halves = [], T = null, geo = null;
const strung = new Strung(), sheets = [];
let drawn = 0, clock = 0, last = 0, born = null, half = 0, awake = 0;

/* ---------- layout: runs when main.js has planned the thread again ---------- */
// main.js plans several times while the page opens, and again whenever words slide into place, so
// this waits for the next frame and only does the work if something has moved.
let plan = null, planned = '';
function replan(state) { plan = state; wake(); }
function outline(t) {
  const at = (v) => Math.round(v);
  return [t.total, t.heroEnd, main.clientWidth, main.scrollHeight, window.innerHeight].map(at).join()
    + t.figs.map((f) => [f.id, f.start, f.end, f.pts[0][0], f.pts[0][1]].map((v) => (typeof v === 'number' ? at(v) : v)).join()).join(';')
    + (t.textBoxes || []).map((b) => b.map(at).join()).join(';');
}

function build(state) {
  const key = outline(state);
  T = state;
  if (key === planned) return;
  planned = key;
  stage.layout();
  const mr = main.getBoundingClientRect(), r = thickness();
  if (Math.abs(r - cord.radius) > 0.01) [cord, ...halves].forEach((c) => c.resize(r));
  layPaper(mr);
  const list = [];
  ['heroL1', 'heroL2'].forEach((id) => { const el = byId(id); if (el) list.push(...measure(el, mr, bridge.ascentOf(el))); });
  letters.place(list);
  geo = route(T, letters, r, cord.max);
  placeSpool(r); placeEngine(mr); placeCoil(); placeHalves(mr);
  for (let i = 0; i < geo.n; i++) cord.point(i, geo.x[i], -geo.y[i], geo.z[i], i * geo.step, geo.thick[i], geo.paper[i]);
  cord.settle(geo.n);
  strung.build(geo);
  cord.drawn = drawn;
  wake();
}

// Ivory sections are sheets of paper: whatever stands on them throws a shadow.
function layPaper(mr) {
  const bands = Array.from(main.querySelectorAll('.band')).filter((b) => b.classList.contains('tone-paper') && !b.hidden);
  bands.forEach((b, i) => {
    let m = sheets[i];
    if (!m) {
      m = sheets[i] = new Mesh(new PlaneGeometry(1, 1), new ShadowMaterial({ color: '#1a0d05', opacity: 0.34, depthWrite: false }));
      m.receiveShadow = true; m.renderOrder = -1; stage.scene.add(m);
    }
    const r = b.getBoundingClientRect();
    m.scale.set(r.width, r.height, 1); m.position.set(r.left - mr.left + r.width / 2, -(r.top - mr.top + r.height / 2), 0);
    m.userData = { top: r.top - mr.top, bottom: r.bottom - mr.top };
  });
}

function placeSpool(r) {
  if (spool === none) return;
  const f = T.figById.figSpiral, el = byId('figSpiral');
  spool.on = !!f && onPage(el);
  spool.group.visible = spool.on;
  if (!spool.on) return;
  spool.r = r;
  spool.build({ w: el.getBoundingClientRect().width }, { x: f.pts[0][0], y: f.pts[0][1] });
  blank(geo, f);
}

function placeEngine(mr) {
  if (engine === none) return;
  const f = T.figById.engine, el = byId('engine');
  engine.on = !!f && onPage(el);
  engine.group.visible = engine.belt.mesh.visible = false;
  if (!engine.on) return;
  const r = el.getBoundingClientRect();
  engine.place({ x: r.left - mr.left, y: r.top - mr.top, w: r.width, h: r.height }, f.pts);
  if (engine.belt.radius !== cord.radius) engine.belt.resize(cord.radius);
  blank(geo, f);
  engine.i0 = Math.ceil(f.start / geo.step) - 1; engine.i1 = Math.floor(f.end / geo.step) + 1;
  leads.measure(mr);
}

function placeCoil() {
  if (coil === none) return;
  const f = T.figById.coil;
  coil.on = !!f && onPage(byId('coil'));
  coil.mesh.visible = false;
  if (!coil.on) return;
  coil.place(f.pts);
  blank(geo, { start: f.start, end: T.total + geo.step });        // to the very end: the rest belongs to the plug
}

// points along an SVG path in its own units; walking one is slow, so each is only walked once
const walked = new Map();
function walk(p, n) {
  const d = p.getAttribute('d'); if (walked.has(d)) return walked.get(d);
  const L = p.getTotalLength(), knots = 48, k = [], out = [];
  for (let i = 0; i <= knots; i++) { const q = p.getPointAtLength(L * i / knots); k.push([q.x, q.y]); }
  const at = (i) => k[clamp(i, 0, knots)];
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1) * knots, j = Math.min(knots - 1, u | 0), t = u - j, a = at(j - 1), b = at(j), c = at(j + 1), e = at(j + 2);
    out.push([0, 1].map((x) => 0.5 * (2 * b[x] + (c[x] - a[x]) * t + (2 * a[x] - 5 * b[x] + 4 * c[x] - e[x]) * t * t + (3 * b[x] - a[x] - 3 * c[x] + e[x]) * t * t * t)));
  }
  walked.set(d, out);
  return out;
}

// the circle round the skills: two lengths of cord that part at the top and meet at the bottom
function placeHalves(mr) {
  const paths = Array.from(document.querySelectorAll('.skillmap__lines path'));
  halves.on = paths.length > 0 && onPage(paths[0]) && window.innerWidth > 1100;
  halves.forEach((c) => { c.mesh.visible = false; });
  if (!halves.on) return;
  paths.forEach((p, k) => {
    const c = halves[k]; if (!c) return;
    const m = p.getScreenCTM(), n = Math.min(c.max - 2, 520);
    walk(p, n).forEach(([x, y], i) => {
      c.point(i, m.a * x + m.c * y + m.e - mr.left, -(m.b * x + m.d * y + m.f - mr.top), c.radius * 0.9, i / (n - 1));
      if (!i) halves.top = m.b * x + m.d * y + m.f - mr.top;
    });
    c.settle(n); c.show(0, n - 1);
  });
  halves.bottom = halves.top + paths[0].getBoundingClientRect().height;
}

/* ---------- the letters drop into place when the page opens ---------- */
let late = false;                                      // the page opened without us: grow out of the flat type instead
function landLetters() {
  if (late) { const u = clamp((clock - born) / 0.7, 0, 1); letters.items.forEach((m) => { m.visible = true; m.scale.z = m.scale.x * Math.max(0.01, easeOut(u)); }); return; }
  letters.items.forEach((m, i) => {
    const u = born === null ? 0 : clamp((clock - born - i * 0.045) / 0.95, 0, 1), off = 1 - easeBack(u), l = m.userData;
    m.visible = u > 0;
    m.rotation.x = -off * 1.25; m.position.z = -off * l.fs * 1.5; m.position.y = -l.y - off * l.fs * 0.55;
  });
}

/* ---------- pointer ---------- */
const ptr = { x: 0, y: 0, vx: 0, vy: 0, seen: -1e9 };
function watchPointer() {
  if (touch) return;
  window.addEventListener('pointermove', (e) => {
    const now = performance.now(), dt = Math.max(8, now - ptr.seen) / 1000;
    if (dt < 0.2) { ptr.vx = mix(ptr.vx, (e.clientX - ptr.x) / dt, 0.5); ptr.vy = mix(ptr.vy, -(e.clientY - ptr.y) / dt, 0.5); }
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.seen = now;
    stage.look.tx = (e.clientX / window.innerWidth - 0.5) * 2; stage.look.ty = -(e.clientY / window.innerHeight - 0.5) * 2;
    wake();
  }, { passive: true });
}

// the engine can be turned by hand
function watchEngine() {
  const wrap = leads.wrap; let x = 0, y = 0;
  wrap.setAttribute('data-cursor', 'Drag');
  wrap.addEventListener('pointerdown', (e) => { if (e.button) return; engine.held = true; engine.vyaw = engine.vpitch = 0; x = e.clientX; y = e.clientY; wrap.setPointerCapture(e.pointerId); wrap.classList.add('is-held'); });
  wrap.addEventListener('pointermove', (e) => { if (!engine.held) return; engine.grab((e.clientX - x) * 0.008, e.pointerType === 'touch' ? 0 : (e.clientY - y) * 0.006); x = e.clientX; y = e.clientY; });
  const drop = () => { engine.held = false; wrap.classList.remove('is-held'); };
  wrap.addEventListener('pointerup', drop); wrap.addEventListener('pointercancel', drop);
}

/* ---------- every frame ---------- */
const wake = () => { awake = 12; };                    // draw a few more frames, then rest until something changes
let lastY = -1;

function frame(now) {
  const dt = clamp((now - last) / 1000, 0.001, 0.05); last = now; clock += dt;
  if (plan) { build(plan); plan = null; }
  if (!T || !geo) return false;
  const y = window.scrollY, look = stage.look, ease = 1 - Math.exp(-dt * 5);
  if (y !== lastY) { lastY = y; wake(); }
  look.x += (look.tx - look.x) * ease; look.y += (look.ty - look.y) * ease;
  if (Math.abs(look.tx - look.x) + Math.abs(look.ty - look.y) > 0.002 || strung.live > 0.6) wake();
  if (born === null && root.classList.contains('is-loaded')) born = clock;

  const top = y - stage.top - 60, bot = top + stage.vh + 120, seen = (a, b) => a < bot && b > top, step = geo.step;
  const hero = seen(letters.top - 40, letters.bottom + 40) || y - stage.top < stage.vh * 0.9;
  const knot = spool.on && seen(-spool.entry.y - 60, -spool.entry.y + 560 * spool.k);
  const motor = engine.on && seen(engine.box.y - 260, engine.box.y + engine.box.h + 200);
  const phone = coil.on && seen(-coil.a.y - 40, -coil.b.y + 260);
  if (hero || knot || motor || phone) wake();          // these move on their own
  if (awake <= 0) return false;
  awake--;

  stage.view(y);
  stage.cam.updateMatrixWorld();
  sheets.forEach((m) => { m.visible = seen(m.userData.top, m.userData.bottom); });
  const part = (f) => clamp((drawn - f.start) / Math.max(1, f.end - f.start), 0, 1);

  letters.group.visible = hero; if (hero) landLetters();
  if (spool.on) spool.group.visible = knot;
  if (knot) spool.update(part(T.figById.figSpiral), clock);
  if (engine.on) engine.group.visible = engine.belt.mesh.visible = motor;
  if (motor) {
    const from = engine.box.y + stage.top - stage.vh * 0.92, built = clamp((y - from) / (stage.vh * 0.66), 0, 1);
    engine.update(dt, clock, built, part(T.figById.engine), look);
    leads.draw(built > 0.97, engine, stage);
  }
  if (coil.on) coil.mesh.visible = phone;
  if (phone) coil.update(dt, clock, part(T.figById.coil));
  const ring = halves.on && seen(halves.top, halves.bottom);
  halves.forEach((c) => { c.mesh.visible = ring && half > 0.002; c.drawn = half > 0.998 ? 1e9 : half; });

  // the stretch of the page's cord that is on screen
  const tip = Math.min(geo.n - 1, Math.ceil((drawn + needle.len) / step) + 1);          // as far as the needle's point
  let a = -1, b = -1;
  for (let i = 0; i <= tip; i += 8) if (geo.y[i] > top - 60 && geo.y[i] < bot + 60) { if (a < 0) a = i; b = i; }
  if (a >= 0) {
    a = Math.max(0, a - 8); b = Math.min(tip, b + 8);
    const near = !touch && performance.now() - ptr.seen < 400;
    strung.step(dt, a, b, near ? { x: ptr.x - stage.left, y: -(ptr.y + y - stage.top), vx: ptr.vx, vy: ptr.vy } : null);
    ptr.vx *= Math.exp(-dt * 9); ptr.vy *= Math.exp(-dt * 9);
    strung.write(cord, a, b, clock);
    if (motor) { tieTo(cord, geo, engine.i0, -1, 85, engine.first, a, b); tieTo(cord, geo, engine.i1, 1, 85, engine.last, a, b); }
  }
  cord.show(a, b);
  needle.follow(cord, geo, drawn, T);
  stage.render();
  return true;
}

/* ---------- keep it smooth: sharpness first, then shadows, then hand back to the flat page ---------- */
const pace = { n: 0, sum: 0, level: 0 };
const anyway = /[?&]3d\b/.test(location.search);        // run it even without a graphics card
function watchPace(ms) {
  if (ms > 250) return;                                // the tab was in the background
  pace.n++; pace.sum += ms;
  if (pace.n > 20 && pace.sum / pace.n > 90 && !anyway) { stop(); return; }              // hopeless: don't drag it out
  if (pace.n < 70) return;
  const avg = pace.sum / pace.n; pace.n = pace.sum = 0;
  if (avg < 27) return;
  pace.level++;
  if (pace.level === 1) stage.sharp = 1.25;
  else if (pace.level === 2) { stage.sharp = 1; stage.softer(); }
  else if (avg > 50 && !anyway) { stop(); return; }
  stage.layout();
}

let running = false, before = 0;
function loop(now) {
  if (!running) return;
  let busy;
  try { busy = frame(now); } catch (e) { console.error(e); stop(); return; }                // the flat page still works
  if (busy && before) watchPace(now - before);
  before = now;
  requestAnimationFrame(loop);
}
function stop() {
  running = false;
  root.classList.remove('has-stage');
  stage.canvas.remove();
  bridge.detach();
}

/* ---------- start ---------- */
const idle = window.requestIdleCallback ? (f) => window.requestIdleCallback(f, { timeout: 500 }) : (f) => setTimeout(f, 80);

// Everything below the hero, one piece at a time so the opening stays smooth.
// Each stays out of sight until the page has been laid out with it.
const furniture = [
  (r) => { spool = new Spool(r); return [spool.group]; },
  (r) => { coil = new Coil(r); return [coil.mesh]; },
  (r) => { engine = new Engine(r); leads = new Leads(document.querySelector('.engine-wrap')); watchEngine(); return [engine.group, engine.belt.mesh]; }
];
function furnish() {
  const make = furniture.shift();
  if (make) { make(thickness()).forEach((o) => { o.visible = false; stage.scene.add(o); }); planned = ''; }
  return furniture.length > 0;
}
function furnishSlowly() {
  if (!stage) return;
  if (furnish()) { idle(furnishSlowly); return; }
  stage.warm().then(() => { if (T) replan(T); });
}

async function start() {
  if (!bridge || !main || !byId('heroL1') || calm) { if (bridge) bridge.skip(); return; }
  const still = /[?&]still\b/.test(location.search);    // stops the clock, for screenshots
  try { stage = new Stage(main, { touch, anyway: anyway || still }); } catch (e) { bridge.skip(); return; }      // no WebGL here
  const r = thickness();
  cord = new Cord({ max: 9000, radius: r });
  halves = [0, 1].map(() => new Cord({ max: 524, radius: r }));
  letters = new Letters(byId('heroL1').textContent + byId('heroL2').textContent); needle = new Needle(r);
  stage.scene.add(cord.mesh, ...halves.map((c) => c.mesh), letters.group, needle.group);
  layPaper(main.getBoundingClientRect());
  if (still) while (furnish());
  await stage.warm();                                  // the page never waits on a frame that is still building

  byId('thread').after(stage.canvas);
  late = root.classList.contains('is-loaded');
  root.classList.add('has-stage');
  watchPointer();
  stage.canvas.addEventListener('webglcontextlost', stop);
  bridge.attach({
    plan: replan,                                      // the thread has been planned again
    drawn(v) { drawn = v; cord.drawn = v; wake(); },   // how far along it the tip is, in px
    half(v) { half = v; wake(); },                     // how much of the skills circle is drawn
    pull(x, y, k) { coil.pull(x, y, k); wake(); }      // the plug has been dragged by x, y; k = 1 is taut
  });
  if (still) { window.stage3d = { stage, cord, letters, needle, spool, engine, coil, strung, ptr, frame, wake, stop, get geo() { return geo; }, setDrawn(v) { drawn = v; cord.drawn = v; } }; return; }
  running = true;
  requestAnimationFrame((t) => { last = t; loop(t); });
  setTimeout(() => idle(furnishSlowly), 300);
}
start();
