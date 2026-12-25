import { clamp, mix, smooth } from './util.js';

/* The thread's way through space. main.js plans it across the page and says how far in front of the
   page or behind it each anchor lies; here it becomes evenly spaced points in space. */
export function route(T, stage, max, elsewhere, belt, wide) {
  const step = Math.max(4, T.total / (max - 4)), n = Math.min(max, Math.ceil(T.total / step) + 1);
  const g = {
    n, step,
    x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n),
    px: new Float32Array(n), py: new Float32Array(n),  // where it is seen on the page
    shown: new Uint8Array(n).fill(1),                  // 0 where something else draws it
    under: new Uint8Array(n),                          // 1 where it can go under the page
    paper: new Uint8Array(n),                          // 1 where its shadow falls on something pale
    free: new Float32Array(n),                         // how freely it moves, 0 to 1
    deep: new Float32Array(n),                         // how far it may swing back behind the page, 0 to 1
    busy: new Uint8Array(n)                            // 1 where the yo-yo would sit on words
  };
  const heroEnd = Math.min(n, Math.ceil(T.heroEnd / step)), top = stage.top;
  const bands = T.bands.map((el, i) => {
    const r = el.getBoundingClientRect();
    return { end: T.bandEnd[i], top: r.top + window.scrollY - top, bottom: r.bottom + window.scrollY - top, pale: isPale(el), sway: SWAY[el.id] };
  });

  for (let i = 0, j = 0, b = 0; i < n; i++) {
    const s = Math.min(i * step, T.total);
    while (j < T.lens.length - 2 && T.lens[j + 1] < s) j++;
    while (b < bands.length - 1 && s > bands[b].end) b++;
    const k = clamp((s - T.lens[j]) / Math.max(1e-6, T.lens[j + 1] - T.lens[j]), 0, 1);
    g.px[i] = mix(T.xs[j], T.xs[j + 1], k); g.py[i] = mix(T.ys[j], T.ys[j + 1], k); g.z[i] = mix(T.zs[j], T.zs[j + 1], k);
    const band = bands[b], in3d = i < heroEnd;
    g.under[i] = in3d ? 0 : 1; g.deep[i] = smooth(0, 240, T.heroEnd - s);
    g.paper[i] = band.pale ? 1 : 0;
    const room = Math.min(g.px[i], stage.W - g.px[i]) / Math.min(150, stage.W * 0.2);          // by the edge of the screen it swings less, so it stays in view
    g.free[i] = in3d ? mix(0.3, 1, smooth(0, 1, room)) : band.sway === undefined ? 0.55 : band.sway;
  }
  elsewhere.forEach((q) => hide(g, q));
  const near = g.near = words(g, T, wide);
  if (belt) {                                          // held by the engine, well clear of the page
    const a = Math.max(0, Math.floor(belt.start / step) - TIE), b = Math.min(n - 1, Math.ceil(belt.end / step) + TIE);
    for (let i = a; i <= b; i++) { g.under[i] = near[i] = 0; if (i >= a + TIE && i <= b - TIE) g.free[i] = 0; }
  }
  loosen(g);
  // On the page it lies just above the paper, lifts off where nothing holds it, and dips under words.
  const last = heroEnd > 0 ? g.z[heroEnd - 1] : 0;     // it comes down to the page gently after the hero
  for (let i = 0; i < n; i++) {
    const up = i < heroEnd ? g.z[i] : mix(last, 3 + g.free[i] * (16 + 9 * Math.sin(i * step * 0.011)), smooth(0, 70, i - heroEnd));
    g.z[i] = near[i] ? mix(Math.max(2, up), -14, smooth(0, 1, near[i])) : up;
    if (near[i] && i < heroEnd) g.under[i] = 1;
  }
  soften(g.z, 5); soften(g.z, 5);

  // The plan says where each point is seen by someone looking straight at it. Move it out along that
  // line of sight, so its depth shows as size, focus and movement and never spoils the drawing.
  for (let i = 0; i < n; i++) {
    const k = (stage.D - g.z[i]) / stage.D, ex = stage.W / 2;
    const ey = mix(stage.vh / 2, g.py[i] - stage.vh * 0.1, smooth(0, 300, i * step - T.heroEnd));
    g.x[i] = ex + (g.px[i] - ex) * k; g.y[i] = ey + (g.py[i] - ey) * k;
  }
  return g;
}

// How freely it moves in each section: not at all on the road, where it is the line you drive along.
const SWAY = { experience: 0, projects: 0.3, capabilities: 0.14 };
export const TIE = 85;                                 // points on either side of the belt that are drawn up to it

function isPale(el) {
  const c = getComputedStyle(el).backgroundColor.match(/[\d.]+/g) || [0, 0, 0];
  return c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11 > 128;
}

// A stretch of the thread that something else draws.
function hide(g, f) {
  for (let i = Math.max(0, Math.ceil(f.start / g.step)); i <= f.end / g.step && i < g.n; i++) { g.shown[i] = 0; g.free[i] = 0; }
}

// The thread never runs across words: it goes under the page just before them and comes up after.
// How close each point is to one, from 0 to 1 on top of it. Also notes where something `wide` px across would cover one.
function words(g, T, wide) {
  const { step, n } = g, bin = 200, bins = {}, pad = 5, near = new Float32Array(n), ramp = Math.round(28 / step), r = wide / 2;
  (T.textBoxes || []).forEach((b) => { for (let k = Math.floor((b[1] - r - 4) / bin); k <= Math.floor((b[3] + r + 4) / bin); k++) (bins[k] = bins[k] || []).push(b); });
  const covers = (b, x, y) => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - y, 0, y - b[3])) < r;
  for (let i = 0; i < n; i++) {
    const list = bins[Math.floor(g.py[i] / bin)], x = g.px[i], y = g.py[i];
    if (list && list.some((b) => covers(b, x, y))) g.busy[i] = 1;
    if (!list || !list.some((b) => x > b[0] - pad && x < b[2] + pad && y > b[1] - pad && y < b[3] + pad)) continue;
    for (let k = -ramp; k <= ramp; k++) if (i + k >= 0 && i + k < n) near[i + k] = Math.max(near[i + k], 1 - Math.abs(k) / (ramp + 1));
  }
  for (let i = 0; i < n; i++) if (near[i]) g.free[i] = 0;
  return near;
}

// Whatever holds the thread also steadies it for a while on either side.
function loosen(g) {
  const { free, n, step } = g, reach = 170, out = new Float32Array(n); let d = 0;
  for (let i = 0; i < n; i++) { d = free[i] === 0 || i === 0 ? 0 : d + step; out[i] = d; }
  d = 1e4;
  for (let i = n - 1; i >= 0; i--) { d = free[i] === 0 ? 0 : d + step; out[i] = Math.min(out[i], d); }
  soften(free, 20);
  for (let i = 0; i < n; i++) free[i] *= smooth(0, reach, out[i]);
}

// Each value becomes the average of its neighbours, r to either side.
function soften(v, r) {
  const n = v.length, from = v.slice(); let sum = 0, k = 0;
  for (let i = -r; i < n; i++) {
    if (i + r < n) { sum += from[i + r]; k++; }
    if (i - r > 0) { sum -= from[i - r - 1]; k--; }
    if (i >= 0) v[i] = sum / k;
  }
}
