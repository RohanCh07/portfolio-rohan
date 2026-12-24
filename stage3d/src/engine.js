import {
  BoxGeometry, CanvasTexture, CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry, Matrix4, Mesh,
  MeshPhysicalMaterial, MeshStandardMaterial, CircleGeometry, Quaternion, Euler, Shape, SphereGeometry, SRGBColorSpace,
  TorusGeometry, TubeGeometry, Vector2, Vector3
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Cord } from './cord.js';
import { clamp, easeInOut, mix, smooth, TAU } from './util.js';

/* The engine under the hood. Units are those of the flat drawing it replaces (760 x 820, centre at
   380,410), with y up. Every part knows where it belongs and where it waits before assembly. */
const V = 35 * Math.PI / 180;                          // lean of each bank of cylinders
const FRONT = 172;                                     // the plane the pulleys turn in
const PULLEYS = [
  { x: 0, y: -250, r: 56 }, { x: -150, y: -230, r: 34 }, { x: 150, y: -230, r: 34 }, { x: 90, y: -330, r: 22 }
];

const at = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(rx, ry, rz)), new Vector3(s, s, s));
const box = (w, h, d, r = 6) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const rod = (r, h, n = 28) => new CylinderGeometry(r, r, h, n);
const turn = (pts, n = 48) => new LatheGeometry(pts.map((p) => new Vector2(p[0], p[1])), n);
const pipe = (pts, r, n = 40, m = 14) => new TubeGeometry(new CatmullRomCurve3(pts.map((p) => new Vector3(...p))), n, r, m);

export class Engine {
  constructor(r) {
    this.r = r;
    this.group = new Group();                          // placed on the page
    this.body = new Group();                           // turned by hand
    this.group.add(this.body);
    this.parts = []; this.spin = []; this.beads = [];
    this.yaw = -0.5; this.pitch = 0.2; this.vyaw = 0; this.vpitch = 0; this.held = false; this.idle = 0;
    this.run = 0; this.turned = 0; this.flow = 0; this.built = -1;
    this.mats();
    this.assemble();
    this.belt = new Cord({ max: 900, radius: r });
  }

