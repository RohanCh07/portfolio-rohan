import { Program } from './gl.js';
import { INK, LETTER, LINE_FRAG, LINE_VERT, SHADOW } from './lines.js';
import { Thread } from './thread.js';
import { clamp, mix, smooth } from './util.js';

/* The kite that holds the thread up: a paper fighter kite on a cane spine and a bent bow. The bow and
   the wind push the paper out of flat, and it is lit at every pixel, so it reads as paper and not as a
   picture of a kite. It hangs on the thread by two legs, leans into the way it is going, and can be
   pulled about by hand. */
const ROWS = 22, LEG = 14, WRAP = 3;

const PAPER = /* glsl */`
  uniform int uPart;                           // 0 the sail, 1 the fin at its tail
  uniform float uTime, uGust, uTwist;

  // From a spot on the flat kite to where the paper is now. The kite is 2 high; z is towards the hand.
  vec3 sail(vec2 p) {
    float a = abs(p.x), side = p.x < 0.0 ? -1.0 : 1.0;
    float up = (p.y + 1.0) / 0.94, down = (1.0 - p.y) / 1.06, m = max(0.3 - abs(up - down), 0.0);
    float wide = min(up, down) - m * m * 0.83, r = clamp(a / max(wide, 0.01), 0.0, 1.0);                 // how far out towards the edge
    float belly = sin(r * 3.1416) * mix(0.035, 0.075, smoothstep(-0.5, 0.3, p.y)) * smoothstep(0.0, 0.5, wide);
    float loose = smoothstep(0.3, 1.0, r) * smoothstep(-0.2, 0.55, p.y) * smoothstep(0.0, 0.25, wide);
    float z = -0.15 * a - 0.16 * a * a - 0.07 * p.y * p.y - belly * (0.9 + 0.2 * sin(uTime * 2.3 + side * 0.8));
    z += loose * (0.016 + 0.05 * uGust) * sin(p.y * 8.0 + a * 5.0 - uTime * 10.5 + side * 0.9);
    return vec3(p.x * (1.0 - 0.06 * a * a), p.y, z + uTwist * p.x * (p.y + 0.3));
  }
  // The fin: a folded fan. x runs across it from -1 to 1 and y down it from 0 to 1.
  float fold(float x) { return acos(0.97 * cos(x * 15.708)) / 3.1416; }
  vec3 fin(vec2 q) {
    float swing = sin(uTime * 5.2 - q.y * 2.4) * (0.05 + 0.1 * uGust);
    return vec3((q.x * 0.27 + swing) * q.y, 0.74 + q.y * (0.37 - 0.05 * q.x * q.x), -0.1 + (fold(q.x) - 0.5) * 0.11 * q.y - 0.1 * q.y * q.y);
  }
  vec3 paper(vec2 p) { return uPart == 0 ? sail(p) : fin(p); }
`;

const VERT = LINE_VERT + PAPER + /* glsl */`
  uniform mat3 uTurn;
  uniform vec3 uAt;
  uniform float uSize;
  out vec2 vUv;
  out vec2 vFlat;
  void main() {
    vec2 uv = vec2(gl_VertexID >> 1, gl_InstanceID + 1 - (gl_VertexID & 1)) / float(${ROWS}) * 1.04 - 0.02;       // cut so that the spine runs along the edges
    vUv = uv;
    // the four corners of the sail: top, right, left and tail
    vFlat = uPart == 0 ? mix(mix(vec2(0.0, -1.0), vec2(1.0, -0.06), uv.x), mix(vec2(-1.0, -0.06), vec2(0.0, 1.0), uv.x), uv.y) : vec2(uv.x * 2.0 - 1.0, uv.y);
    vec3 p = uAt + uTurn * paper(vFlat) * uSize;
    vHigh = p.z;
    if (uPass == ${SHADOW}) p = vec3(p.xy + uFall * p.z, 0.0);
    vec3 s = seen(p);
    vPage = s.xy; vLine = vRun = vec3(0.0); vSide = vec2(0.0);
    gl_Position = onCanvas(s);
  }
`;

