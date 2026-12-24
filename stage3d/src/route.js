import { DEPTH } from './letters.js';
import { clamp, mix, smooth } from './util.js';

/* The thread's route in depth. main.js plans it across the page in x and y; here it gets even
   samples and a height: over and under the letters of the name, flat on the page everywhere else,
   and under the page wherever there are words. */
export function route(T, letters, r, max) {
  const step = Math.max(3, T.total / (max - 4)), n = Math.ceil(T.total / step) + 1;
  const g = {
    n, step, r,
    x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n),
    thick: new Float32Array(n).fill(1),                // 0 where something else draws the cord
    paper: new Uint8Array(n),                          // 1 where it lies on the page and can dip under it
    pin: new Uint8Array(n)                             // 1 where a letter holds it
  };
  for (let i = 0, j = 0; i < n; i++) {
    const s = Math.min(i * step, T.total);
    while (j < T.lens.length - 2 && T.lens[j + 1] < s) j++;
    const k = clamp((s - T.lens[j]) / Math.max(1e-6, T.lens[j + 1] - T.lens[j]), 0, 1);
    g.x[i] = mix(T.xs[j], T.xs[j + 1], k); g.y[i] = mix(T.ys[j], T.ys[j + 1], k); g.z[i] = r * 0.9;
  }
  (T.gaps || []).forEach((q) => blank(g, q));
  lace(g, letters, Math.min(n, Math.ceil(T.heroEnd / step)));
  dip(g, T);
  return g;
}

// Hand a stretch of the thread over to something that draws it itself.
export function blank(g, f) {
  for (let i = Math.ceil(f.start / g.step); i <= f.end / g.step && i < g.n; i++) g.thick[i] = 0;
}

// Sewn through the name: each time the cord meets a letter it takes the other side, and it changes
// sides only where there is an opening wide enough to go through.
function lace(g, letters, end) {
  const { r, step } = g, over = letters.coverage(r + 1.5), D = letters.list[0].fs * DEPTH, runs = [];
  for (let i = 0; i < end; i++) {
    const c = over(g.x[i], g.y[i]), q = runs[runs.length - 1];
    if (q && q.c === c) q.b = i; else runs.push({ c, a: i, b: i });
  }
  for (let k = 1; k < runs.length - 1; k++) {
    if (!runs[k].c && (runs[k].b - runs[k].a) * step < r * 1.1) { runs[k - 1].b = runs[k + 1].b; runs.splice(k, 2); k--; }
  }
  const front = g.front = r * 1.08, back = g.back = -D - r * 1.08;
  let side = 1;
  runs.forEach((q) => { if (q.c) { q.level = side > 0 ? front : back; side = -side; } });
  const air = (i) => Math.sin(i * step * 0.0065) * r * 2.2;        // in the open it drifts a little
  runs.forEach((q, k) => {
    const a = runs[k - 1], b = runs[k + 1], len = q.b - q.a + 1, held = a && a.c, next = b && b.c;
    for (let i = q.a; i <= q.b; i++) {
      const u = (i - q.a + 0.5) / len;
      if (q.c) {
        const swell = Math.min(r * 1.6, len * step * 0.06) * Math.sin(Math.PI * u);
        g.z[i] = q.level + (q.level > 0 ? swell : -swell); g.pin[i] = 1;
      } else if (held && next) {
        const z = mix(a.level, b.level, smooth(0, 1, u)), loose = smooth(120, 300, len * step) * Math.sin(Math.PI * u);
        g.z[i] = mix(z, z * 0.2 + air(i), loose);
        if (len * step < 120) g.pin[i] = 1;
      } else {
        const e = 110 / step, wa = held ? 1 - smooth(0, e, i - q.a) : 0, wb = next ? 1 - smooth(0, e, q.b - i) : 0;
        g.z[i] = (held ? a.level : 0) * wa + (next ? b.level : 0) * wb + air(i) * (1 - wa) * (1 - wb);
      }
    }
  });
  g.laced = runs.reduce((m, q) => (q.c ? q.b : m), 0);
}

// Words on the page: the cord goes under the page just before them and comes up just after.
function dip(g, T) {
  const { r, step, n } = g, from = g.laced, bin = 200, bins = {}, pad = r + 3, under = new Uint8Array(n);
  (T.textBoxes || []).forEach((b) => { for (let k = Math.floor((b[1] - 20) / bin); k <= Math.floor((b[3] + 20) / bin); k++) (bins[k] = bins[k] || []).push(b); });
  for (let i = from; i < n; i++) {
    const list = bins[Math.floor(g.y[i] / bin)]; if (!list) continue;
    for (const b of list) if (g.x[i] > b[0] - pad && g.x[i] < b[2] + pad && g.y[i] > b[1] - pad && g.y[i] < b[3] + pad) { under[i] = 1; break; }
  }
  const ramp = Math.round(16 / step);
  for (let i = from; i < n; i++) {
    let near = 0;
    for (let k = -ramp; k <= ramp; k++) if (under[i + k]) near = Math.max(near, 1 - Math.abs(k) / (ramp + 1));
    const page = i * step > T.heroEnd;
    g.paper[i] = near > 0 || page ? 1 : 0;
    g.z[i] = mix(page ? r * 0.9 : g.z[i], -r * 1.5, smooth(0, 1, near) * (page ? 1 : smooth(0, 60, i - from)));
  }
}
