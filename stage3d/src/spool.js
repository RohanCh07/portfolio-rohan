import { CanvasTexture, CylinderGeometry, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, PlaneGeometry, SRGBColorSpace, Vector2, Vector3 } from 'three';
import { Cord } from './cord.js';
import { clamp, mix, seeded, smooth, TAU } from './util.js';

/* Raw data to the right answer: a knot of cord that comes undone as you scroll and winds itself
   onto a spool. The cord has one fixed length. `done` says how much of it is on the spool; the rest
   is still in the knot, and a loose strand runs between the two. */
const STEP = 3.6, LAYERS = 3, STRAND = 330;

export class Spool {
  constructor(r) {
    this.r = r;
    this.group = new Group();
    this.reel = new Group();
    this.group.add(this.reel);
    this.done = 0; this.shown = -1; this.spin = 0;
  }

  // box: the figure's place on the page {x, y, w, h}; from: where the page's cord comes in
  build(box, from) {
    const u = box.w / 346, r = this.r;
    const key = [box.w, r].join();
    this.k = u;
    this.entry = new Vector3(from.x, -from.y, r * 0.9);
    this.R = 122 * u;
    this.core = 27 * u; this.tall = Math.round(116 * u / (r * 2)) * r * 2; this.rim = 72 * u;
    this.at = new Vector3(from.x + 16 * u, -(from.y + 392 * u), 88 * u);
    if (key !== this.key) { this.key = key; this.make(u); this.wind(); this.tangle(); }
    this.reel.position.copy(this.at);
    this.shade.position.set(this.at.x + 34 * u, this.at.y - 66 * u, 0.4);
    this.shade2.position.set(from.x + 40 * u, -(from.y + 170 * u), 0.3);
    this.shown = -1;
  }

  make(u) {
    this.reel.clear();
    const black = new MeshPhysicalMaterial({ color: '#141312', roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.35 });
    const ivory = new MeshPhysicalMaterial({ color: '#F1EEE6', roughness: 0.5 });
    const h = this.tall / 2, t = 13 * u, R = this.rim, b = 3 * u;
    const rim = (y) => {
      const g = new LatheGeometry([[7 * u, 0], [R - b, 0], [R - b * 0.3, b * 0.3], [R, b], [R, t - b], [R - b * 0.3, t - b * 0.3], [R - b, t], [30 * u, t], [27 * u, t - 2 * u], [9 * u, t - 2 * u], [7 * u, t - 4 * u], [7 * u, 0]].map((p) => new Vector2(p[0], p[1])), 72);
      const m = new Mesh(g, black); m.position.y = y; return m;
    };
    const low = rim(-h); low.rotation.x = Math.PI;
    const barrel = new Mesh(new CylinderGeometry(this.core, this.core, this.tall, 48), ivory);
    this.reel.add(rim(h), low, barrel, this.label(u, h + t));
    this.reel.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
    if (!this.shade) {
      this.shade = blob(); this.shade2 = blob();
      this.group.add(this.shade, this.shade2);
    }
    this.shade.scale.set(330 * u, 250 * u, 1); this.shade2.scale.set(400 * u, 370 * u, 1);
  }

  label(u, y) {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#FF3B12'; g.beginPath(); g.arc(256, 256, 250, 0, TAU); g.arc(256, 256, 62, 0, TAU, true); g.fill();
    g.fillStyle = '#0B0A09'; g.font = '800 74px Archivo, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.letterSpacing = '-3px';
    'RIGHT ANSWER · 41 MS · '.split('').forEach((ch, i, all) => { g.save(); g.translate(256, 256); g.rotate(i / all.length * TAU); g.font = '800 58px Archivo, Arial'; g.fillText(ch, 0, -168); g.restore(); });
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
    const m = new Mesh(new PlaneGeometry(112 * u, 112 * u), new MeshPhysicalMaterial({ map: t, transparent: true, roughness: 0.7 }));
    m.rotation.x = -Math.PI / 2; m.position.y = y + 0.4;
    return m;
  }

  // Even rows of cord round the barrel, layer on layer. turns[i]: angle, height and radius of sample i,
  // counted from the end that goes on first.
  wind() {
    const r = this.r, rows = this.tall / (r * 2), pts = [];
    let ang = 0;
    for (let l = 0; l < LAYERS; l++) {
      const rad = this.core + r + l * r * 1.74, len = TAU * rad * (rows - 1), n = Math.round(len / STEP);
      for (let i = 0; i < n; i++) {
        const f = i / n, y = (l % 2 ? 1 - f : f) * (this.tall - r * 2) - this.tall / 2 + r;
        const soft = Math.min(1, i / 14);
        const last = pts.length ? pts[pts.length - 1].rad : rad;
        pts.push({ ang, y, rad: l ? mix(last, rad, soft * 0.3) : rad });
        ang += STEP / rad;
      }
    }
    this.turns = pts;
    this.extra = Math.round(STRAND * this.k / STEP);
    this.n = pts.length + this.extra;
    if (this.cord) { this.group.remove(this.cord.mesh); this.cord.mesh.geometry.dispose(); }
    this.cord = new Cord({ max: this.n + 2, radius: r });
    this.group.add(this.cord.mesh);
  }