const FRAG = LINE_FRAG + LETTER + PAPER + /* glsl */`
  uniform mat3 uTurn;
  uniform float uSize, uShade;
  uniform vec3 uInk;
  in vec2 vUv;
  in vec2 vFlat;

  // how far inside the paper's edge this is
  float inside() {
    vec2 q = vUv;
    if (uPart == 1) { float x = abs(q.x * 2.0 - 1.0); return min(min(1.0 - x, q.y), 1.0 - 0.17 * (1.0 - abs(abs(x) * 2.0 - 1.0)) - q.y); }
    vec2 bow = 4.0 * q.yx * (1.0 - q.yx);      // its lower edges are cut a little hollow
    return min(min(q.x - 0.008 * bow.x, q.y - 0.008 * bow.y), min(1.0 - q.x - 0.045 * bow.x, 1.0 - q.y - 0.045 * bow.y));
  }
  float over(float d) { return clamp(0.5 - d / max(fwidth(d), 1e-5), 0.0, 1.0); }      // 1 where d is below zero
  // distance to the nearest cane: the straight spine, or the bow bent across it
  float cane(vec2 p) { return min(abs(p.x) - 0.0095, abs(p.y + 0.52 - 0.46 * p.x * p.x) / sqrt(1.0 + 0.85 * p.x * p.x) - 0.0085); }

  void main() {
    float d = inside(), a = over(-d);
    if (uPass == ${SHADOW}) {
      a = smoothstep(0.0, 0.12, d) * uShade * letter(vPage, 0.0) * smoothstep(0.0, 14.0, vHigh);
      if (a < 0.004) discard;
      colour = ink(vec3(0.085, 0.04, 0.02), a);
      return;
    }
    if (vHigh < 0.0) a *= 1.0 - letter(vPage, 0.0);                               // behind a letter
    if (a < 0.004) discard;
    vec2 p = vFlat; float e = p.x < 0.0 ? -0.012 : 0.012;                         // measured away from the spine, which keeps its crease sharp
    vec3 c = paper(p), n = normalize(cross((paper(p + vec2(e, 0.0)) - c) / e, (paper(p + vec2(0.0, 0.012)) - c) / 0.012));
    n = uTurn * n;
    vec3 l = light(), look = vec3(0.0, 0.0, 1.0);
    bool back = n.z < 0.0; if (back) n = -n;
    float lit = dot(n, l), sheen = max(dot(n, normalize(l + look)), 0.0);
    vec3 rgb = uInk;
    if (uPart == 0) {
      float moon = over(length(p + vec2(0.0, 0.02)) - 0.33), tips = over(0.735 - abs(p.x));
      rgb = mix(vec3(0.957, 0.945, 0.914), uInk, max(moon, tips));
      rgb *= 1.0 - 0.055 * over(d - 0.034) - 0.06 * over(abs(d - 0.034) - 0.002);          // the edge is folded over and glued
    }
    float grain = fract(sin(dot(floor(p * uSize * 1.4), vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    rgb *= mix(vec3(0.56, 0.535, 0.51), vec3(1.05), smoothstep(-0.2, 0.92, lit)) * (1.0 + 0.02 * grain);
    rgb += rgb * 0.12 * pow(sheen, 18.0);
    if (uPart == 0) {
      vec2 fall = (transpose(uTurn) * l).xy;
      float shade = smoothstep(0.022, -0.012, cane(p + fall * 0.05));
      rgb *= 1.0 - (back ? 0.0 : 0.34) * shade;
      float w = cane(p), stick = over(w);
      rgb = mix(rgb, back ? rgb * 0.62 : mix(vec3(0.045, 0.04, 0.035), vec3(0.34, 0.30, 0.25), smoothstep(-0.004, -0.009, w) * smoothstep(0.1, 0.9, lit)), stick);
    }
    // behind the name it is further off, and the letters shade it
    if (vHigh < 0.0) rgb *= mix(1.0, 0.62, smoothstep(0.0, 260.0, -vHigh)) * (1.0 - 0.8 * letter(vPage - uFall * vHigh * 0.55, 3.2));
    colour = ink(min(rgb, vec3(1.0)), a);
  }
`;

const HANG = [-0.32, 0.42, 1.6];                         // where its thread is tied, from the middle of the kite
const FACE = [-0.42, 0.44, 0.79], ROLL = 0.37;         // which way it faces, and how far it is turned
const TOW = [0, 1.18, 0.34];                           // while it flies, the thread trails behind its tail
export const LEAD = 1.2;                               // and this far ahead of the thread's end is its middle

export class Kite {
  // like: the page's thread, which its legs are more of
  constructor(gl, like) {
    this.gl = gl;
    this.program = new Program(gl, VERT, FRAG);
    this.vao = gl.createVertexArray();
    this.legs = new Thread(gl, LEG * 2 + 1, like);
    this.wraps = new Thread(gl, WRAP * 8 + 1, like);
    this.turn = new Float32Array(9);
    this.at = [0, 0, 0]; this.v = [0, 0, 0]; this.knot = [0, 0, 0];
    this.roll = ROLL; this.vroll = 0; this.tilt = [0, 0]; this.gust = 0; this.twist = 0;
    this.held = null; this.on = false;
    this.hang = HANG.slice(); this.n = FACE.slice(); this.depth = 0; this.grown = 1; this.flying = false;
  }

