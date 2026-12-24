import { DASH, HOT } from './pen.js';
import { TIE } from './route.js';
import { TAU, clamp, easeInOut, mix, smooth } from './util.js';

/* The engine under the hood: the page's own drawing, made solid. Seen from the front it is line for
   line the flat one (760 × 820 units, the centre at 380, 410); the third number gives each corner a
   place in depth. y runs down, as it does on the page, and z comes towards the reader. */
const LEAN = 24 * Math.PI / 180;                       // how far each bank of cylinders leans out
const SLOPE = [0.8137, -0.5812, 216.2];                // the plane of the case's sloping side, on the right
const FRONT = 168;                                     // the plane the belt runs in
const HOME = { yaw: 0.36, pitch: -0.2 };
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];

/* the case: its corners, front to back */
const A = [-130, -190, 103], B = [130, -190, 103], C = [230, -50, 50], D = [230, 190, 50], E = [-230, 190, 50], F = [-230, -50, 50];
const P = [-80, -50, 130], Q = [80, -50, 130], R = [80, 190, 130], S = [-80, 190, 130], BACK = -120;
const back = (p) => [p[0], p[1], BACK], flat = (...p) => p.flat();
const CASE = [
  flat(A, B, Q, P), flat(F, A, P, S, E), flat(P, Q, R, S), flat(B, C, D, R, Q),
  flat(A, B, back(B), back(A)), flat(A, F, back(F), back(A)), flat(B, C, back(C), back(B)), flat(F, E, back(E), back(F)), flat(C, D, back(D), back(C)),
  flat(E, S, R, D, back(D), back(E)), flat(back(A), back(B), back(C), back(D), back(E), back(F))
];
const CASE_EDGES = [
  [A, B], [B, C], [C, D], [D, R], [R, S], [S, E], [E, F], [F, A], [A, P], [B, Q], [P, Q], [P, S], [Q, R],
  ...[A, B, C, D, E, F].map((p) => [p, back(p)]), ...[A, B, C, D, E, F].map((p, i, l) => [back(p), back(l[(i + 1) % 6])])
].map((e) => e.flat());

// the plate that carries the pulleys, under the case
const PLATE = [-196, 189, 196, 189, 178, 262, 112, 356, 68, 356, -178, 262];
const PULLEYS = [{ x: 0, y: 250, r: 56, hub: 16 }, { x: -150, y: 230, r: 34, hub: 10 }, { x: 150, y: 230, r: 34, hub: 10 }, { x: 90, y: 330, r: 22, hub: 6 }];

const bend = (a, b, c, d, n = 18) => {                 // a cubic curve as x, y, z in a row
  const out = [];
  for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; for (let k = 0; k < 3; k++) out.push(u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]); }
  return out;
};
const HOSES = [
  bend([-226, 10, -10], [-290, 10, -10], [-300, 60, 30], [-342, 60, 50]),
  bend([-226, 50, -40], [-280, 50, -40], [-288, 90, 10], [-342, 92, 40]),
  bend([-226, 90, -70], [-270, 90, -70], [-276, 120, -20], [-342, 122, 24])
];

/* Every part waits somewhere else before the engine is put together: how far off, and when it comes. */
const PARTS = {
  case: { away: [0, 0, 0], from: 0, to: 0.01 },
  intake: { away: [0, -170, -20], from: 0.34, to: 0.74 },
  fan: { away: [0, -250, 120], from: 0.42, to: 0.84 },
  hoses: { away: [-190, 10, 40], from: 0.36, to: 0.76 },
  gauge: { away: [190, 30, 90], from: 0.5, to: 0.88 }
};
[-1, 1].forEach((s) => [0, 1, 2, 3].forEach((i) => {
  PARTS['cyl' + s + i] = { away: [s * Math.sin(LEAN) * 230, -Math.cos(LEAN) * 230, 0], from: 0.1 + i * 0.05 + (s > 0 ? 0.03 : 0), to: 0.5 + i * 0.05 };
}));
PULLEYS.forEach((p, i) => { PARTS['pulley' + i] = { away: [p.x * 0.3, 20, 230 + i * 30], from: 0.2 + i * 0.04, to: 0.58 + i * 0.04 }; });        // in place before the thread gets there

// Where each label's dashed lead meets its part.
const LEADS = [['fan', 32, -382, 30], ['hoses', -334, 60, 50], ['cyl10', 214, -176, 60], ['gauge', 306, 84, 62], ['pulley3', 104, 348, FRONT]];