  // A mess with a bend limit, so it reads as cord that got dropped in a drawer rather than noise.
  tangle() {
    const rnd = seeded(41), n = this.n, R = this.R, out = this.mess = new Float32Array(n * 3);
    let x = 0, y = 0, z = 0, dx = 0.35, dy = -1, dz = 0.2, wx = 0, wy = 0, wz = 0, tx = 0, ty = 0, tz = 0;
    for (let i = 0; i < n; i++) {
      out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = z;
      if (i % 26 === 0) { const s = (0.6 + rnd() * 1.1) / (34 * this.k); tx = (rnd() * 2 - 1) * s; ty = (rnd() * 2 - 1) * s; tz = (rnd() * 2 - 1) * s; }
      wx += (tx - wx) * 0.09; wy += (ty - wy) * 0.09; wz += (tz - wz) * 0.09;
      // turn, and lean back towards the middle once it strays
      dx += (wy * dz - wz * dy) * STEP * 2.2; dy += (wz * dx - wx * dz) * STEP * 2.2; dz += (wx * dy - wy * dx) * STEP * 2.2;
      const cy = y + R * 0.98, far = Math.hypot(x, cy, z * 1.25) / R, pull = Math.pow(Math.max(0, far - 0.55), 1.5) * 0.16;
      dx -= x / R * pull; dy -= cy / R * pull; dz -= z / R * pull * 1.3;
      const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
      x += dx * STEP; y += dy * STEP; z += dz * STEP;
    }
  }

  // done: 0 = all knot, 1 = all on the spool
  update(done, t) {
    const idle = Math.sin(t * 0.5) * 0.05;
    if (Math.abs(done - this.shown) < 1e-5 && this.idle === idle) return;
    this.shown = done; this.idle = idle;
    const c = this.cord, n = this.n, turns = this.turns, k = this.k;
    const wound = Math.round(clamp(done, 0, 1) * turns.length);      // samples on the spool
    const s1 = n - wound, s0 = Math.max(0, s1 - this.extra);      // the strand runs from s0 to s1
    const top = turns[Math.max(0, wound - 1)].ang;
    const pick = 0.35;                                            // where on the barrel the strand arrives

    this.reel.rotation.set(0.42, 0, 0); this.reel.rotation.z = -0.1;
    this.reel.updateMatrix();
    const M = this.reel.matrix, p = new Vector3();
    // the reel's own turn, applied to its parts rather than its frame so the tilt stays put
    this.reel.children.forEach((m) => { if (m.geometry.type === 'PlaneGeometry') m.rotation.z = -(top + pick); });

    // the knot tightens, tumbles and gets smaller as it gives up its cord
    const left = 1 - done, size = mix(0.42, 1, Math.pow(left, 0.45)), yaw = done * 3.4 + idle * 2, cy = Math.cos(yaw), sy = Math.sin(yaw);
    const mess = this.mess, E = this.entry, lift = this.R * 0.98;
    const knot = (i, out) => {
      const o = i * 3, x = mess[o] * size, y = mess[o + 1] * size, z = mess[o + 2] * size;
      const depth = smooth(0, 60, i);                             // it starts at the page's cord, then comes off the page
      return out.set(E.x + x * cy + z * sy, E.y + y, E.z + (z * cy - x * sy) * depth + lift * size * depth * 0.95);
    };
    const reel = (j, out) => {
      const w = turns[j], a = pick + (top - w.ang);
      return out.set(Math.cos(a) * w.rad, w.y, Math.sin(a) * w.rad).applyMatrix4(M);
    };

    for (let i = 0; i < s0; i++) { knot(i, p); c.point(i, p.x, p.y, p.z, 0); }
    // the strand: out of the knot, across, and on to the barrel along its edge
    const A = knot(s0, new Vector3()), A1 = knot(Math.max(0, s0 - 3), new Vector3());
    const B = reel(Math.max(0, wound - 1), new Vector3());
    const TA = A.clone().sub(A1); if (TA.lengthSq() < 1e-4) TA.set(0, -1, 0); TA.normalize();
    const TB = new Vector3(-Math.sin(pick), 0, Math.cos(pick)).transformDirection(M);
    const d = A.distanceTo(B), h1 = d * 0.32, h2 = Math.min(46 * k, d * 0.3);
    const P1 = A.clone().addScaledVector(TA, h1), P2 = B.clone().addScaledVector(TB, -h2); P2.y += h2 * 0.9;
    for (let i = s0; i < s1; i++) {
      const u = (i - s0) / Math.max(1, s1 - s0), v = 1 - u, a = v * v * v, b = 3 * v * v * u, e = 3 * v * u * u, f = u * u * u;
      c.point(i, a * A.x + b * P1.x + e * P2.x + f * B.x, a * A.y + b * P1.y + e * P2.y + f * B.y, a * A.z + b * P1.z + e * P2.z + f * B.z, 0);
    }
    for (let i = s1; i < n; i++) { reel(n - 1 - i, p); c.point(i, p.x, p.y, p.z, 0); }
    c.settle(n);
    c.show(0, n - 1);
    this.shade.material.opacity = 0.5; this.shade2.material.opacity = 0.34 * smooth(0, 0.7, left);
    this.shade2.scale.set(400 * k * size, 370 * k * size, 1);
  }
}

// a soft pool of shade on the page under something standing off it
export function blob() {
  if (!blob.tex) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), f = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    f.addColorStop(0, 'rgba(20,12,6,.55)'); f.addColorStop(0.45, 'rgba(20,12,6,.24)'); f.addColorStop(1, 'rgba(20,12,6,0)');
    g.fillStyle = f; g.fillRect(0, 0, 128, 128);
    blob.tex = new CanvasTexture(c);
  }
  return new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: blob.tex, transparent: true, depthWrite: false }));
}
