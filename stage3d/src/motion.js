import { clamp, mix, smooth } from './util.js';

/* How the thread moves: waves run along it when the pointer brushes past, it billows and pulls tight
   behind its tip, and where nothing holds it, it drifts as if it hung in the air. */
const NODE = 3;                                        // one moving node every NODE points

export class Motion {
  build(g) {
    this.g = g;
    const m = this.m = Math.ceil(g.n / NODE) + 1, born = this.born;
    ['ox', 'oy', 'oz', 'vx', 'vy', 'vz'].forEach((k) => { this[k] = new Float32Array(m); });
    this.free = new Float32Array(m).map((_, i) => g.free[Math.min(g.n - 1, i * NODE)]);
    this.born = new Float32Array(m).fill(-1);          // when the tip passed each node
    if (born) this.born.set(born.subarray(0, m));
    this.live = 0; this.tip = 0; this.from = 0;
  }

  // The tip has reached `drawn`: note the time for the nodes it has just passed. While the kite is
  // still pulling the thread out, its other end is at `from`.
  passed(drawn, now, from) {
    const { born, g, m } = this, k = Math.min(m, Math.floor(drawn / (g.step * NODE)));
    this.from = from;
    if (from > 0) {
      const a = Math.ceil(from / (g.step * NODE));
      for (let i = 0; i < m; i++) if (i < a || i >= k) born[i] = -1; else if (born[i] < 0) born[i] = now;
      this.tip = drawn; this.old = true;
      return;
    }
    for (let i = k - 1; i >= 0 && born[i] < 0; i--) born[i] = this.old ? now : now - 99;        // what was there before us has long settled
    for (let i = k; i < m && born[i] >= 0; i++) born[i] = -1;
    this.tip = drawn; this.old = true;
  }

  // ptr: { x, y, vx, vy } on the page, or null
  step(dt, a, b, ptr, stage) {
    const { ox, oy, oz, vx, vy, vz, free, g } = this, h = NODE * g.step;
    const c2 = 760 * 760 / (h * h), n = Math.max(1, Math.ceil(dt / 0.008)), q = dt / n, R = 70;
    a = Math.max(1, Math.floor(a / NODE)); b = Math.min(this.m - 2, Math.ceil(b / NODE));
    this.live = 0;
    for (let k = 0; k < n; k++) {
      for (let i = a; i <= b; i++) {
        if (free[i] < 0.01) { ox[i] = oy[i] = oz[i] = vx[i] = vy[i] = vz[i] = 0; continue; }
        let ax = c2 * (ox[i - 1] - 2 * ox[i] + ox[i + 1]) - 30 * ox[i] - 2.2 * vx[i];
        let ay = c2 * (oy[i - 1] - 2 * oy[i] + oy[i + 1]) - 30 * oy[i] - 2.2 * vy[i];
        let az = c2 * (oz[i - 1] - 2 * oz[i] + oz[i + 1]) - 30 * oz[i] - 2.2 * vz[i];
        if (ptr) {
          const j = Math.min(g.n - 1, i * NODE), s = stage.seen(g.x[j] + ox[i], g.y[j] + oy[i], g.z[j]), dx = s[0] - ptr.x, dy = s[1] - ptr.y, d = Math.hypot(dx, dy);
          if (d < R) {
            const w = (1 - d / R) * free[i];
            ax += (ptr.vx * 15 + dx / (d + 6) * 2600) * w; ay += (ptr.vy * 15 + dy / (d + 6) * 2600) * w;
            az -= Math.hypot(ptr.vx, ptr.vy) * 9 * w;
          }
        }
        vx[i] = clamp(vx[i] + ax * q, -1600, 1600); vy[i] = clamp(vy[i] + ay * q, -1600, 1600); vz[i] = clamp(vz[i] + az * q, -1600, 1600);
      }
      for (let i = a; i <= b; i++) { ox[i] = clamp(ox[i] + vx[i] * q, -80, 80); oy[i] = clamp(oy[i] + vy[i] * q, -80, 80); oz[i] = clamp(oz[i] + vz[i] * q, -90, 90); }
    }
    for (let i = a; i <= b; i++) this.live = Math.max(this.live, Math.abs(vx[i]) + Math.abs(vy[i]) + Math.abs(vz[i]));
  }

  // Rest position + waves + slack behind the tip + drift, straight into the thread's data.
  write(thread, a, b, now) {
    const { ox, oy, oz, free, born, g } = this, d = thread.at;
    const slack = (k) => { const t = (now - born[k]) / 0.26; return born[k] < 0 || t > 14 ? 0 : t * Math.exp(1 - t) * free[k]; };
    let node = -1, s0 = 0, s1 = 0;
    for (let i = a; i <= b; i++) {
      const u = i / NODE, k = Math.min(this.m - 2, u | 0), w = u - k, o = thread.o(i), s = i * g.step;
      const f = mix(free[k], free[k + 1], w);
      let x = mix(ox[k], ox[k + 1], w), y = mix(oy[k], oy[k + 1], w), z = mix(oz[k], oz[k + 1], w);
      if (f > 0.01) {
        if (k !== node) { node = k; s0 = slack(k); s1 = slack(k + 1); }
        const l = mix(s0, s1, w) * smooth(0, 150, this.tip - s) * smooth(0, 220, s - this.from), sway = f * 3.2;        // both ends are held taut
        x += Math.sin(s * 0.017 + 1.3) * 16 * l + Math.sin(now * 0.62 + s * 0.006) * sway;
        y += (Math.sin(s * 0.0135) + 0.35 * Math.sin(s * 0.029 + 4)) * 20 * l + Math.sin(now * 0.5 + s * 0.0085 + 1.3) * sway;
        z += Math.sin(s * 0.012 + 2.1) * 70 * l + Math.sin(now * 0.44 + s * 0.0075) * sway * 3.4;
      }
      if (z < 0 && g.z[i] > 1.5) z = mix(Math.max(1.5 - g.z[i], z), z, g.deep[i]);              // it doesn't swing through the paper
      d[o] = g.x[i] + x; d[o + 1] = g.y[i] + y; d[o + 2] = g.z[i] + z;
    }
  }
}