export class Engine {
  constructor(labels) {
    this.labels = labels;
    this.yaw = HOME.yaw; this.pitch = HOME.pitch; this.vyaw = this.vpitch = 0; this.held = false; this.idle = 0;
    this.run = 0; this.turned = 0; this.built = 0; this.time = 0;
    this.body = new Array(12).fill(0); this.m = new Array(12).fill(0);
    this.on = false;
  }

  // box: the flat drawing's place on the page
  place(box, mainRect) {
    this.box = box; this.k = box.w / 760;
    this.cx = box.x + box.w / 2; this.cy = box.y + box.h / 2;
    this.top = box.y - 200; this.bottom = box.y + box.h + 120;
    this.ends = this.labels.map((el) => {
      if (!el.getClientRects().length) return null;
      const r = el.getBoundingClientRect();
      return { l: r.left - mainRect.left, r: r.right - mainRect.left, t: r.top - mainRect.top, b: r.bottom - mainRect.top };
    });
  }

  grab(dx, dy) { this.vyaw = dx; this.vpitch = dy; this.turn(dx, dy); this.idle = 0; }
  turn(dx, dy) { this.yaw = clamp(this.yaw + dx, -1.35, 1.35); this.pitch = clamp(this.pitch + dy, -0.85, 0.5); }