  mats() {
    this.ivory = new MeshPhysicalMaterial({ color: '#EAE5D9', roughness: 0.4, clearcoat: 0.45, clearcoatRoughness: 0.3 });
    this.dark = new MeshStandardMaterial({ color: '#2B2B2D', metalness: 0.6, roughness: 0.4 });
    this.steel = new MeshStandardMaterial({ color: '#C4C6CB', metalness: 1, roughness: 0.27 });
    this.hot = new MeshPhysicalMaterial({ color: '#FF3B12', roughness: 0.55, specularIntensity: 0.3 });
    this.glass = new MeshPhysicalMaterial({ color: '#ffffff', transparent: true, roughness: 0.05, depthWrite: false });
    // clear in the middle and bright at the edges, the way a glass tube looks
    this.glass.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
        float edge = 1.0 - abs(dot(normal, normalize(vViewPosition)));
        float shine = smoothstep(0.90, 0.99, dot(normal, normalize(vec3(-0.35, 0.72, 0.6))));
        diffuseColor.a = clamp(0.10 + 0.55 * edge * edge + shine * 0.75, 0.0, 0.95);
        outgoingLight = mix(vec3(0.62, 0.61, 0.58), vec3(1.0), shine);
        #include <opaque_fragment>`);
    };
  }

  // One part: shapes grouped by material and merged, so a whole cylinder costs three draw calls.
  part(name, { away, tilt = [0, 0, 0], from = 0, to = 1 }, shapes) {
    const g = new Group(), by = new Map();
    shapes.forEach(([mat, geo, m]) => {
      geo = geo.index ? geo.toNonIndexed() : geo; geo.deleteAttribute('uv');
      if (m) geo.applyMatrix4(m);
      if (!by.has(mat)) by.set(mat, []);
      by.get(mat).push(geo);
    });
    by.forEach((list, mat) => {
      const m = new Mesh(mergeGeometries(list), mat);
      m.castShadow = mat !== this.glass; m.receiveShadow = true; g.add(m);
    });
    this.body.add(g);
    const p = { name, g, away: new Vector3(...away), tilt, from, to };
    this.parts.push(p);
    return g;
  }

  assemble() {
    const { ivory, dark, steel, hot, glass } = this;
    const bolt = (x, y, z) => [steel, new CylinderGeometry(7, 7, 7, 6), at(x, y, z, Math.PI / 2)];

    // crankcase
    const deck = new Shape();
    [[-222, 34], [-222, 100], [-62, 214], [62, 214], [222, 100], [222, 34]].forEach((p, i) => (i ? deck.lineTo(...p) : deck.moveTo(...p)));
    const deckGeo = new ExtrudeGeometry(deck, { depth: 260, bevelEnabled: true, bevelSize: 7, bevelThickness: 7, bevelOffset: -7, bevelSegments: 3 });
    deckGeo.translate(0, 0, -130);
    const ribs = [];
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) ribs.push([ivory, box(12, 150, 14, 5), at(s * 219, -82, -105 + i * 42)]);
    this.part('case', { away: [0, 0, 0], from: 0, to: 0.01 }, [
      [ivory, box(432, 206, 284, 18), at(0, -80, 0)], [ivory, deckGeo], [dark, box(446, 11, 296, 5), at(0, 28, 0)], ...ribs,
      ...[[-190, -8], [190, -8], [-190, -158], [190, -158]].map(([x, y]) => bolt(x, y, 144))
    ]);
    // sump
    const fins = []; for (let i = 0; i < 9; i++) fins.push([dark, box(300, 12, 10, 3), at(0, -246, -96 + i * 24)]);
    this.part('sump', { away: [0, -190, 0], from: 0, to: 0.34 }, [[dark, box(352, 54, 250, 14), at(0, -210, 0)], ...fins]);

    // two banks of three finned cylinders
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const u = [s * Math.sin(V), Math.cos(V)], z = -88 + i * 88, base = [s * 142, 157], set = at(base[0], base[1], z, 0, 0, -s * V);
      const put = (y, m = new Matrix4()) => set.clone().multiply(new Matrix4().makeTranslation(0, y, 0)).multiply(m);
      const rings = []; for (let k = 0; k < 7; k++) rings.push([dark, turn([[30, 0], [41, 0], [42, 1.4], [42, 3.6], [41, 5], [30, 5]], 40), put(10 + k * 10.5)]);
      this.part('barrel', { away: [u[0] * 120, u[1] * 120, 0], from: 0.12 + i * 0.05 + (s > 0 ? 0.03 : 0), to: 0.5 + i * 0.05 }, [[steel, rod(31, 88), put(42)], ...rings]);
      this.part(s < 0 ? 'headL' : 'headR', { away: [u[0] * 262, u[1] * 262, 0], tilt: [0, 0, -s * 0.25], from: 0.2 + i * 0.05 + (s > 0 ? 0.03 : 0), to: 0.62 + i * 0.05 }, [
        [ivory, turn([[0, 0], [41, 0], [44, 3], [44, 20], [40, 28], [26, 33], [0, 33]], 44), put(86)],
        [dark, box(74, 7, 74, 3), put(86)],
        [steel, rod(9, 14, 6), put(124)],
        [hot, turn([[0, 0], [9.5, 0], [10.5, 3], [10.5, 20], [8, 26], [0, 27]], 24), put(129)]
      ]);
    }

    // intake: a plenum between the banks, runners to every head
    const runners = [];
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const z = -88 + i * 88; runners.push([steel, pipe([[s * 26, 268, z], [s * 62, 292, z], [s * 104, 288, z], [s * 142, 254, z]], 10.5, 22, 12)]); }
    const slats = []; for (let i = 0; i < 7; i++) slats.push([dark, box(98, 6, 8, 2), at(0, 297, -84 + i * 28)]);
    this.part('intake', { away: [0, 215, -30], from: 0.34, to: 0.76 }, [[ivory, box(84, 58, 256, 18), at(0, 268, 0)], [dark, rod(24, 40), at(0, 226, 0)], ...slats, ...runners]);

    // the fan that feeds it
    const ring = turn([[40, -26], [47, -28], [52, -22], [53, 14], [50, 24], [44, 26], [40, 22], [40, -26]], 64);
    const fan = this.part('fan', { away: [0, 330, 130], tilt: [0.5, 0, 0], from: 0.42, to: 0.84 }, [
      [ivory, ring, at(0, 352, 86, Math.PI / 2)], [dark, rod(41, 6, 48), at(0, 352, 62, Math.PI / 2)],
      [dark, pipe([[0, 352, 58], [0, 350, 20], [0, 328, -2], [0, 292, -4]], 21, 26, 18)],
      ...[0, 1, 2, 3, 4, 5].map((i) => [steel, new CylinderGeometry(3.4, 3.4, 6, 6), at(Math.cos(i / 6 * TAU + 0.5) * 46.5, 352 + Math.sin(i / 6 * TAU + 0.5) * 46.5, 112, Math.PI / 2)])
    ]);
    const blades = new Group(); blades.position.set(0, 352, 92);
    const vane = new BoxGeometry(29, 15, 2.2), vanes = [];
    for (let i = 0; i < 9; i++) vanes.push(vane.clone().applyMatrix4(at(23, 0, 0, 0.75)).applyMatrix4(at(0, 0, 0, 0, 0, i / 9 * TAU)));
    blades.add(new Mesh(mergeGeometries(vanes), steel), new Mesh(turn([[0, 15], [5, 14], [10, 8], [12, -6], [0, -6]], 32).rotateX(Math.PI / 2), hot));
    blades.children.forEach((m) => { m.castShadow = m.receiveShadow = true; });
    fan.add(blades); this.spin.push({ g: blades, k: 26 });

    // front cover with the badge
    this.part('cover', { away: [0, 0, 190], from: 0.3, to: 0.66 }, [
      [dark, box(300, 176, 18, 16), at(0, -72, 146)], [hot, turn([[0, 0], [43, 0], [45, 2], [45, 6], [43, 8], [0, 8]], 56), at(0, -66, 153, Math.PI / 2)],
      [dark, box(384, 60, 14, 12), at(0, -214, 142)], [dark, box(54, 130, 14, 12), at(62, -276, 142, 0, 0, 0.42)],
      ...[[-134, 0], [134, 0], [-134, -144], [134, -144], [0, 4], [0, -148]].map(([x, y]) => bolt(x, y, 157))
    ]).add(this.badge());

    // pulleys
    PULLEYS.forEach((p, i) => {
      const c = 5.6 / 0.63, w = 15, R = p.r + 4, b = p.r - c;
      const g = this.part('pulley', { away: [p.x * 0.35, -30, 250 + i * 34], from: 0.46 + i * 0.05, to: 0.8 + i * 0.05 }, [[steel, rod(Math.min(9, p.r * 0.3), 44, 20), at(p.x, p.y, FRONT - 12, Math.PI / 2)]]);
      const wheel = new Group(); wheel.position.set(p.x, p.y, FRONT);
      const rimGeo = turn([[p.r * 0.36, -w + 3], [b * 0.92, -w + 3], [b, -w], [R, -w], [R, -w + 4], [b, -4], [b, 4], [R, w - 4], [R, w], [b, w], [b * 0.92, w - 3], [p.r * 0.36, w - 3]], 56).rotateX(Math.PI / 2);
      const list = [[ivory, rimGeo]];
      const holes = p.r > 40 ? 6 : 5, hr = p.r * 0.13;
      for (let k = 0; k < holes; k++) { const a = k / holes * TAU, d = p.r * 0.58; list.push([k ? dark : hot, new CylinderGeometry(hr, hr, 2.4, 22), at(Math.cos(a) * d, Math.sin(a) * d, w - 2.4, Math.PI / 2)]); }
      list.push([steel, new CylinderGeometry(p.r * 0.2, p.r * 0.2, 9, 6), at(0, 0, w, Math.PI / 2)], [dark, rod(p.r * 0.3, 5), at(0, 0, w - 2, Math.PI / 2)]);
      list.forEach(([m, geo, mm]) => { if (mm) geo.applyMatrix4(mm); const me = new Mesh(geo, m); me.castShadow = me.receiveShadow = true; wheel.add(me); });
      g.add(wheel);
      this.spin.push({ g: wheel, k: 340 / p.r });
    });

    // queues: glass pipes with messages running into the case
    const tubes = [];
    this.lanes = [0, 1, 2].map((i) => {
      const y = -28 - i * 46, z = 74 - i * 62;
      const c = new CatmullRomCurve3([[-216, y, z], [-262, y + 2, z + 4], [-304, y - 26 - i * 4, z + 14], [-352, y - 40 - i * 6, z + 26], [-398, y - 34 - i * 6, z + 34]].map((p) => new Vector3(...p)));
      tubes.push([glass, new TubeGeometry(c, 48, 14, 18)], [dark, turn([[13, 0], [21, 0], [22, 2], [22, 9], [20, 11], [13, 11]], 32), at(-222, y, z, 0, 0, Math.PI / 2)]);
      const e = c.getPoint(1); tubes.push([ivory, new TorusGeometry(15, 3.2, 10, 32), at(e.x, e.y, e.z, 0, Math.PI / 2 - 0.2)]);
      return c;
    });
    const q = this.part('queues', { away: [-230, 0, 30], from: 0.36, to: 0.74 }, tubes);
    for (let i = 0; i < 9; i++) { const m = new Mesh(new SphereGeometry(8.2, 20, 14), hot); m.castShadow = true; q.add(m); this.beads.push({ m, lane: i % 3, at: (Math.floor(i / 3) + (i % 3) * 0.37) / 3 }); }

    // exhaust down the right-hand side
    const out = []; for (let i = 0; i < 3; i++) { const z = -88 + i * 88; out.push([steel, pipe([[226, 214, z], [262, 196, z], [276, 140, z - 8], [270, 84, z - 26]], 11, 26, 14)]); }
    this.part('exhaust', { away: [240, 40, -60], from: 0.3, to: 0.7 }, [...out, [steel, pipe([[270, 72, 90], [270, 70, 0], [270, 66, -110], [262, 40, -170]], 17, 30, 18)]]);

    // health: a dial that sits off the right-hand side
    const dial = this.part('gauge', { away: [230, -40, 110], tilt: [0, 0.8, 0], from: 0.5, to: 0.88 }, [
      [ivory, turn([[0, -16], [44, -16], [50, -11], [51, 10], [47, 16], [43, 16], [42, 10], [0, 10]], 60), at(284, -66, 104, Math.PI / 2)],
      [dark, pipe([[218, -70, 70], [246, -72, 78], [270, -68, 84]], 12, 14, 14)]
    ]);
    dial.add(this.face());
  }

  badge() {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#0B0A09'; g.font = '800 124px Archivo, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = '-9px';
    g.translate(128, 136); g.rotate(-0.12); g.fillText('RC', -4, 0);
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
    const m = new Mesh(new CircleGeometry(42, 48), new MeshPhysicalMaterial({ map: t, transparent: true, roughness: 0.45 })); m.position.set(0, -66, 161.4); return m;
  }

  face() {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#121211'; g.fillRect(0, 0, 256, 256); g.translate(128, 128);
    for (let i = 0; i <= 20; i++) { const a = Math.PI * 0.8 + i / 20 * Math.PI * 1.4, big = i % 5 === 0; g.strokeStyle = i > 15 ? '#FF3B12' : '#F1EEE6'; g.lineWidth = big ? 6 : 3; g.beginPath(); g.moveTo(Math.cos(a) * (big ? 84 : 92), Math.sin(a) * (big ? 84 : 92)); g.lineTo(Math.cos(a) * 108, Math.sin(a) * 108); g.stroke(); }
    g.fillStyle = '#F1EEE6'; g.font = '500 34px "IBM Plex Mono", monospace'; g.textAlign = 'center'; g.fillText('p99', 0, 78);
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
    const grp = new Group(); grp.position.set(284, -66, 104);
    const disc = new Mesh(new CircleGeometry(42.5, 48), new MeshStandardMaterial({ map: t, roughness: 0.5 })); disc.position.z = 10.6;
    const n = new Mesh(new BoxGeometry(35, 3.2, 2.4).translate(13, 0, 0), this.hot), hub = new Mesh(rod(5, 5, 20).rotateX(Math.PI / 2), this.steel);
    this.pointer = new Group(); this.pointer.position.z = 14; this.pointer.add(n, hub); n.castShadow = true;
    grp.add(disc, this.pointer); return grp;
  }

  // box: the flat drawing's place on the page; pts: the belt's route on the page
  place(b, pts) {
    const k = b.w / 760, fit = b.w < 420 ? 0.9 : 1;          // on a phone, leave room for the pipes
    this.k = k * fit; this.box = b;
    this.group.position.set(b.x + b.w * (fit < 1 ? 0.52 : 0.5), -(b.y + b.h / 2), 0);
    this.group.scale.setScalar(this.k);
    // the belt as page points, turned back into the engine's own units and thinned to even steps
    const raw = pts.map((p) => [(p[0] - b.x) / k - 380, 410 - (p[1] - b.y) / k]), step = 3.4 / this.k, out = [raw[0]];
    let left = step;
    for (let i = 1; i < raw.length; i++) {
      let [x0, y0] = raw[i - 1]; const [x1, y1] = raw[i]; let d = Math.hypot(x1 - x0, y1 - y0);
      while (d >= left) { const t = left / d; x0 += (x1 - x0) * t; y0 += (y1 - y0) * t; out.push([x0, y0]); d = Math.hypot(x1 - x0, y1 - y0); left = step; }
      left -= d;
    }
    this.loop = out.slice(0, 896);
  }

  grab(dx, dy) { this.vyaw = dx; this.vpitch = dy; this.yaw += dx; this.pitch = clamp(this.pitch + dy, -0.5, 0.85); this.yaw = clamp(this.yaw, -1.5, 1.1); this.idle = 0; }

  // built: 0..1 assembly; belt: 0..1 of the belt laid; look: pointer
  update(dt, t, built, belt, look) {
    if (!this.held) {
      this.yaw = clamp(this.yaw + this.vyaw, -1.5, 1.1); this.pitch = clamp(this.pitch + this.vpitch, -0.5, 0.85);
      this.vyaw *= Math.exp(-dt * 4); this.vpitch *= Math.exp(-dt * 4); this.idle += dt;
      const home = smooth(1.6, 4, this.idle) * (1 - Math.exp(-dt * 1.4));
      this.yaw += (-0.5 - this.yaw) * home; this.pitch += (0.2 - this.pitch) * home;
    }
    this.run += ((belt > 0.995 ? 1 : 0) - this.run) * (1 - Math.exp(-dt * (belt > 0.995 ? 1.3 : 5)));
    const run = this.run, a = built;
    this.body.rotation.set(this.pitch - look.y * 0.08 + (1 - a) * 0.12, this.yaw + look.x * 0.13 + Math.sin(t * 0.35) * 0.05 - (1 - a) * 0.75, 0);
    this.body.position.set(Math.sin(t * 61) * 0.7 * run, Math.sin(t * 47) * 1.0 * run, 0);
    if (a !== this.built) {
      this.built = a;
      this.parts.forEach((p) => {
        const e = 1 - easeInOut((a - p.from) / Math.max(0.001, p.to - p.from));
        p.g.position.copy(p.away).multiplyScalar(e); p.g.rotation.set(p.tilt[0] * e, p.tilt[1] * e, p.tilt[2] * e);
      });
    }
    this.turned += dt * run;
    this.spin.forEach((s) => { s.g.rotation.z = -this.turned * s.k * (s.k > 20 ? 0.62 : 1) - (1 - a) * 3; });
    this.beads.forEach((b) => { const u = 1 - ((b.at + this.turned * 0.34 + t * 0.03) % 1); this.lanes[b.lane].getPoint(u, b.m.position); b.m.scale.setScalar(smooth(0, 0.08, u) * smooth(1, 0.93, u) + 0.001); });
    this.pointer.rotation.z = Math.PI * 1.2 - (0.16 + run * (0.5 + 0.035 * Math.sin(t * 7.3) + 0.02 * Math.sin(t * 17))) * Math.PI * 1.4;
    this.group.updateMatrixWorld(true);
    this.layBelt(belt, dt);
  }

  layBelt(done) {
    const c = this.belt, n = this.loop.length, p = new Vector3(), M = this.body.matrixWorld, L = n * 3.4;
    for (let i = 0; i < n; i++) { p.set(this.loop[i][0], this.loop[i][1], FRONT).applyMatrix4(M); c.point(i, p.x, p.y, p.z, i * 3.4); }
    c.settle(n); c.show(0, n - 1);
    c.drawn = done >= 0.999 ? 1e9 : done * L;
    c.mesh.visible = done > 0.002;
    c.uniforms.uFlow.value = this.turned * 340 * this.k;
    // where the page's cord joins the belt and leaves it, and the way it runs there
    const end = (i, j) => { const p = new Vector3(...this.loop[i], FRONT).applyMatrix4(M); return { p, t: new Vector3(...this.loop[j], FRONT).applyMatrix4(M).sub(p).normalize() }; };
    this.first = end(0, 4); this.last = end(n - 1, n - 5); this.last.t.negate();
  }

  // where a label points, in page space
  anchor(name, out) {
    const a = ANCHORS[name], p = this.parts.find((q) => q.name === a[0]) || this.parts[0];
    return out.set(a[1], a[2], a[3]).applyMatrix4(p.g.matrixWorld);
  }
}
const ANCHORS = { model: ['fan', 40, 380, 100], queues: ['queues', -330, -40, 80], schemas: ['headR', 214, 262, 88], health: ['gauge', 300, -30, 118], retries: ['pulley', 100, -335, 186] };
