/* The home page in depth. main.js plans the thread and says how much of it is drawn; this file gives
   it a place in space, moves it and draws it. See README.md in this folder. */
import { Stage } from './stage.js';
import { Thread } from './thread.js';
import { Needle } from './needle.js';
import { Name } from './name.js';
import { Fibres, WHOLE } from './fibres.js';
import { Strings } from './strings.js';
import { Pen } from './pen.js';
import { Engine } from './engine.js';
import { Coil } from './coil.js';
import { Motion } from './motion.js';
import { GAP, INK, SHADOW } from './lines.js';
import { route } from './route.js';
import { clamp, mix } from './util.js';

const root = document.documentElement;
const main = document.querySelector('main');
const bridge = window.portfolioThread;
const touch = window.matchMedia('(hover: none)').matches;
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const byId = (id) => document.getElementById(id);

let stage, thread, needle, name, fibres, strings, pen, engine, coil, T = null, geo = null;
const motion = new Motion();
let drawn = 0, half = 0, clock = 0, last = 0, awake = 0;

/* ---------- layout: runs when main.js has planned the thread again ---------- */
// main.js plans several times while the page opens, and again whenever words slide into place, so
// this waits for the next frame and only does the work if something has moved.
let plan = null, planned = '';
function outline(t) {
  const at = Math.round;
  return [t.total, t.heroEnd, main.clientWidth, main.scrollHeight, window.innerHeight].map(at).join()
    + t.figs.map((f) => f.id + [f.start, f.end, f.pts[0][0], f.pts[0][1]].map(at)).join(';')
    + (t.textBoxes || []).map((b) => b.map(at).join()).join(';');
}

function build(state) {
  const key = outline(state);
  T = state;
  if (key === planned) return;
  planned = key;
  stage.layout();
    const { figSpin: spin, engine: belt, coil: spring } = T.figById, elsewhere = (T.gaps || []).slice(), mr = main.getBoundingClientRect();
  name.draw(['heroL1', 'heroL2'].map(byId), mr, bridge.ascentOf, stage.dpr);
  fibres.on = !!spin;
  if (spin) { fibres.place(spin, clamp(stage.W * 0.104, 90, 190), stage.W); elsewhere.push({ start: spin.start + 7, end: mix(spin.start, spin.end, WHOLE) }); }
  strings.place(document.querySelector('.skillmap__lines'), stage);
  coil.on = !!spring; engine.on = !!belt;
  if (spring) { coil.place(spring, stage); elsewhere.push({ start: spring.start + 7, end: T.total + 99 }); }        // to the very end: the rest belongs to the plug
  geo = route(T, stage, thread.max, elsewhere, belt);
  if (belt) {
    const r = byId('engine').getBoundingClientRect();
    engine.place({ x: r.left - mr.left, y: r.top - mr.top, w: r.width, h: r.height }, mr);
    engine.i0 = Math.ceil(belt.start / geo.step); engine.i1 = Math.floor(belt.end / geo.step);
  }
  thread.plan(geo);
  motion.build(geo);
  wake();
}

/* ---------- pointer ---------- */
const ptr = { x: 0, y: 0, vx: 0, vy: 0, seen: -1e9 };
function watchPointer() {
  if (touch) return;
  window.addEventListener('pointermove', (e) => {
    const now = performance.now(), dt = Math.max(8, now - ptr.seen) / 1000;
    if (dt < 0.2) { ptr.vx = mix(ptr.vx, (e.clientX - ptr.x) / dt, 0.5); ptr.vy = mix(ptr.vy, (e.clientY - ptr.y) / dt, 0.5); }
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.seen = now;
    stage.look.tx = (e.clientX / window.innerWidth - 0.5) * 2; stage.look.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    wake();
  }, { passive: true });
}