  // built: 0 to 1, how far it has been put together; belt: how much of the belt has been laid
  update(dt, now, built, belt, look) {
    if (!this.held) {
      this.turn(this.vyaw, this.vpitch);
      this.vyaw *= Math.exp(-dt * 4); this.vpitch *= Math.exp(-dt * 4); this.idle += dt;
      const home = smooth(1.6, 4, this.idle) * (1 - Math.exp(-dt * 1.4));
      this.yaw += (HOME.yaw - this.yaw) * home; this.pitch += (HOME.pitch - this.pitch) * home;
    }
    const on = belt > 0.995 ? 1 : 0;
    this.run += (on - this.run) * (1 - Math.exp(-dt * (on ? 1.3 : 5)));
    this.turned += dt * this.run; this.built = built; this.time = now;
    const { run, k, body } = this, loose = 1 - built;
    const a = this.yaw - look.x * 0.12 + Math.sin(now * 0.35) * 0.045 + loose * 0.7, b = this.pitch + look.y * 0.08 - loose * 0.14;
    const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    const r = [ca, 0, sa, sb * sa, cb, -sb * ca, -cb * sa, sb, cb * ca];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) body[i * 4 + j] = r[i * 3 + j] * k;
    body[3] = this.cx + Math.sin(now * 61) * 0.45 * run; body[7] = this.cy + Math.sin(now * 47) * 0.7 * run; body[11] = 0;
  }

  // Work on one part: puts the pen where that part is just now.
  part(pen, name) {
    const p = PARTS[name], e = 1 - easeInOut((this.built - p.from) / Math.max(0.001, p.to - p.from)), { body, m } = this;
    for (let i = 0; i < 12; i++) m[i] = body[i];
    for (let i = 0; i < 3; i++) m[i * 4 + 3] += (body[i * 4] * p.away[0] + body[i * 4 + 1] * p.away[1] + body[i * 4 + 2] * p.away[2]) * e;
    pen.move(m); pen.strong = 1;
    return e;
  }
  // a thin dashed line back to where a loose part belongs
  guide(pen, name, e, x, y, z) {
    if (e < 0.03) return;
    const a = PARTS[name].away; pen.strong = Math.min(1, e * 3) * 0.6;
    pen.edge(x, y, z, x - a[0] * e, y - a[1] * e, z - a[2] * e, DASH); pen.strong = 1;
  }

  draw(pen) {
    const t = this.turned; let e;
    // case, with its bolts and the ribs down its sides
    this.part(pen, 'case');
    CASE.forEach((c) => pen.face(c)); CASE_EDGES.forEach((l) => pen.edge(...l));
    slab(pen, PLATE, 58, 74);
    for (const s of [-1, 1]) {
      const u = [0.8825, 0, -0.4706 * s];
      for (const y of [-30, 170]) pen.circle(s * 210, y, 61.5, 5, u, Y, { n: 14 });
      for (let z = -90; z <= 20; z += 22) pen.edge(s * 230.5, -20, z, s * 230.5, 160, z);
    }
    pen.circle(0, 70, 130.5, 44, X, Y, { n: 48 }); pen.circle(0, 70, 130.5, 37, X, Y, { n: 44 });

    // two banks of four cylinders
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const name = 'cyl' + s + i, up = [s * Math.sin(LEAN), -Math.cos(LEAN), 0], side = [Math.cos(LEAN), s * Math.sin(LEAN), 0];
      const out = (i % 2 ? 33 : -39) * -s, z = i < 2 ? 40 : -50, at = (d, w = 0) => [s * 150 + side[0] * (out + w) + up[0] * d, -120 + side[1] * (out + w) + up[1] * d];
      e = this.part(pen, name);
      // it stands on the sloping side of the case, so its foot is an oval
      const c = at(0), n = [SLOPE[0] * s, SLOPE[1]], rise = n[0] * up[0] + n[1] * up[1];
      const low = (SLOPE[2] - n[0] * c[0] - n[1] * c[1]) / rise + 1.5, tilt = -(n[0] * side[0] + n[1] * side[1]) / rise, foot = at(low), top = at(140);
      if (pen.bar([...foot, z], [...top, z], 31, side, Z, { slant: tilt, rings: [128, 100, 92, 84].map((d) => [...at(d), z]) })) pen.circle(...at(140.5), z, 11, side, Z, { n: 18 });
      if (i < 2) { const p = at(low + 27); pen.circle(...p, z + 32, 12, side, up, { fill: true, light: 0.02, n: 24 }); pen.circle(...p, z + 32.5, 6.5, side, up, { n: 18 }); }
      this.guide(pen, name, e, ...foot, z);
    }

    // intake
    e = this.part(pen, 'intake');
    solid(pen, -22, -212, -40, 22, -190, 40); solid(pen, -50, -290, -75, 50, -210, 75);
    for (const y of [-270, -250, -230]) { pen.edge(-35, y, 75.5, 35, y, 75.5); for (const s of [-1, 1]) pen.edge(s * 50.5, y, -60, s * 50.5, y, 60); }
    this.guide(pen, 'intake', e, 0, -190, 0);

    // the fan that feeds it
    e = this.part(pen, 'fan');
    pen.curve([0, -350, 0, 0, -290, 0], 7);
    fan(pen, 0, -350, -24, 30, 27, 44); pen.circle(0, -350, 8, 27, X, Y, { fill: true });
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + t * 11, c = Math.cos(a), d = Math.sin(a); pen.edge(c * 5, -350 + d * 5, 14, c * 25, -350 + d * 25, 14); }
    pen.dot(0, -350, 16, 5);
    this.guide(pen, 'fan', e, 0, -306, 0);

    // queues: messages running in through three hoses
    this.part(pen, 'hoses');
    HOSES.forEach((h, i) => {
      pen.curve(h, 9);
      const n = h.length / 3 - 1, [x, y, z] = [h[n * 3], h[n * 3 + 1], h[n * 3 + 2]];
      pen.circle(x, y, z, 9, [0.25, 0, 0.97], Y, { fill: true, n: 20 });
      for (let j = 0; j < 3; j++) {
        const u = (1 - ((j / 3 + i * 0.13 + t * 0.34 + this.time * 0.04) % 1)) * n, k = Math.min(n - 1, u | 0), w = u - k, g = (c) => mix(h[k * 3 + c], h[k * 3 + 3 + c], w);
        pen.dot(g(0), g(1), g(2) + 9.5, 4.2 * smooth(0, 0.8, u) * smooth(n, n - 0.8, u));
      }
    });

    // health: a dial on the right-hand side
    e = this.part(pen, 'gauge');
    pen.curve([228, 60, 10, 280, 60, 36], 7);
    pen.bar([280, 60, 40], [280, 60, 62], 40, X, Y); pen.circle(280, 60, 62.5, 34, X, Y, { n: 44 });
    for (let i = 0; i <= 8; i++) { const a = Math.PI * (0.8 + i / 8 * 1.4), c = Math.cos(a), d = Math.sin(a), l = i % 4 ? 28 : 24; pen.edge(280 + c * l, 60 + d * l, 63, 280 + c * 32, 60 + d * 32, 63); }
    const w = Math.PI * (0.8 + 1.4 * (0.12 + this.run * (0.52 + 0.04 * Math.sin(this.time * 7.3) + 0.02 * Math.sin(this.time * 17))));
    pen.width *= 1.5; pen.edge(280 - Math.cos(w) * 6, 60 - Math.sin(w) * 6, 66, 280 + Math.cos(w) * 27, 60 + Math.sin(w) * 27, 66, HOT); pen.width /= 1.5;
    this.guide(pen, 'gauge', e, 240, 60, 30);

    // pulleys: the thread runs in their grooves
    PULLEYS.forEach((p, i) => {
      e = this.part(pen, 'pulley' + i);
      const r = p.r - 2.6, a = t * 340 / p.r;
      pen.curve([p.x, p.y, 74, p.x, p.y, FRONT - 11], 5);
      pen.bar([p.x, p.y, FRONT - 11], [p.x, p.y, FRONT + 11], r, X, Y); pen.circle(p.x, p.y, FRONT + 11.5, p.hub, X, Y, { n: 24 });
      const holes = p.r > 40 ? 5 : 3, d = (r + p.hub) / 2;
      for (let j = 0; j < holes; j++) { const b = a + j / holes * TAU; pen.circle(p.x + Math.cos(b) * d, p.y + Math.sin(b) * d, FRONT + 11.5, (r - p.hub) * 0.2, X, Y, { n: 14 }); }
      this.guide(pen, 'pulley' + i, e, p.x, p.y, FRONT - 11);
    });

    // the labels are ordinary page text; a dashed line runs from each to the part it names
    const shown = smooth(0.94, 1, this.built);
    if (shown > 0) LEADS.forEach(([name, x, y, z], i) => {
      const b = this.ends[i]; if (!b) return;
      this.part(pen, name);
      const q = pen.put(x, y, z).slice(); pen.strong = shown;
      pen.move(PAGE); pen.dot(q[0], q[1], q[2], 2.6);
      pen.edge(clamp(q[0], b.l + 8, b.r - 8), clamp(q[1], b.t, b.b), 0, q[0], q[1], q[2], DASH);
    });
  }

  // Lay the page's thread round the pulleys, and draw up the thread on either side to meet it.
  // Only points a to b have been freshly laid out this frame.
  belt(thread, g, a, b) {
    const { body: m, box, k, i0, i1 } = this, d = thread.at;
    const move = (i, p) => {
      const x = (g.px[i] - box.x) / k - 380, y = (g.py[i] - box.y) / k - 410;
      for (let c = 0; c < 3; c++) p[c] = m[c * 4] * x + m[c * 4 + 1] * y + m[c * 4 + 2] * FRONT + m[c * 4 + 3];
      return p;
    };
    for (let i = Math.max(a, i0); i <= Math.min(b, i1); i++) { const o = thread.o(i), p = move(i, PT); d[o] = p[0]; d[o + 1] = p[1]; d[o + 2] = p[2]; }
    for (const [end, way] of [[i0, -1], [i1, 1]]) {
      const p = move(end, PT), off = [p[0] - g.x[end], p[1] - g.y[end], p[2] - g.z[end]];
      for (let j = 1; j < TIE; j++) {
        const i = end + way * j, w = 1 - smooth(0, TIE, j); if (i < a || i > b) continue;
        const o = thread.o(i); for (let c = 0; c < 3; c++) d[o + c] += off[c] * w;
      }
    }
  }
}
const PAGE = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], PT = [0, 0, 0];

