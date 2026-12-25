import { Thread } from './thread.js';
import { TAU, clamp, mix, smooth } from './util.js';

/* The cable at the end of the page: the thread wound into a fine spring. It hangs from its top end and
   the plug holds the other. The middle has some weight of its own, so it swings when the plug is pulled
   and settles afterwards. */
const TURNS = 11, N = 1500;
const TIP = 0.4;                                       // how far the rings are tipped towards the reader, so they show as loops

export class Coil {
  constructor(gl, like) {
    this.line = new Thread(gl, N, like);
    this.a = [0, 0]; this.b = [0, 0];
    this.ox = this.oy = this.k = 0;                    // where the plug has been pulled to, and how taut
    this.mx = this.my = this.vx = this.vy = 0;         // the middle, lagging behind
    this.on = false;
  }

  // f: the figure main.js planned
  place(f, stage) {
    const p = f.pts[0], q = f.pts[f.pts.length - 1];
    this.a = p; this.b = q; this.ex = stage.W / 2; this.ey = stage.H - stage.vh / 2; this.D = stage.D;
    this.R = Math.abs(q[1] - p[1]) * 0.1;
    this.top = p[1] - 40; this.bottom = q[1] + 260;
    this.line.fill(N, 1);
  }

  pull(ox, oy, k) { this.ox = ox; this.oy = oy; this.k = k; }

  update(dt, now) {
    const { a, b, R, ox, oy, k } = this, ex = b[0] + ox, ey = b[1] + oy, d = this.line.at;
    const steps = Math.max(1, Math.ceil(dt / 0.008)), h = dt / steps;
    for (let i = 0; i < steps; i++) {
      this.vx += ((ox * 0.5 - this.mx) * 150 - this.vx * 4.2) * h; this.vy += ((oy * 0.5 - this.my) * 190 - this.vy * 4.6) * h;
      this.mx += this.vx * h; this.my += this.vy * h;
    }
    const sx = (this.mx - ox * 0.5) * (1 - k * 0.6) + Math.sin(now * 0.8) * 2.2 * (1 - k), sy = (this.my - oy * 0.5) * (1 - k * 0.6);
    const rad = R * Math.pow(1 - k, 0.75) + 0.4, lift = 3;
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1), v = clamp((u - 0.07) / 0.86, 0, 1), arc = 4 * u * (1 - u);
      const w = rad * smooth(0, 0.09, v) * smooth(1, 0.91, v), t = v * TURNS * TAU + Math.PI / 2, o = this.line.o(i);
      const x = mix(a[0], ex, u) + sx * arc, y = mix(a[1], ey, u) + sy * arc, near = (lift + w) / this.D;              // its middle stays in line with the plug
      d[o] = x - (x - this.ex) * near + Math.cos(t) * w; d[o + 1] = y - (y - this.ey) * near + Math.sin(t) * w * TIP * (1 - k);
      d[o + 2] = lift + w + Math.sin(t) * w; d[o + 3] = u * 1000;
    }
    this.line.moved(0, N - 1);
  }

  // the end of it, when only part of it is wound
  end(part) { return this.line.point(part * 1000, 1000 / (N - 1), [0, 0, 0]); }

  draw(pass, shared, part) { if (part > 0.001) this.line.draw(0, N - 1, pass, shared, part > 0.998 ? 1e9 : part * 1000); }
}