// the engine can be turned by hand
function watchEngine(wrap) {
  let x = 0, y = 0;
  wrap.setAttribute('data-cursor', 'Drag');
  wrap.addEventListener('pointerdown', (e) => { if (e.button) return; engine.held = true; engine.vyaw = engine.vpitch = 0; x = e.clientX; y = e.clientY; wrap.setPointerCapture(e.pointerId); wrap.classList.add('is-held'); });
  wrap.addEventListener('pointermove', (e) => { if (!engine.held) return; engine.grab((e.clientX - x) * 0.008, e.pointerType === 'touch' ? 0 : (e.clientY - y) * 0.006); x = e.clientX; y = e.clientY; });
  const drop = () => { engine.held = false; wrap.classList.remove('is-held'); };
  wrap.addEventListener('pointerup', drop); wrap.addEventListener('pointercancel', drop);
}

// pointing at a skill rings the strings beside it
function watchSkills() {
  document.querySelectorAll('.skill').forEach((el) => el.addEventListener('pointerenter', () => {
    if (!strings.on) return;
    const r = (el.querySelector('.skill__dot') || el).getBoundingClientRect(), m = main.getBoundingClientRect();
    strings.pluck(r.left + r.width / 2 - m.left, r.top + r.height / 2 - m.top); wake();
  }));
}

/* ---------- every frame ---------- */
const wake = () => { awake = 12; };                    // draw a few more frames, then rest until something changes
let lastY = -1, focus = 0;
const crossed = { x: 0, y: 0, on: false };             // where the pointer was a frame ago
const shared = { uFocus: [0.010, 0.006], uInk: [1, 0.231, 0.071], uName: 0 };

const part = (f) => clamp((drawn - f.start) / Math.max(1, f.end - f.start), 0, 1);       // how much of a figure has been drawn

function frame(now) {
  const dt = clamp((now - last) / 1000, 0.001, 0.05); last = now; clock += dt;
  if (plan) { build(plan); plan = null; }
  if (!T || !geo) return false;
  const y = window.scrollY, look = stage.look, ease = 1 - Math.exp(-dt * 5);
  if (y !== lastY) { lastY = y; wake(); }
  look.x += (look.tx - look.x) * ease; look.y += (look.ty - look.y) * ease;
  if (Math.abs(look.tx - look.x) + Math.abs(look.ty - look.y) > 0.002 || motion.live > 0.6) wake();

  const top = y - stage.top - 80, bot = top + stage.vh + 160;
  // the stretch of thread that is on screen
  const tip = Math.min(geo.n - 1, Math.ceil((drawn + size.long) / geo.step) + 1);
  let a = -1, b = -1, loose = false;
  for (let i = 0; i <= tip; i += 8) if (geo.py[i] > top && geo.py[i] < bot) { if (a < 0) a = i; b = i; loose = loose || geo.free[i] > 0.05; }
  const seen = (o) => o.on && o.top < bot && o.bottom > top;
  const cloud = seen(fibres), ring = seen(strings), motor = seen(engine), spring = seen(coil);
  if (loose || cloud || ring || motor || spring) wake();                 // they move on their own
  if (awake <= 0) return false;
  awake--;

  stage.aim(y);
  const near = !touch && performance.now() - ptr.seen < 400;
  const hand = { x: ptr.x - stage.left, y: ptr.y + y - stage.top, vx: ptr.vx, vy: ptr.vy };        // the pointer, on the page
  if (a >= 0) {
    a = Math.max(0, a - 8); b = Math.min(tip, b + 8);
    motion.passed(drawn, clock);
    motion.step(dt, a, b, near ? hand : null, stage);
    ptr.vx *= Math.exp(-dt * 9); ptr.vy *= Math.exp(-dt * 9);
    motion.write(thread, a, b, clock);
  }
  if (motor) {
    const from = engine.box.y + stage.top - stage.vh * 0.92, built = clamp((y - from) / (stage.vh * 0.66), 0, 1);
    engine.update(dt, clock, built, part(T.figById.engine), look);
    if (a >= 0) engine.belt(thread, geo, a, b);
    engine.wrap.classList.toggle('is-built', built > 0.97);
  }
  if (a >= 0) thread.moved(a, b);
  if (spring) coil.update(dt, clock);
  if (ring && near) { if (crossed.on) strings.brush(crossed.x, crossed.y, hand.x, hand.y, stage); }
  crossed.x = hand.x; crossed.y = hand.y; crossed.on = near;
  focus += ((motor ? 120 * engine.k : 0) - focus) * ease;                // the engine stands well in front of the page
  needle.follow(thread, geo, T, drawn, size);

  stage.clear();
  name.bind();
  Object.assign(shared, {
    uEye: stage.eye, uView: stage.view,
    uFall: [0.26 - look.x * 0.2, 0.44 - look.y * 0.18],        // the light hangs over the pointer, so shadows lean away from it
    uRadius: size.radius, uDrawn: drawn, uShade: 0.62, uNameBox: name.box, uFocal: focus
  });
  const spun = cloud ? Math.min(1, part(T.figById.figSpin) * 1.15) : 0, wound = spring ? part(T.figById.coil) : 0;
  const { gl } = stage;
  gl.blendEquation(gl.MAX);                            // where two shadows cross it is no darker
  if (cloud) fibres.draw(SHADOW, shared, spun, clock, hand);
  if (spring) coil.draw(SHADOW, shared, wound);
  if (a >= 0) { thread.draw(a, b, SHADOW, shared); needle.draw(SHADOW, shared); }
  gl.blendEquation(gl.FUNC_ADD);
  if (motor) { pen.start(stage.eye); engine.draw(pen); pen.draw(shared); }
  if (a >= 0) { thread.draw(a, b, GAP, shared); thread.draw(a, b, INK, shared); needle.draw(INK, shared); }
  if (spring) { coil.draw(GAP, shared, wound); coil.draw(INK, shared, wound); }
  if (cloud) fibres.draw(INK, shared, spun, clock, hand);
  if (ring) strings.draw(shared, half, dt, clock);
  return true;
}