  // knot: where the thread starts, in space; size: half the kite's height; thick: half the thread's width
  place(knot, size, thick) {
    const first = !this.on;
    this.on = true; this.size = size; this.thick = thick;
    this.face(FACE, ROLL);
    const [x, y, z] = this.out(HANG);
    this.home = [knot[0] - x, knot[1] - y, knot[2] - z];
    if (first) this.at = this.home.slice();
    this.legs.fill(LEG * 2 + 1, 0); this.wraps.fill(WRAP * 8 + 1, 0);
  }

  // Turn it to face n, rolled by r: three directions, across it, down its spine and out of its face.
  face(n, r) {
    const l = Math.hypot(...n), N = n.map((v) => v / l), d = [-Math.sin(r), Math.cos(r), 0], k = d[0] * N[0] + d[1] * N[1];
    let y = [d[0] - N[0] * k, d[1] - N[1] * k, -N[2] * k]; const m = Math.hypot(...y); y = y.map((v) => v / m);
    this.turn.set([y[1] * N[2] - y[2] * N[1], y[2] * N[0] - y[0] * N[2], y[0] * N[1] - y[1] * N[0], ...y, ...N]);
  }

  // from the middle of the kite to a spot on it (in half-heights), as it is turned now
  out(p) { const t = this.turn, s = this.size * this.grown; return [0, 1, 2].map((k) => (t[k] * p[0] + t[3 + k] * p[1] + t[6 + k] * p[2]) * s); }

  // Fly along the thread's way and pull it out behind. x, y: where on the page it is; dir: the way it is
  // going; back: whether to pass behind the name; grown: its size, 0 to 1.
  fly(dt, now, x, y, dir, back, grown, stage) {
    const { at, v } = this, first = !this.flying, ease = (r) => (first ? 1 : 1 - Math.exp(-dt * r));
    this.flying = true; this.grown = grown;
    this.depth += ((back === null ? this.home[2] : back ? -170 : 150) - this.depth) * ease(back === null ? 4 : 8);
    let to = Math.atan2(dir[0], -dir[1]) + Math.sin(now * 8.5) * 0.09; to -= Math.round((to - this.roll) / (Math.PI * 2)) * Math.PI * 2;
    if (first) this.roll = to;
    this.vroll += ((to - this.roll) * 170 - this.vroll * 21) * dt; this.roll += this.vroll * dt;
    [-dir[0] * 0.5, -dir[1] * 0.5, 0.78].forEach((q, k) => { this.n[k] += (q - this.n[k]) * ease(9); });
    TOW.forEach((q, k) => { this.hang[k] += (q - this.hang[k]) * ease(12); });
    this.face(this.n, this.roll);
    const k = (stage.D - this.depth) / stage.D, o = this.out(this.hang), to3 = [stage.W / 2 + (x - stage.W / 2) * k, stage.vh / 2 + (y - stage.vh / 2) * k, this.depth];
    for (let j = 0; j < 3; j++) { v[j] = first ? 0 : mix(v[j], clamp((to3[j] - at[j]) / dt, -1500, 1500), 0.3); at[j] = to3[j]; this.knot[j] = at[j] + o[j]; }
    this.gust += (0.9 - this.gust) * ease(5); this.twist += (clamp(this.vroll * 0.05, -0.2, 0.2) - this.twist) * ease(8);
    this.now = now;
    this.tie();
  }

  // Ride the wind at the end of its thread. hand: the pointer on the page, or null
  update(dt, now, hand, stage) {
    const { at, v, home, size } = this, held = this.held;
    this.flying = false; this.grown += (1 - this.grown) * (1 - Math.exp(-dt * 8));
    const to = held ? stage.under(held[0], held[1], home[2] + 150) : [
      home[0] + (Math.sin(now * 0.53) * 0.10 + Math.sin(now * 1.27 + 1) * 0.045) * size,
      home[1] + (Math.sin(now * 0.86 + 0.6) * 0.075 + Math.sin(now * 1.9) * 0.03) * size,
      home[2] + Math.sin(now * 0.41 + 2) * 0.1 * size
    ];
    const k = held ? 70 : 15, c = held ? 11 : 2.3, steps = Math.max(1, Math.ceil(dt / 0.01)), h = dt / steps;
    let bx = 0, by = 0;
    if (hand && !held) {
      const s = stage.seen(...at), d = Math.hypot(s[0] - hand.x, s[1] - hand.y), w = smooth(size * 1.9, size * 0.4, d);
      bx = hand.vx * 2.6 * w; by = hand.vy * 2.6 * w;
    }
    for (let i = 0; i < steps; i++) for (let j = 0; j < 3; j++) {
      v[j] = clamp(v[j] + ((to[j] - at[j]) * k - v[j] * c + (j === 0 ? bx : j === 1 ? by : 0)) * h, -2400, 2400);
      at[j] += v[j] * h;
    }
    const speed = Math.hypot(v[0], v[1]), ease = 1 - Math.exp(-dt * 6);
    this.gust += (clamp(speed / 900, 0, 1) + 0.12 + 0.1 * Math.sin(now * 0.7) - this.gust) * ease;
    const lean = ROLL + clamp(v[0] * 0.0011, -0.7, 0.7) + Math.sin(now * 0.53 + 0.9) * 0.05;
    this.vroll += ((lean - this.roll) * 46 - this.vroll * 7) * dt; this.roll += this.vroll * dt;
    this.twist += (clamp(this.vroll * 0.1, -0.16, 0.16) + Math.sin(now * 0.9) * 0.014 - this.twist) * ease;
    this.tilt[0] += (clamp(v[0] * 0.0006, -0.4, 0.4) + Math.sin(now * 0.61) * 0.05 - this.tilt[0]) * ease;
    this.tilt[1] += (clamp(v[1] * 0.0006, -0.4, 0.4) + Math.sin(now * 0.77 + 1) * 0.04 - this.tilt[1]) * ease;
    const settle = 1 - Math.exp(-dt * 4.5);
    [FACE[0] - this.tilt[0], FACE[1] - this.tilt[1], FACE[2]].forEach((q, j) => { this.n[j] += (q - this.n[j]) * settle * 1.6; });
    HANG.forEach((q, j) => { this.hang[j] += (q - this.hang[j]) * settle; });
    this.face(this.n, this.roll);
    const o = this.out(this.hang); for (let j = 0; j < 3; j++) this.knot[j] = at[j] + o[j];
    this.now = now;
    this.tie();
  }

