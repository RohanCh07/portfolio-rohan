import { clamp, mix, smooth } from './util.js';

/* The cord as a string. Waves run along it when the pointer brushes past, and it stays put where
   something holds it: a letter, a sticker, the page. */
const NODE = 4;                                        // one moving node every NODE samples

export class Strung {
  build(g) {
    this.g = g;
    const h = this.h = NODE * g.step, m = this.m = Math.ceil(g.n / NODE) + 1;
    ['ox', 'oy', 'vx', 'vy'].forEach((k) => { this[k] = new Float32Array(m); });
    const held = (i) => { const k = Math.min(g.n - 1, i * NODE); return g.pin[k] || g.thick[k] === 0 || g.paper[k]; };
    const f = this.f = new Float32Array(m);            // how freely each node can move, 0 to 1
    let d = 0;
    for (let i = 0; i < m; i++) f[i] = d = held(i) ? 0 : d + h;
    d = 1e4;
    for (let i = m - 1; i >= 0; i--) { d = held(i) ? 0 : d + h; f[i] = smooth(0, 150, Math.min(f[i], d)); }
    this.live = 0;
  }

  // ptr: { x, y, vx, vy } in the scene's units, or null
  step(dt, a, b, ptr) {
    const { ox, oy, vx, vy, f, g, h } = this, c2 = 820 * 820 / (h * h), n = Math.max(1, Math.ceil(dt / 0.008)), q = dt / n, R = 64;
    a = Math.max(1, Math.floor(a / NODE)); b = Math.min(this.m - 2, Math.ceil(b / NODE));
    this.live = 0;
    for (let k = 0; k < n; k++) {
      for (let i = a; i <= b; i++) {
        if (f[i] < 0.01) { ox[i] = oy[i] = vx[i] = vy[i] = 0; continue; }
        let ax = c2 * (ox[i - 1] - 2 * ox[i] + ox[i + 1]) - 46 * ox[i] - 2.6 * vx[i];
        let ay = c2 * (oy[i - 1] - 2 * oy[i] + oy[i + 1]) - 46 * oy[i] - 2.6 * vy[i];
        if (ptr) {
          const j = Math.min(g.n - 1, i * NODE), dx = g.x[j] + ox[i] - ptr.x, dy = -g.y[j] + oy[i] - ptr.y, d = Math.hypot(dx, dy);
          if (d < R) { const w = (1 - d / R) * f[i]; ax += (ptr.vx * 16 + dx / (d + 6) * 2600) * w; ay += (ptr.vy * 16 + dy / (d + 6) * 2600) * w; }
        }
        vx[i] = clamp(vx[i] + ax * q, -1600, 1600); vy[i] = clamp(vy[i] + ay * q, -1600, 1600);
      }
      for (let i = a; i <= b; i++) { ox[i] = clamp(ox[i] + vx[i] * q, -70, 70); oy[i] = clamp(oy[i] + vy[i] * q, -70, 70); }
    }
    for (let i = a; i <= b; i++) this.live = Math.max(this.live, Math.abs(vx[i]) + Math.abs(vy[i]));
  }

  // rest position + wave + a slow sway, straight into the cord's data
  write(cord, a, b, t) {
    const { ox, oy, f, g } = this, d = cord.data, r = g.r;
    for (let i = a; i <= b; i++) {
      const u = i / NODE, k = Math.min(this.m - 2, u | 0), w = u - k, o = cord.at(i), s = i * g.step;
      const sway = mix(f[k], f[k + 1], w) * r * 0.55;
      d[o] = g.x[i] + mix(ox[k], ox[k + 1], w) + Math.sin(t * 0.9 + s * 0.006) * sway;
      d[o + 1] = -g.y[i] + mix(oy[k], oy[k + 1], w) + Math.sin(t * 0.73 + s * 0.0085 + 1.3) * sway;
      d[o + 2] = g.z[i] + Math.sin(t * 0.6 + s * 0.011) * sway * 0.8;
    }
    cord.tex.needsUpdate = true;
  }
}

// Lead the end of a strand on to something that moves. The last `span` samples are redrawn as one
// easy curve from the route to `target` {p, t}: the point it meets, and the way the cord runs there.
// dir: -1 for the strand that arrives at sample `end`, 1 for the one that leaves it.
export function tieTo(cord, g, end, dir, span, target, a, b) {
  const far = end + dir * span, d = cord.data;
  if (end < 0 || end >= g.n || far < 1 || far > g.n - 2) return;
  const oF = cord.at(far), { p, t } = target;
  const q = [g.x[far], -g.y[far], g.z[far]];
  // the route's own direction where the curve joins it, always pointing along the cord
  const m = [g.x[far + 1] - g.x[far - 1], g.y[far - 1] - g.y[far + 1], g.z[far + 1] - g.z[far - 1]], ml = Math.hypot(...m) || 1;
  const L = Math.hypot(q[0] - p.x, q[1] - p.y, q[2] - p.z) * 0.95, P = [p.x, p.y, p.z], D = [t.x, t.y, t.z];
  if (far >= a && far <= b) for (let k = 0; k < 3; k++) q[k] = d[oF + k];          // meet the cord where it is swaying to
  for (let k = 0; k <= span; k++) {
    const i = end + dir * k; if (i < a || i > b) continue;
    const u = k / span, u2 = u * u, u3 = u2 * u, o = cord.at(i);
    const h0 = 2 * u3 - 3 * u2 + 1, h1 = u3 - 2 * u2 + u, h2 = 3 * u2 - 2 * u3, h3 = u3 - u2;
    for (let c = 0; c < 3; c++) d[o + c] = h0 * P[c] + (h1 * D[c] + h3 * m[c] / ml) * L * dir + h2 * q[c];
  }
}