/* ---------- keep it smooth: sharpness first, then hand back to the flat page ---------- */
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
  else if (pace.level === 2) stage.sharp = 1;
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
const size = {};
function measure() {
  const w = main.clientWidth;
  size.radius = clamp(w * 0.00078, 0.95, 1.35);        // the weight of the flat drawing's line
  size.long = clamp(w * 0.058, 52, 96); size.wide = clamp(w * 0.0015, 1.7, 2.6);
}

function start() {
  if (!bridge || !main || !byId('heroL1') || calm) { if (bridge) bridge.skip(); return; }
  const still = /[?&]still\b/.test(location.search);    // stops the clock, for screenshots
  try {
    stage = new Stage(main, { touch, anyway: anyway || still });
    const gl = stage.gl;
    thread = new Thread(gl, 9000); needle = new Needle(gl); name = new Name(gl);
    fibres = new Fibres(gl); strings = new Strings(gl, thread); coil = new Coil(gl, thread); pen = new Pen(gl);
  } catch (e) { bridge.skip(); return; }               // no WebGL here
  const wrap = document.querySelector('.engine-wrap');
  engine = new Engine(Array.from(wrap.querySelectorAll('.ecall'))); engine.wrap = wrap;
  measure();
  byId('thread').after(stage.canvas);
  root.classList.add('has-stage');
  watchPointer(); watchEngine(wrap); watchSkills();
  window.addEventListener('resize', () => { measure(); planned = ''; });
  stage.canvas.addEventListener('webglcontextlost', stop);
  bridge.attach({
    plan(state) { plan = state; wake(); },             // the thread has been planned again
    drawn(v) { drawn = v; wake(); },                   // how far along it the tip is, in px
    half(v) { half = v; wake(); },                     // how much of the skills circle is drawn
    pull(x, y, k) { coil.pull(x, y, k); wake(); }      // the plug has been dragged by x, y; k = 1 is taut
  });
  if (still) { window.stage3d = { stage, thread, needle, fibres, strings, pen, engine, coil, name, motion, ptr, frame, wake, stop, shared, size, get geo() { return geo; }, get T() { return T; }, setDrawn(v) { drawn = v; } }; return; }
  running = true;
  requestAnimationFrame((t) => { last = t; loop(t); });
}
start();
