import { Vector3 } from 'three';
import { Cord } from './cord.js';
import { clamp, mix, smooth, TAU } from './util.js';

/* The phone cable at the end of the page. It hangs from its top end, the plug holds the other, and
   the middle has some weight of its own, so it swings when the plug is pulled and settles after. */
const TURNS = 11, N = 720;

export class Coil {
  constructor(r) {
    this.r = r;
    this.cord = new Cord({ max: N + 2, radius: r * 0.86 });
    this.mesh = this.cord.mesh;
    this.a = new Vector3(); this.b = new Vector3();
    this.ox = 0; this.oy = 0; this.k = 0;              // where the plug has been pulled to, and how taut
    this.mx = 0; this.my = 0; this.vx = 0; this.vy = 0; this.lx = 0; this.ly = 0;
  }

  place(pts) {
    const p = pts[0], q = pts[pts.length - 1];
    this.a.set(p[0], -p[1], this.r); this.b.set(q[0], -q[1], this.r);
    this.R = Math.max(this.r * 3, Math.abs(q[1] - p[1]) * 0.105);
  }

  pull(ox, oy, k) { this.ox = ox; this.oy = oy; this.k = k; }

  update(dt, t, part) {
    const { a, b, R, r } = this, ex = b.x + this.ox, ey = b.y - this.oy, k = this.k;
    // the middle lags behind the plug, then swings back past it
    const steps = Math.max(1, Math.ceil(dt / 0.008)), h = dt / steps;
    for (let i = 0; i < steps; i++) {
      const tx = this.ox * 0.5, ty = -this.oy * 0.5;
      this.vx += ((tx - this.mx) * 150 - this.vx * 4.2) * h; this.vy += ((ty - this.my) * 190 - this.vy * 4.6) * h;
      this.mx += this.vx * h; this.my += this.vy * h;
    }
    const sx = (this.mx - this.ox * 0.5) * (1 - k * 0.6) + Math.sin(t * 0.8) * 2.2 * (1 - k), sy = (this.my + this.oy * 0.5) * (1 - k * 0.6);
    const rad = R * Math.pow(1 - k, 0.75) + r * 0.25, c = this.cord;
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1), v = clamp((u - 0.07) / 0.86, 0, 1), arc = 4 * u * (1 - u);
      const env = smooth(0, 0.09, v) * smooth(1, 0.91, v), ang = v * TURNS * TAU + Math.PI / 2;
      const ax = mix(a.x, ex, u) + sx * arc, ay = mix(a.y, ey, u) + sy * arc;
      c.point(i, ax + Math.cos(ang) * rad * env, ay, a.z + rad * env + Math.sin(ang) * rad * env, u);
    }
    c.settle(N); c.show(0, N - 1);
    c.drawn = part >= 0.999 ? 1e9 : part;
    this.mesh.visible = part > 0.001;
  }
}
