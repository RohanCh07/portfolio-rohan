// One loop runs the whole page. Every section reads the scroll position and draws itself from it,
// so stopping stops everything and scrolling back plays it backwards.
import Lenis from './vendor/lenis.js';
import { makeHero, clamp, ramp, lerp } from './hero.js';
import { makeEmblem } from './emblem.js';
import { splitLines } from './lines.js';
import { lumida, distiller } from './demos.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, media = q => matchMedia(q).matches;
const calm = media('(prefers-reduced-motion: reduce)'), mouseUser = media('(hover: hover) and (pointer: fine)');
const view = { w: 1, h: 1, u: 1, y: 0, speed: 0, t: 0, dt: 0, small: false }, mouse = { x: 0, y: 0, sx: 0, sy: 0, seen: false };
const follow = (a, b, rate) => a + (b - a) * (1 - Math.exp(-rate * view.dt)), smooth = t => t * t * (3 - 2 * t), out = t => 1 - Math.pow(1 - t, 3);
const move = (el, x, y, rest = '') => { el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)${rest}`; };
if (calm) root.classList.add('calm');

const lenis = new Lenis({ lerp: .105, smoothWheel: !calm, autoRaf: false });
const parts = [], part = (el, run, margin = 0) => parts.push({ el, run, margin, top: 0, size: 0, live: false });
addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; if (!mouse.seen) { mouse.seen = e.pointerType === 'mouse'; } }, { passive: true });

/* ---------- 1. the fall, and the film it lands on ---------- */
const fly = $('.fly'), sky = $('.sky'), names = $$('.fly__name,.fly__say'), small = $$('.fly__who,.fly__go').map(el => ({ el, x: 0, y: 0 })), film = $('.film'), filmIn = $('.film__in'), filmTag = $('.film__tag'), filmBars = $('.film__bars');
const shots = $$('.shot').map((el, i) => ({ el, i, back: $('.shot__back', el), thing: $('.shot__thing', el), t: 0 })), buttons = $$('button', filmBars), SHOT = 6;
// When things happen, in screens of scroll. site.css gives .fly its length, one screen more than the last number here.
const WHEN = { way: 1.2, white: [1.50, 1.94], grow: [1.44, 2.12], shrink: [2.0, 2.44], bars: [2.28, 2.48] };
let hero = null, opened = calm ? 1 : 0, openAt = 0, cur = 0, old = -1;
// If this computer can't keep up, draw a little less instead of stuttering. The steps are: share of the light streaks, sharpness.
const quality = {
  level: 0, steps: [[1, 1], [.7, 1], [.55, .85], [.4, .75], [.3, .62]], times: [], skip: 4, first: 0, done: false, hurry: false,
  apply() { const [share, scale] = this.steps[this.level]; hero.space.share = share; hero.size(view.w, view.h, Math.min(devicePixelRatio || 1, view.small ? 1.6 : 2) * scale); this.times.length = 0; this.skip = 3; },
  watch() {
    if (this.done || document.hidden) return; if (this.skip) { this.skip--; return; } const t = this.times, last = this.steps.length - 1; t.push(view.raw);
    if (t.length !== 8 && t.length < 48) return; const slow = [...t].sort((a, b) => a - b)[Math.floor(t.length * .7)];
    if (t.length === 8) { if (slow > 60 && !this.hurry && this.level < last) { this.hurry = true; this.level = last; this.apply(); } return; }
    t.length = 0; if (slow < 21.5) { if (this.hurry && this.level === last) { this.level = 1; this.apply(); } return; } if (!this.level) this.first = slow; // after a rough start, one more try with more light
    if (this.level < last) { this.level++; this.apply(); }
    else if (Math.abs(slow - this.first) < 1.5) { this.level = 0; this.done = true; this.apply(); } // drawing less changed nothing, so the screen itself is limited (battery saver): show it in full
  }
};
const show = i => { if (i === cur) return; old = cur; cur = i; shots[i].t = 0; };
buttons.forEach((b, i) => b.addEventListener('click', () => show(i)));
function drawShot(s, arrive, mx, my) {
  const k = clamp(s.t / (SHOT + 1)), S = s.el.style; const top = s.i === cur;
  S.opacity = top ? (old < 0 ? 1 : smooth(clamp(s.t / .9))) : s.i === old ? 1 : 0; S.zIndex = top ? 2 : s.i === old ? 1 : 0; if (!top && s.i !== old) return;
  if (s.i === 0) { move(s.back, mx * 6, my * 4, ` scale(${(lerp(1, 1.08, arrive) + .05 * k).toFixed(4)})`); move(s.thing, -mx * 10, -my * 6 + view.h * .07 * (1 - arrive), ` scale(${(Math.exp(Math.log(.52) * (1 - arrive)) * (1 + .045 * k)).toFixed(4)})`); }
  if (s.i === 1) { move(s.back, mx * 6, my * 4, ` scale(${lerp(1.18, 1.06, k)})`); move(s.thing, -mx * 12, lerp(.05, -.03, k) * view.h, ` rotate(${lerp(3, .5, k)}deg)`); }
  if (s.i === 2) move(s.thing, lerp(.02, -.02, k) * view.w - mx * 12, lerp(.05, -.04, k) * view.h, ` rotate(${lerp(-3.5, -.5, k)}deg)`);
}
film.s = 0;
part(fly, (d, near) => {
  const v = d / view.h, mx = mouse.seen ? mouse.sx : 0, my = mouse.seen ? mouse.sy : 0;
  if (opened < 1) { if (!openAt) openAt = view.now; opened = clamp((view.now - openAt) / 2500); if (v > .2) opened = 1; }
  const on = near && v < WHEN.white[1]; if (fly.on !== on) { fly.on = on; sky.style.visibility = on ? 'visible' : 'hidden'; }
  if (hero && on) { hero.draw({ v: Math.max(0, calm ? 0 : v), time: calm ? 4 : view.t, open: opened, mx, my, rush: clamp(Math.abs(view.speed) / 2.4) }); if (v < 1.45) quality.watch(); }
  // the small line under the name fades first. Without 3D the name does its zoom here
  const gone = 1 - ramp(.01, .16, v), e = Math.exp(3.06 * clamp(v, 0, .9)), hy = view.h * .45;
  for (const t of small) { const o = gone * ramp(.60, .95, opened); t.el.style.opacity = o; t.el.style.visibility = o ? 'visible' : 'hidden'; if (o && !calm) move(t.el, 0, Math.max(0, v) * 90); }
  if (!hero && !calm) { fly.style.setProperty('--sky', 1 - ramp(1.1, 1.7, v)); for (const n of names) { move(n, 0, (n.y - hy) * (e - 1), ` scale(${e.toFixed(4)})`); n.style.opacity = 1 - ramp(.25, .7, v); } }
  if (calm) { film.style.visibility = 'visible'; return; }
  const seen = near && v > WHEN.way; if (film.on !== seen) { film.on = seen; film.style.visibility = seen ? 'visible' : 'hidden'; } if (!seen) { old = -1; film.s = 0; filmBars.style.visibility = 'hidden'; return; }
  // the laptop is already on its way when the light starts to clear
  const arrive = 1 - Math.pow(1 - clamp((v - WHEN.grow[0]) / (WHEN.grow[1] - WHEN.grow[0])), 2.1), free = v > WHEN.grow[1];
  if (!free) { cur = 0; old = -1; shots[0].t = 0; } else { shots[cur].t += view.dt; if (old >= 0) { shots[old].t += view.dt; if (shots[cur].t > .95) old = -1; } if (shots[cur].t > SHOT) show((cur + 1) % 3); }
  for (const s of shots) drawShot(s, s.i ? 1 : arrive, mx, my);
  // then the picture shrinks into its frame
  const s = film.s = smooth(clamp((v - WHEN.shrink[0]) / (WHEN.shrink[1] - WHEN.shrink[0]))), m = film.m; if (fly.lit !== !!s) { fly.lit = !!s; fly.classList.toggle('lit', fly.lit); }
  film.style.clipPath = s ? `inset(${(m[0] * s).toFixed(2)}px ${(m[1] * s).toFixed(2)}px ${(m[2] * s).toFixed(2)}px round ${(8 * s).toFixed(2)}px)` : 'none';
  { const fw = view.w - 2 * m[1], fh = view.h - m[0] - m[2], z = Math.max(fw / filmIn.offsetWidth, fh / filmIn.offsetHeight) * 1.012; move(filmIn, 0, (m[0] - m[2]) / 2 * s, ` scale(${lerp(1, view.small ? 1 : Math.min(1, z), s).toFixed(4)})`); }
  const b = ramp(...WHEN.bars, v); filmTag.style.opacity = b; filmBars.style.visibility = b ? 'visible' : 'hidden'; filmBars.style.opacity = b;
  if (b) buttons.forEach((x, i) => { x.classList.toggle('on', i === cur); x.firstElementChild.style.transform = `scaleX(${i === cur ? clamp(shots[i].t / SHOT).toFixed(4) : 0})`; });
});

/* ---------- 2. selected works ---------- */
const sel = $('.sel'), ring = $('.ring'), ringTurn = $('svg', ring), ringCanvas = $('canvas', ring), name = 'ROHAN CHAUHAN';
$('.ring__marks').innerHTML = [...[...name].map(c => c.charCodeAt(0).toString(2).padStart(8, '0')).join('')].map((b, i) => `<rect x="${135 - (b === '1' ? 1.3 : .5)}" y="1" width="${b === '1' ? 2.6 : 1}" height="12" opacity="${b === '1' ? .96 : .45}" transform="rotate(${(i / 104 * 360 + 75).toFixed(2)} 135 135)"/>`).join('');
const emblem = makeEmblem(ringCanvas), spin = { a: calm ? .45 : -5.2, v: 0, grab: null };
if (!emblem) { ringCanvas.style.background = 'url(img/r.webp) 50%/92% no-repeat'; }
ringCanvas.addEventListener('pointerdown', e => { spin.grab = e.clientX; ringCanvas.setPointerCapture(e.pointerId); });
ringCanvas.addEventListener('pointermove', e => { if (spin.grab === null) return; const dx = e.clientX - spin.grab; spin.grab = e.clientX; spin.a += dx * .014; spin.v = dx * .014 / Math.max(view.dt, .008); });
for (const k of ['pointerup', 'pointercancel']) ringCanvas.addEventListener(k, () => { spin.grab = null; });
part(sel, (d, near) => {
  if (!near) return; ringTurn.style.transform = `rotate(${(calm ? 0 : view.t * 6 + d * .06).toFixed(2)}deg)`; if (!emblem) return;
  // settles to face you, swinging a little. Scrolling or dragging spins it.
  if (spin.grab === null && sel.classList.contains('in')) { const rest = Math.round(spin.a / 6.28318) * 6.28318 + (calm ? .45 : Math.sin(view.t * .7) * .72); spin.v += ((rest - spin.a) * 5 - spin.v * 2.6) * view.dt + view.speed * view.dt * 1.6; spin.a += spin.v * view.dt; }
  emblem.size(ringCanvas.clientWidth * Math.min(devicePixelRatio || 1, 2)); emblem.draw(spin.a, .20 + (mouse.seen ? mouse.sy * .12 : 0));
});

/* ---------- 3. stacked cards ---------- */
const work = $('.work'), cards = $$('.card'), plates = [$('.plate.p1'), $('.plate.p2')], workDark = (() => { const i = document.createElement('i'); i.className = 'work__dark'; $('.stage', work).append(i); return i; })();
for (const c of cards.slice(0, 2)) {
  // a blurred copy lies over each card. Fading it in costs far less than blurring live.
  const s = document.createElement('div'), b = document.createElement('div'); s.className = 'card__soft'; s.inert = true; s.setAttribute('aria-hidden', 'true'); b.className = 'card__blur'; b.append(...[...c.children].map(n => n.cloneNode(true))); s.append(b); c.append(s); c.soft = s;
}
// the demos run only while their card is on top. Lumida's blurred copy shows the finished map.
const twin = lumida($('.card__soft .demo', cards[0])); cards[0].demo = lumida($('.demo', cards[0]), twin); cards[2].demo = distiller($('.demo', cards[2])); const demos = [cards[0].demo, twin, cards[2].demo];
const frames = $$('.beardocs > .demo .frame');
part(work, (d, near) => {
  if (calm) return; const p = d / view.h, k = [0, 1].map(i => clamp((p - .32 - i * 1.17) / .92)); let topCard = 0;
  cards.forEach((c, i) => {
    const a = i ? k[i - 1] : 1, b = i < 2 ? k[i] : 0, hid = a <= 0 || b >= 1 || !near; if (c.hid !== hid) { c.hid = hid; c.style.visibility = hid ? 'hidden' : 'visible'; }
    if (a > .5) topCard = i; if (hid) return;
    const e = smooth(b), z = 2200 / (2200 + 500 * e), last = i === 2 ? smooth(clamp((p - 2.72) / .9)) : 0;
    move(c, 0, (1 - a) * (view.h - 20) - 70 * view.u * e * z - last * 40 * view.u, ` scale(${(z * (1 - .07 * last)).toFixed(4)})`); if (!c.soft) return;
    const o = ramp(.04, .7, b); c.soft.style.opacity = o; c.style.opacity = 1 - .35 * e;
  });
  cards.forEach((c, i) => { const on = near && i === topCard && p > -.35; if (c.on !== on) { c.on = on; c.classList.toggle('on', on); if (!on) c.demo?.reset(); } if (on) c.demo?.run(view.dt); });
  if (cards[1].on) frames.forEach((f, i) => move(f, mouse.sx * (i - 2.6) * 7 * view.u, mouse.sy * (i - 2.6) * 5 * view.u));
  if (work.half !== k[0] > .6) { work.half = k[0] > .6; work.classList.toggle('half', work.half); } plates[0].style.opacity = 1 - k[1]; plates[1].style.opacity = 1 - k[0]; work.dim = ramp(2.72, 3.6, p); workDark.style.opacity = .55 * work.dim;
});

/* ---------- 4. more projects ---------- */
const more = $('.more'), veil = $('.veil'), badge = $('.badge'), pjs = $$('.pj').map(el => ({ el, pic: $('.pj__pic > :first-child', el), y: 0 })), tag = { on: 0, x: 0, y: 0, s: 0 };
if (mouseUser && !calm) for (const a of $$('.pj__pic')) { const ink = !!$('.b2', a); a.addEventListener('pointerenter', e => { if (tag.s < .02) { tag.x = e.clientX; tag.y = e.clientY; } tag.on = 1; badge.classList.toggle('ink', ink); }); a.addEventListener('pointerleave', () => { tag.on = 0; }); }
part(more, (d, near) => {
  more.near = near; if (calm) return; move(veil, 0, d + view.h * (1 - .5 * (1 - ramp(-.55, .3, d / view.h))));
  for (const p of pjs) { const r = (p.y - d + 195 * view.u) / view.h; if (r > -.4 && r < 1.4) move(p.pic, 0, (r - .5) * -.10 * 390 * view.u); }
});

function moveBadge() {
  const on = tag.on && more.near; if (!on && tag.s < .01) { if (badge.on) { badge.on = false; badge.style.visibility = 'hidden'; } return; }
  tag.s = follow(tag.s, on ? 1 : 0, 12); tag.x = follow(tag.x, mouse.x, 14); tag.y = follow(tag.y, mouse.y, 14); if (!badge.on) { badge.on = true; badge.style.visibility = 'visible'; }
  move(badge, tag.x, tag.y, ` rotate(${clamp((mouse.x - tag.x) * .12, -18, 18).toFixed(1)}deg) scale(${tag.s.toFixed(3)})`);
}

/* ---------- 5. career, and the stamp that flies to About ---------- */
const jobs = $('.jobs'), rowsA = $$('.jobs > .rows > .row'), rowsB = $$('.glide .row'), glide = $('.glide'), glideIn = $('.rows', glide), post = $('.post'), reel = $('.post__reel'), C = { i: -1, y: 0, x: 0, py: 0, r: 7, s: 0, row: 1, top: 0 };
const career = $('.career');
part(career, (d, near) => {
  if (!near) return; const inJobs = d - C.top + mouse.y, over = mouseUser && mouse.seen && inJobs > 0 && inJobs < C.row * 4, i = clamp(Math.floor((over ? inJobs : d - C.top + view.h * .47) / C.row), 0, 3);
  if (i !== C.i) { C.i = i; [rowsA, rowsB].forEach(r => r.forEach((e, n) => e.classList.toggle('on', n === i))); reel.style.transform = `translateY(${-100 * i}%)`; }
  C.y = calm ? i * C.row : follow(C.y, i * C.row, 11); if (Math.abs(C.y - i * C.row) < .1) C.y = i * C.row; move(glide, 0, C.y); move(glideIn, 0, -C.y);
  const pw = post.offsetWidth, ph = post.offsetHeight, tx = over ? lerp(1165, 1318, mouse.x / view.w) * view.u : view.w - pw - (view.small ? 9 : 56) * view.u, x0 = C.x;
  C.x = follow(C.x || tx, tx, 9); C.py = follow(C.py, C.top + i * C.row + C.row / 2 - ph * .46, 8); C.r = follow(C.r, 7 + clamp((C.x - x0) / Math.max(view.dt, .004) * .012, -16, 16), 8); C.s = follow(C.s, $('.jobs > .rows').classList.contains('in') ? 1 : 0, 5);
  move(post, C.x, C.py, ` rotate(${C.r.toFixed(2)}deg) scale(${C.s.toFixed(3)})`);
});
const about = $('.about'), me = $('.me'), turn = $('.me__turn'), shade = $('.me__shade'), box = $('.about__box'), M = { x: 0, y: 0, vx: 0, vy: 0, grab: null, tilt: 0 };
turn.addEventListener('pointerdown', e => { M.grab = [e.clientX - M.x, e.clientY - M.y]; turn.setPointerCapture(e.pointerId); });
turn.addEventListener('pointermove', e => { if (!M.grab) return; const x = e.clientX - M.grab[0], y = e.clientY - M.grab[1], dt = Math.max(view.dt, .008); M.vx = (x - M.x) / dt; M.vy = (y - M.y) / dt; M.x = x; M.y = y; });
for (const k of ['pointerup', 'pointercancel']) turn.addEventListener(k, () => { M.grab = null; });
part(about, d => {
  if (calm) return; const f = clamp(1 - (-d - view.h * .10) / (view.h * .98)), e = smooth(f), dt = Math.min(view.dt, .033);
  if (!M.grab) { M.vx += (-M.x * 150 - M.vx * 15) * dt; M.vy += (-M.y * 150 - M.vy * 15) * dt; M.x += M.vx * dt; M.y += M.vy * dt; } M.tilt = follow(M.tilt, clamp(M.vx * .02, -22, 22), 10);
  const lift = Math.hypot(M.x, M.y) > 3 || M.grab ? 1 : 0, x = (1 - e) * view.w * (view.small ? .9 : .46) + M.x, y = -(1 - e) * view.h * .60 - Math.sin(Math.PI * e) * view.h * .05 + M.y;
  turn.style.transform = `perspective(1500px) translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) rotateX(${(38 * (1 - e)).toFixed(2)}deg) rotateY(${(-250 * (1 - e) + M.tilt).toFixed(2)}deg) rotate(${lerp(46, -5, e).toFixed(2)}deg) scale(${(lerp(1.3, 1, e) + .03 * lift).toFixed(3)})`;
  move(shade, x * .96, y + lerp(150, 26 + 20 * lift, e) * view.u, ` scale(${lerp(1.15, 1, e).toFixed(3)})`); shade.style.opacity = lerp(.12, .72, e * e);
}, 1);

/* ---------- 6. the sentence and the stamps ---------- */
const say = $('.say'), sayStage = $('.stage', say), sayText = $('.say__text'), saySoft = $('.soft'), sayDark = $('.say__dark'), hint = $('.say__hint'), stamps = $$('.stamps img');
const PLACE = [[1046, 92, -5, 1.2], [40, 204, -8, 1.05], [596, 128, 11, 1.32], [170, 560, 6, 1.1], [1000, 528, -4, .96], [1190, 664, 7, 1.26], [520, 700, -3, 1.0]], PLACE_S = [[196, 96, -5, 1.2], [14, 190, -8, 1.05], [90, 60, 9, 1.32], [24, 640, 6, 1.1], [176, 560, -4, .96], [190, 720, 7, 1.26], [40, 480, -3, 1.0]];
let sayLines = [], ghost = null, nextStamp = 0;
part(say, (d, near) => {
  if (calm) return; const P = d / view.h, n = sayLines.length, D = .5, S = n > 1 ? (1.18 - D) / (n - 1) : 0;
  sayLines.forEach((l, i) => { const q = clamp((P + .32 - i * S) / D), a = q < .5 ? smooth(q * 2) : 1 - smooth(q * 2 - 1); l.block.style.transformOrigin = q < .5 ? '0 50%' : '100% 50%'; l.block.style.transform = `scaleX(${a.toFixed(4)})`; const o = q < .5 ? 0 : 1; if (l.o !== o) { l.o = o; l.word.style.opacity = o; } });
  const set = view.small ? PLACE_S : PLACE, hh = view.small ? 844 : 864;
  stamps.forEach((s, i) => { const [x, y, r, v] = set[i], yy = y / hh * view.h + (1.5 - P) * v * view.h, on = near && yy < view.h + 20 && yy > -180 * view.u; if (s.on !== on) { s.on = on; s.style.visibility = on ? 'visible' : 'hidden'; } if (on) move(s, x * view.u, yy, ` rotate(${(r + (P - 1.5) * 7).toFixed(2)}deg)`); });
  const c = clamp((P - (say.pin - .02)) / .62); saySoft.style.opacity = ramp(0, .7, c); sayText.style.opacity = 1 - ramp(.25, .85, c); sayDark.style.opacity = .24 * c; say.dim = c; { const up = clamp((P - say.pin) * view.h / end.offsetHeight) * view.h * -.43; sayText.style.marginTop = ''; sayText.style.translate = saySoft.style.translate = `0 ${up.toFixed(2)}px`; } hint.style.opacity = ramp(.95, 1.15, P) * (1 - ramp(0, .2, c));
  if (ghost) { const on = near && P > .05 && c < .25 && ghost.in && mouse.seen ? 1 : 0; ghost.s = follow(ghost.s, on, 12); ghost.el.style.opacity = .26 * ghost.s; if (ghost.s > .01) move(ghost.el, mouse.x, mouse.y - Math.max(0, -d), ` translate(-50%,-50%) rotate(${ghost.r}deg)`); }
});
if (!calm) {
  // leave your own stamp
  const files = stamps.map(s => [s.getAttribute('src'), s.style.getPropertyValue('--w')]), pick = () => { nextStamp = (nextStamp + 1) % files.length; return files[nextStamp]; }, hits = [];
  if (mouseUser) { const el = new Image(), f = files[0]; el.src = f[0]; el.className = 'ghost'; el.alt = ''; el.style.setProperty('--w', f[1]); $('.stamps').append(el); ghost = { el, s: 0, r: -6, in: false }; sayStage.addEventListener('pointerenter', () => { ghost.in = true; }); sayStage.addEventListener('pointerleave', () => { ghost.in = false; }); } else hint.textContent = '[ tap to stamp ]';
  sayStage.addEventListener('click', e => {
    const r = sayStage.getBoundingClientRect(), el = new Image(), f = files[nextStamp], turnBy = ghost ? ghost.r : Math.random() * 22 - 11; el.src = f[0]; el.alt = ''; el.className = 'hit'; el.style.setProperty('--w', f[1]); el.style.left = `${e.clientX - r.left}px`; el.style.top = `${e.clientY - r.top}px`; el.style.setProperty('--r', `${turnBy}deg`); $('.stamps').append(el); hits.push(el); if (hits.length > 18) hits.shift().remove();
    sayText.classList.remove('knock'); void sayText.offsetWidth; sayText.classList.add('knock'); const g = pick(); if (ghost) { ghost.r = Math.round(Math.random() * 24 - 12); ghost.el.src = g[0]; ghost.el.style.setProperty('--w', g[1]); ghost.s = 0; }
  });
}

/* ---------- 7. the last screen ---------- */
const end = $('.end'), sign = $('.sign__in'), swing = { a: 0, v: 0 }, clock = $('.end time');
part(end, (d, near) => {
  if (calm || !near) return; const dt = Math.min(view.dt, .033), r = sign.parentElement.getBoundingClientRect(), cx = r.left + r.width / 2, close = mouse.seen ? clamp(1 - Math.hypot(mouse.x - cx, mouse.y - r.top - r.height / 2) / (r.width * 1.5)) : 0;
  swing.v += (-swing.a * 42 - swing.v * 2.1 + view.speed * 260 + close * clamp((mouse.x - mouse.ox) / Math.max(dt, .008) * .35, -500, 500)) * dt; swing.a = clamp(swing.a + swing.v * dt, -38, 38); sign.style.transform = `rotate(${swing.a.toFixed(3)}deg)`;
});
const tellTime = () => { clock.textContent = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }); }; tellTime(); setInterval(tellTime, 15000);

/* ---------- the top row ---------- */
const bar = $('.bar'), menu = $('.menu'), menuLinks = $$('a', menu), menuButtons = $$('.bar__menu'), tones = [], rows = $$('.bar__row').map(el => ({ el, id: null, tone: 'dark', clip: '' })), edge = { top: 14, h: 50 };
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return; const to = a.getAttribute('href'), el = to === '#top' ? 0 : $(to), n = a.dataset.card; if (el === null) return; e.preventDefault();
  const y = n && !calm ? work.getBoundingClientRect().top + scrollY + [.04, 1.27, 2.44][n] * view.h : to === '#top' ? 0 : to === '#contact' ? lenis.limit : el.getBoundingClientRect().top + scrollY + (to === '#about' ? 90 * view.u : to === '#career' ? 60 * view.u : n ? -76 : 0);
  lenis.scrollTo(y, { duration: clamp(.9 + Math.abs(y - lenis.scroll) / view.h * .12, 1, 2.4), easing: t => t < .5 ? 8 * t ** 4 : 1 - Math.pow(-2 * t + 2, 4) / 2, force: true });
});
// One copy of the menu lies over the part of the page at the very top, the other over the part that is coming in under it.
function paintRow(r, zone, from, to) {
  if (r.id !== zone.id || r.tone !== zone.tone) { r.el.classList.toggle('fades', r.id === zone.id); r.id = zone.id; if (r.tone !== zone.tone) { r.tone = zone.tone; r.el.dataset.tone = zone.tone; } }
  const H = edge.h, a = clamp(from - edge.top, 0, H), z = clamp(to - edge.top, 0, H), off = z <= a, c = off ? 'off' : `inset(${(a <= 0 ? -edge.top : a).toFixed(1)}px -50vw ${(z >= H ? -8 : H - z).toFixed(1)}px)`;
  if (r.clip !== c) { r.clip = c; r.el.style.visibility = off ? 'hidden' : 'visible'; if (!off) r.el.style.clipPath = c; }
  const k = zone.id === 'film' || zone.id === 'none' ? '' : zone.dark ? `rgb(${zone.dark[0].map(n => Math.round(n * (1 - zone.dark[1]))).join(' ')})` : 'on';
  if (r.k !== k) { r.k = k; r.el.style.setProperty('--b', k.startsWith('rgb') ? k : ''); }
}
const zone = (id, top, tone, dark) => ({ id, top, tone, dark }), plain = zone('none', 0, 'light');
function paintBar() {
  const y = view.y, list = [], lift = Math.min(0, fly.offsetHeight - view.h - y), m = film.m, s = film.s, v = y / view.h, END = edge.top + edge.h;
  const picture = !calm && v > WHEN.white[0] - .14 && v < WHEN.white[1] - .09 ? 'light' : cur === 2 && film.on ? 'paper' : 'dark';
  if (y < fly.offsetHeight) { if (s) list.push(zone('edge', lift, 'light')); list.push(zone('film', lift + m[0] * s, calm && y > view.h * .9 && cur === 2 ? 'paper' : picture)); if (s) list.push(zone('foot', lift + view.h - m[2] * s, 'light')); }
  for (const t of tones) if (t.top - y < END) list.push(zone(t.el, t.top - y, t.tone, t.el === work && work.dim ? [[255, 255, 255], .55 * work.dim] : t.el === say && say.dim ? [[249, 226, 225], .24 * say.dim] : null));
  let a = list[0] || plain, b = null; for (const z of list) { if (z.top <= edge.top) a = z; else if (z.top < END && !b) b = z; }
  paintRow(rows[0], a, 0, b ? b.top : END); paintRow(rows[1], b || a, b ? b.top : END, END);
  const over = !calm && v > .05 && v < .85; if (bar.over !== over) { bar.over = over; for (const r of rows) r.el.classList.toggle('over', over); }
  const half = y + view.h * .5, here = half > end.top || y > lenis.limit - 4 && y > view.h ? 4 : half > about.top ? 3 : half > career.top ? 2 : half > more.top ? 1 : half > sel.top ? 0 : -1;
  if (bar.here !== here) { bar.here = here; menuLinks.forEach((l, i) => { if (i === here) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current'); }); }
}

// the menu opens under its button
const openMenu = (on, back) => { bar.classList.toggle('open', on); menu.inert = !on; for (const b of menuButtons) { b.setAttribute('aria-expanded', on); b.firstElementChild.textContent = on ? 'Close' : 'Menu'; } if (back) menuButtons[0].focus(); };
for (const b of menuButtons) b.addEventListener('click', () => openMenu(!bar.classList.contains('open')));
addEventListener('keydown', e => { if (e.key === 'Escape' && bar.classList.contains('open')) openMenu(false, true); });
document.addEventListener('pointerdown', e => { if (bar.classList.contains('open') && !e.target.closest('.bar')) openMenu(false); });
for (const l of menuLinks) l.addEventListener('click', () => openMenu(false));

/* ---------- things that play once, when they come into view ---------- */
$$('[data-sweep]').forEach(g => $$(g.tagName === 'OL' ? '.row' : '.l', g).forEach((l, i) => l.style.setProperty('--n', i)));
const see = (els, share) => { const o = new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { e.target.classList.add('in'); o.unobserve(e.target); } }, { threshold: share }); els.forEach(e => o.observe(e)); };

/* ---------- sizes ---------- */
let splitAt = 0;
function measure() {
  const w = root.clientWidth; view.small = innerWidth <= 760; view.w = w; view.h = $('.stage').clientHeight; view.u = view.small ? innerWidth / 390 : Math.min(innerWidth, 2100) / 1536;
  if (splitAt !== w) { splitAt = w; $$('[data-lines]').forEach(p => splitLines(p)); if (!calm) sayLines = splitLines(sayText, true); }
  end.style.setProperty('--foot', `${end.offsetHeight}px`); say.pin = (say.offsetHeight - view.h - end.offsetHeight) / view.h;
  for (const p of parts) { const r = p.el.getBoundingClientRect(); p.top = r.top + scrollY; p.size = r.height; }
  for (const el of [sel, more, career, about, end]) el.top = el.getBoundingClientRect().top + scrollY; for (const p of pjs) p.y = p.el.offsetTop; C.row = rowsA[0].offsetHeight; C.top = jobs.offsetTop;
  tones.length = 0; $$('main [data-tone], .end').forEach(e => tones.push({ el: e, top: e.getBoundingClientRect().top + scrollY, tone: e.dataset.tone })); tones.sort((a, b) => a.top - b.top);
  for (const d of demos) d.size();
  film.m = view.small ? [62, 12 * view.u, 78 * view.u] : [64, 60 * view.u, 104 * view.u];
  for (const t of [...small.map(x => [x, x.el]), ...names.map(n => [n, n])]) { t[0].x = t[1].offsetLeft + t[1].offsetWidth / 2; t[0].y = t[1].offsetTop + t[1].offsetHeight / 2; }
  edge.top = rows[0].el.offsetTop; edge.h = rows[0].el.offsetHeight;
  if (hero && (hero.w !== w || hero.h !== view.h)) { hero.w = w; hero.h = view.h; quality.apply(); }
}
let pending = 0; new ResizeObserver(() => { cancelAnimationFrame(pending); pending = requestAnimationFrame(measure); }).observe(document.body); addEventListener('resize', measure);

/* ---------- the loop ---------- */
let last = performance.now();
function tick(now) {
  requestAnimationFrame(tick); view.now = now; view.raw = now - last; view.dt = Math.min(.05, view.raw / 1000); last = now; view.t += view.dt; lenis.raf(now);
  const y = lenis.scroll, sp = view.dt ? (y - view.y) / view.h / view.dt : 0; view.y = y; view.speed = follow(view.speed, clamp(sp, -6, 6), 12);
  mouse.sx = follow(mouse.sx, mouse.x / view.w * 2 - 1, 3.2); mouse.sy = follow(mouse.sy, mouse.y / view.h * 2 - 1, 3.2);
  for (const p of parts) { const near = y + view.h * (1 + p.margin) > p.top && y - view.h * .1 < p.top + p.size; if (near || p.live) p.run(y - p.top, near); p.live = near; }
  moveBadge(); paintBar(); mouse.ox = mouse.x;
}

/* ---------- start ---------- */
async function start() {
  bar.classList.add('wait');
  try { const font = await (await fetch('js/letters.json')).json(); hero = makeHero(sky, font, innerWidth <= 760 ? 30000 : 60000, $('.fly__say').textContent); } catch (e) { console.warn('The 3D opening could not start.', e); hero = null; }
  root.classList.add(hero ? 'gl' : 'flat'); await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]);
  measure(); for (const i of $$('.shot img')) i.decode().catch(() => {}); see($$('[data-sweep], .pj'), .22); see([sel], .3); if (calm) for (const d of demos) d.finish(); else twin.finish(); see([end], .42);
  requestAnimationFrame(t => { last = t; if (!hero) opened = 1; setTimeout(() => bar.classList.remove('wait'), calm || !hero ? 0 : 900); tick(t); });
}
sky.addEventListener('webglcontextlost', e => { e.preventDefault(); hero = null; root.classList.replace('gl', 'flat'); });
start(); window.site = { lenis, view, quality, show, get hero() { return hero; }, open: () => { opened = 1; openAt = 1; } };