  // The two legs, drawn as one line: from high on the spine to the knot and back to low on it. The knot
  // is the thread wound round itself a few times.
  tie() {
    const { legs, wraps, at, knot } = this, d = legs.at, ends = [-0.5, 0.5].map((y) => this.out([0, y, -0.07 * y * y + 0.01]).map((v, k) => v + at[k]));
    for (let i = 0; i <= LEG * 2; i++) {
      const t = i / LEG - 1, u = Math.abs(t), end = ends[t < 0 ? 0 : 1], o = legs.o(i), sag = 4 * u * (1 - u) * this.size * 0.035;
      for (let k = 0; k < 3; k++) d[o + k] = mix(knot[k], end[k], u) + (k === 1 ? sag : 0);
      d[o + 3] = i;
    }
    legs.moved(0, LEG * 2);
    const along = [0, 1, 2].map((k) => (ends[0][k] + ends[1][k]) / 2 - knot[k]), l = Math.hypot(...along) || 1, [x, y, z] = along.map((v) => v / l), m = Math.hypot(x, y) || 1, r = this.thick * 1.15;
    for (let i = 0; i <= WRAP * 8; i++) {
      const a = i * Math.PI / 4, c = Math.cos(a) * r / m, s = Math.sin(a) * r / m, t = (i / 8 - WRAP / 2) * this.thick * 1.9, o = wraps.o(i);
      wraps.at[o] = knot[0] + x * t - y * c - x * z * s; wraps.at[o + 1] = knot[1] + y * t + x * c - y * z * s; wraps.at[o + 2] = knot[2] + z * t + m * m * s; wraps.at[o + 3] = i;
    }
    wraps.moved(0, WRAP * 8);
  }

  // Bring the end of the thread to the knot; the pull fades out along it. It starts `from` px along, and
  // a to b are the points in play.
  hold(thread, geo, a, b, from) {
    const k = Math.min(geo.n - 1, Math.round(from / geo.step)), x = this.knot[0] - geo.x[k], y = this.knot[1] - geo.y[k], z = this.knot[2] - geo.z[k];
    const reach = clamp(320 + Math.hypot(x, y) * 1.1, 320, 1100), d = thread.at;
    for (let i = Math.max(a, Math.floor(from / geo.step)); i <= Math.min(b, (from + reach) / geo.step); i++) {
      const u = clamp(1 - (i * geo.step - from) / reach, 0, 1), w = u * u, o = thread.o(i);
      d[o] += x * w; d[o + 1] += y * w; d[o + 2] += z * w;
    }
  }

  draw(pass, shared) {
    if (!this.on) return;
    const { gl } = this;
    this.program.use(shared).set({ uPass: pass, uTurn: this.turn, uAt: this.at, uSize: this.size * this.grown, uTime: this.now, uGust: this.gust, uTwist: this.twist });
    gl.bindVertexArray(this.vao);
    if (pass === SHADOW) { gl.disable(gl.DEPTH_TEST); gl.depthMask(false); }
    for (const part of [1, 0]) { this.program.set({ uPart: part }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (ROWS + 1) * 2, ROWS); }
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
    if (pass === INK) { this.legs.draw(0, LEG * 2, INK, shared, 1e9); this.wraps.draw(0, WRAP * 8, INK, shared, 1e9); }
  }
}