function solid(pen, x0, y0, z0, x1, y1, z1) {
  const v = (i) => [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0];
  [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]].forEach((f) => pen.face(f.flatMap(v)));
  [[0, 1], [1, 3], [3, 2], [2, 0], [4, 5], [5, 7], [7, 6], [6, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(([a, b]) => pen.edge(...v(a), ...v(b)));
}
// a flat plate: its outline as x, y in a row, from z0 to z1
function slab(pen, c, z0, z1) {
  const n = c.length / 2, at = (z) => Array.from({ length: n }, (_, i) => [c[i * 2], c[i * 2 + 1], z]), a = at(z0), b = at(z1);
  pen.face(b.flat()); pen.outline(b.flat()); pen.outline(a.flat());
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; pen.face([...a[i], ...a[j], ...b[j], ...b[i]]); pen.edge(...a[i], ...b[i]); }
}
// the fan's round housing, open at the front
function fan(pen, x, y, z0, z1, r0, r1) {
  const p = (r, t, z) => [x + Math.cos(t) * r, y + Math.sin(t) * r, z], [m, w] = pen.facing([x, y, z1], r1, X, Y);
  for (let i = 0; i < 20; i++) {
    const a = i / 20 * TAU, b = (i + 1) / 20 * TAU;
    pen.face([...p(r0, a, z1), ...p(r1, a, z1), ...p(r1, b, z1), ...p(r0, b, z1)]);
    pen.face([...p(r1, a, z0), ...p(r1, a, z1), ...p(r1, b, z1), ...p(r1, b, z0)], 0.02);
  }
  pen.circle(x, y, z1, r0, X, Y); pen.circle(x, y, z1, r1, X, Y, { n: 48 });
  if (w) { pen.bow([x, y, z0], r1, X, Y, m, w, 48); for (const t of [m - w, m + w]) pen.edge(...p(r1, t, z0), ...p(r1, t, z1)); }
}
