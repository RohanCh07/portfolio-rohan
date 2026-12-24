import { Group, LatheGeometry, Mesh, MeshStandardMaterial, Plane, TorusGeometry, Vector2, Vector3 } from 'three';

/* The needle that leads the cord down the page. The cord's end is tied through its eye. */
const UP = new Vector3(0, 1, 0);

export class Needle {
  constructor(r) {
    this.len = r * 15; this.r = r;
    const w = r * 0.62, L = this.len, eye = r * 3.4;
    const body = new LatheGeometry([[0.02, L], [w * 0.28, L - r * 2.4], [w * 0.72, L - r * 6], [w, L * 0.42], [w, eye * 1.12], [w * 0.7, eye * 0.98], [0.01, eye * 0.94]].map((p) => new Vector2(p[0], p[1])), 18);
    const ring = new TorusGeometry(r * 0.95, w * 0.56, 10, 30);
    ring.scale(1, 1.75, 1.1); ring.translate(0, r * 1.55, 0);
    // under the page the needle is hidden, the same as the cord
    this.page = new Plane(new Vector3(0, 0, 1), 1e5);
    this.mat = new MeshStandardMaterial({ color: '#D9DBDF', metalness: 1, roughness: 0.2, clippingPlanes: [this.page] });
    this.group = new Group();
    this.group.add(new Mesh(body, this.mat), new Mesh(ring, this.mat));
    this.group.children.forEach((m) => { m.castShadow = true; m.receiveShadow = true; });
    this.dir = new Vector3(0, -1, 0); this.at = new Vector3();
  }

  follow(cord, geo, drawn, T) {
    const step = geo.step;
    const inGap = (T.gaps || []).some((g) => drawn > g.start - 2 && drawn < g.end + 2);
    // it is out of sight while the cord is busy in a figure (the knot, the engine's belt)
    const busy = T.figs.some((f) => (f.id === 'figSpiral' || f.id === 'engine') && drawn > f.start - 4 && drawn < f.end + 2);
    const hide = busy || drawn < 6 || drawn > T.total - this.len * 0.6 || inGap;
    this.group.visible = !hide;
    if (hide) return;
    const p = (s, out) => { const u = Math.min(geo.n - 1.001, Math.max(0, s / step)), i = u | 0, k = u - i, a = cord.at(i), b = cord.at(i + 1), d = cord.data; return out.set(d[a] + (d[b] - d[a]) * k, d[a + 1] + (d[b + 1] - d[a + 1]) * k, d[a + 2] + (d[b + 2] - d[a + 2]) * k); };
    p(drawn, this.at);
    const ahead = p(Math.min(T.total, drawn + this.len), new Vector3()).sub(this.at);
    if (ahead.lengthSq() > 1) {
      // The needle is straight and the route isn't: tip it up where a letter is behind it and down
      // where one is in front, so it slides past the letters rather than through them.
      let lo = -Infinity, hi = Infinity; const flat = Math.hypot(ahead.x, ahead.y) || 1, q = new Vector3();
      for (let k = 1; k <= 10; k++) {
        const s = drawn + this.len * k / 10, i = Math.min(geo.n - 1, Math.round(s / step)); if (!geo.pin[i] || geo.paper[i]) continue;
        p(s, q).sub(this.at); const run = Math.max(4, Math.hypot(q.x, q.y));
        if (geo.z[i] > 0) lo = Math.max(lo, (geo.front - this.at.z) / run); else hi = Math.min(hi, (geo.back - this.at.z) / run);
      }
      let slope = ahead.z / flat; if (lo > hi) hi = lo; slope = Math.min(hi, Math.max(lo, slope));
      const l = Math.hypot(1, slope); this.dir.set(ahead.x / flat / l, ahead.y / flat / l, slope / l);
    }
    this.group.position.copy(this.at).addScaledVector(this.dir, -this.r * 0.4);
    this.group.quaternion.setFromUnitVectors(UP, this.dir);
    const i = Math.min(geo.n - 1, Math.round(drawn / step));
    this.page.constant = geo.paper[i] ? 0 : 1e5;
  }
}
