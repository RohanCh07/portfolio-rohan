import { Program } from './gl.js';
import { LETTER, LINE_VERT, SHADOW } from './lines.js';
import { TAU, clamp, mix, smooth } from './util.js';

/* The yo-yo on the other end of the thread. The rest of the thread is wound up inside it, so it runs
   out as the yo-yo goes down the page and winds back in as it comes up. One half is ivory and the
   other orange, and the thread is held between them.

   It is a solid of revolution with no mesh: every pixel follows a line of sight to its surface, which
   keeps the edges clean at any size and gives the groove its real shade. Lengths are in radii. */
const VERT = LINE_VERT + /* glsl */`
  uniform vec3 uAt;
  uniform float uSize;
  out vec3 vSpot;                              // the spot on a flat card through its middle that this pixel looks at
  void main() {
    vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
    vSpot = vec3(c * (uPass == ${SHADOW} ? 1.9 : 1.32), 0.0);
    vec3 p = uAt + vSpot * uSize;
    if (uPass == ${SHADOW}) p = vec3(p.xy + uFall * p.z, 0.0);
    vec3 s = seen(p);
    vPage = s.xy; vHigh = uAt.z; vLine = vRun = vec3(0.0); vSide = vec2(0.0);
    gl_Position = onCanvas(s);
  }
`;

const FRAG = LETTER + /* glsl */`
  uniform vec3 uEye, uAt, uInk;
  uniform vec4 uView;
  uniform vec2 uFall;
  uniform int uPass, uHalf, uFine;             // uHalf: 0 all of it, 1 the orange half, -1 the ivory one
  uniform mat3 uTurn;                          // its axle, then right and down on its face
  uniform float uSize, uSpin, uBlur, uWound, uShade, uPaper, uMarkTo;
  uniform sampler2D uMark;
  in vec3 vSpot;
  in vec2 vPage;
  in float vHigh;
  out vec4 colour;

  const float GAP = 0.075, DEEP = 0.5, DISH = 0.7;

  float rim(float r) { return GAP + DEEP - 0.12 * r * r; }                     // how far out along the axle its face is
  float carve(float a, float b) { float h = max(0.035 - abs(a - b), 0.0); return max(a, b) + h * h * 7.0; }      // cut b out of a, with a rounded edge
  float solid(vec3 q) {
    float r = length(q.yz), h = uHalf == 0 ? abs(q.x) : q.x * float(uHalf), b = rim(r) * 0.5 - GAP * 0.5, x = h - GAP - b;
    float round = x > 0.0 ? 0.185 : 0.05;
    vec2 d = vec2(abs(x) - b, r - 1.0) + round;
    float half_ = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - round;
    float dish = max(r - DISH, rim(r) - 0.05 - h);                             // the face is sunk a little
    half_ = carve(half_, -dish);
    if (uHalf != 0) return half_;
    return min(half_, max(r - uWound, abs(q.x) - GAP));                        // the thread wound between the halves
  }
  vec3 normal(vec3 q) {
    vec2 e = vec2(1.0, -1.0) * 0.004;
    return normalize(e.xyy * solid(q + e.xyy) + e.yyx * solid(q + e.yyx) + e.yxy * solid(q + e.yxy) + e.xxx * solid(q + e.xxx));
  }

  // what its polish reflects: a long lamp up where the light is, a warm floor, and the dark
  vec3 room(vec3 d, vec3 l) {
    vec3 side = normalize(cross(l, vec3(0.0, 1.0, 0.0))), up = cross(side, l);
    vec2 w = abs(vec2(dot(d, side), dot(d, up)) / max(dot(d, l), 1e-3));
    float lamp = dot(d, l) > 0.0 ? smoothstep(0.62, 0.42, w.x) * smoothstep(0.26, 0.14, w.y) : 0.0;
    return vec3(1.0, 0.985, 0.95) * lamp * 11.0 + vec3(1.0, 0.45, 0.28) * 0.5 * smoothstep(0.35, 0.9, d.y) + vec3(0.16) * smoothstep(0.2, -0.8, d.y);
  }

  float mark(vec2 f, int cell, float pixel) {
    float sum = 0.0;                           // smeared round while it spins fast
    for (int i = 0; i < 7; i++) {
      float a = uSpin - uBlur * float(i) / 7.0, c = cos(a), s = sin(a);
      vec2 g = vec2(c * f.x + s * f.y, c * f.y - s * f.x) / DISH;
      sum += textureLod(uMark, vec2((clamp(g.x, -0.98, 0.98) * 0.5 + 0.5 + float(cell)) / 3.0, g.y * 0.5 + 0.5), max(0.0, log2(pixel * 150.0))).r;
    }
    return sum / 7.0;
  }

  // the colour where a line of sight meets it; a says how much of the pixel it fills, z how high it is
  vec3 look(vec3 from, vec3 way, float pixel, out float a, out float z) {
    a = 0.0; z = -1e4;
    float b = dot(from, way), inside = b * b - dot(from, from) + 1.36;            // a ball just big enough to hold it
    if (inside < 0.0) return vec3(0.0);
    float t = max(0.0, -b - sqrt(inside)), near = 1e3, at = 0.0;
    for (int i = 0; i < 56; i++) {
      float d = solid(from + way * t);
      if (d < near) { near = d; at = t; }
      if (d < 0.0012 || t > 2.9) break;
      t += d * 0.8;
    }
    at += min(near, 0.0) - 0.0005;             // back out if the last step went in
    a = 1.0 - smoothstep(0.0, pixel, near - 0.0012);
    if (a <= 0.0) return vec3(0.0);
    vec3 q = from + way * at, n = normal(q), l = normalize(vec3(-uFall, 0.72)) * uTurn;
    z = uAt.z + (uTurn * q).z * uSize;
    float r = length(q.yz), h = abs(q.x);
    bool wound = uHalf == 0 && h < GAP + 0.004 && r < uWound + 0.012;
    vec3 pale = vec3(0.955, 0.943, 0.912), body = wound ? uInk * (0.72 + 0.28 * sin(q.x * 180.0)) : q.x > 0.0 ? uInk : pale;
    if (!wound && r < DISH + 0.004 && h > rim(r) - 0.07) {
      vec2 f = q.x > 0.0 ? q.yz : vec2(-q.y, q.z); int own = q.x > 0.0 ? 2 : 1;
      float m = mix(mark(f, 0, pixel), mark(f, own, pixel), uMarkTo);
      m = max(m, smoothstep(pixel, -pixel, abs(r - 0.6) - 0.012));             // and a fine ring round it
      body = mix(body, vec3(0.045, 0.04, 0.035), m);
    }
    float shade = 1.0, s = 0.03;
    for (int i = 0; i < 12; i++) { float d = solid(q + n * 0.01 + l * s); shade = min(shade, 9.0 * d / s); if (shade < 0.01 || s > 2.0) break; s += clamp(d, 0.04, 0.3); }
    shade = clamp(shade, 0.0, 1.0);
    float deep = uHalf == 0 ? mix(0.22, 1.0, max(smoothstep(GAP * 0.6, GAP + 0.1, h), smoothstep(0.9, 1.0, r))) : 1.0;      // little light gets into the groove
    vec3 up = vec3(0.0, -1.0, 0.0) * uTurn;
    float lit = max(dot(n, l), 0.0) * shade, face = max(dot(n, -way), 0.0);
    vec3 rgb = body * (0.30 + 0.16 * dot(n, up) + 0.80 * lit) * deep;
    float gloss = wound ? 0.0 : 0.045 + 0.75 * pow(1.0 - face, 5.0);
    rgb += room(uTurn * reflect(way, n), normalize(vec3(-uFall, 0.72))) * gloss * mix(0.35, 1.0, shade) * deep;
    return min(rgb, vec3(1.0));
  }

  void main() {
    float k = uEye.z / (uEye.z - uAt.z), pixel = 1.0 / (uView.w * uSize * k);
    if (uPass == ${SHADOW}) {
      // a soft disc, thinner the more it is seen edge on by the light
      vec3 axle = uTurn[0]; vec2 flat_ = length(axle.xy) > 1e-3 ? normalize(axle.xy) : vec2(1.0, 0.0);
      vec2 q = vec2(dot(vSpot.xy, flat_), dot(vSpot.xy, vec2(-flat_.y, flat_.x)));
      q.x /= mix(0.62, 1.0, abs(axle.z));
      float soft = clamp(vHigh / uSize * 0.12, 0.06, 0.7), a = smoothstep(1.0 + soft, 1.0 - soft, length(q));
      a *= uShade * max(uPaper, letter(vPage, 2.0)) * mix(1.0, 0.45, smoothstep(40.0, 160.0, vHigh));
      if (a < 0.004) discard;
      colour = vec4(vec3(0.085, 0.04, 0.02) * a, a);
      return;
    }
    vec3 way = normalize(uAt + vSpot * uSize - uEye), sum = vec3(0.0);
    float all = 0.0, top = -1e4;
    for (int i = 0; i < uFine; i++) {
      vec2 off = uFine == 2 ? vec2(float(i) * 0.5 - 0.25) : vec2(i & 1, i >> 1) * 0.5 - 0.25 + vec2(0.125, -0.125) * vec2(1 - (i >> 1) * 2, 1 - (i & 1) * 2);
      vec3 spot = vSpot + vec3(off * pixel, 0.0);
      float a, z; vec3 rgb = look((spot - way * 1.5) * uTurn, way * uTurn, pixel, a, z);
      sum += rgb * a; all += a; top = max(top, z);
    }
    all /= float(uFine); sum /= float(uFine);
    if (all < 0.004) discard;
    if (top < 0.0) { float hid = 1.0 - letter(vPage, 0.0); all *= hid; sum *= hid; if (all < 0.004) discard; }      // behind a letter
    colour = vec4(sum, all);
    gl_FragDepth = all > 0.5 ? 1.0 - 0.25 * uEye.z / (uEye.z - top) : 1.0;
  }
`;

const REACH = 230;                                     // how much of the thread above it is drawn along when it swings

export class Yoyo {
  constructor(gl) {
    this.gl = gl;
    this.program = new Program(gl, VERT, FRAG);
    this.vao = gl.createVertexArray();
    this.mark = gl.createTexture();
    this.at = [0, 0, 0]; this.turn = new Float32Array(9);
    this.lag = [0, 0]; this.vlag = [0, 0]; this.was = null;
    this.dir = [0, 1]; this.spin = 0; this.vspin = 0; this.climb = 0; this.jump = null; this.aside = 0;
    this.on = false; this.grown = 1; this.tip = 0; this.paper = 0; this.wound = 0.7;
    this.halves = [0, 1].map(() => ({ at: [0, 0, 0], turn: new Float32Array(9) })); this.apart = 0;
  }

  // size: its radius; like: an element whose lettering its face copies
  place(size, like) {
    if (!this.on) this.size = size;
    this.on = true;
    const cs = getComputedStyle(like), font = `${cs.fontWeight} 112px ${cs.fontFamily}`, key = font + document.fonts.check(font);
    if (key === this.key) return;                      // its face is painted once, and again if the lettering arrives late
    this.key = key;
    const c = document.createElement('canvas'), w = 256, pen = c.getContext('2d'), { gl } = this;
    c.width = w * 3; c.height = w;
    pen.fillStyle = '#fff'; pen.textAlign = 'center'; pen.textBaseline = 'alphabetic';
    pen.font = font;
    if ('letterSpacing' in pen) pen.letterSpacing = '-7px';
    pen.fillText('RC', w / 2 - 3, w / 2 + 40);
    pen.font = '600 128px "IBM Plex Mono", monospace'; if ('letterSpacing' in pen) pen.letterSpacing = '0px';
    pen.fillText('{', w * 1.5 - 47, w / 2 + 40); pen.fillText('}', w * 1.5 + 47, w / 2 + 40);
    pen.translate(w * 2.5, w / 2); pen.beginPath();    // the little star people draw for AI
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, r = 74; if (!i) pen.moveTo(r, 0); pen.quadraticCurveTo(0, 0, Math.cos(a + Math.PI / 2) * r, Math.sin(a + Math.PI / 2) * r); }
    pen.fill();
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.mark);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.activeTexture(gl.TEXTURE0);
  }

  // Its axle lies across the thread and leans towards the reader by `lean`: three directions, along the
  // axle, then right and down on its face.
  face(turn, dir, lean) {
    const l = Math.hypot(...dir) || 1, c = Math.cos(lean), a = [dir[1] / l * c, -dir[0] / l * c, Math.sin(lean)];
    let r = [1 - a[0] * a[0], -a[0] * a[1], -a[0] * a[2]]; const m = Math.hypot(...r); r = r.map((v) => v / m);
    turn.set([...a, ...r, a[1] * r[2] - a[2] * r[1], a[2] * r[0] - a[0] * r[2], a[0] * r[1] - a[1] * r[0]]);
  }

  // Send it up its thread and let it drop again, a little lower each time.
  toss(height) { if (!this.jump || this.jump.h < height * 0.5) this.jump = { t: 0, h: height }; }

  // How far down the thread it is, when `drawn` of it is out: it may be on its way up, or have moved
  // along by `aside` to be out of the way.
  reach(dt, drawn, aside) {
    this.aside += clamp((aside - this.aside) * (1 - Math.exp(-dt * (aside ? 5 : 9))), -1500 * dt, 1500 * dt);
    if (this.jump) {
      const j = this.jump, long = 0.34 + Math.sqrt(j.h) * 0.075; j.t += dt / long;
      if (j.t >= 1) { j.t = 0; j.h *= 0.36; if (j.h < 7) this.jump = null; }
      const u = j.t * 2 - 1; this.climb = this.jump ? j.h * (1 - u * u) : 0;
    }
    return (this.tip = Math.max(0, drawn + this.aside - this.climb));
  }

  // Hang it on the end of the thread. p: where that is, in space; dir: the way the thread runs there;
  // ran: how much has just run out of it; tied: it can't swing by itself
  hang(dt, now, p, dir, ran, hand, tied) {
    const ease = 1 - Math.exp(-dt * 7), l = Math.hypot(...dir) || 1;
    for (let k = 0; k < 2; k++) this.dir[k] += (dir[k] / l - this.dir[k]) * ease;
    // it has weight: when the thread moves off it hangs back, then swings after it
    const { lag, vlag, was } = this;
    if (tied) lag[0] = lag[1] = vlag[0] = vlag[1] = 0;
    else if (was) for (let k = 0; k < 2; k++) {
      lag[k] = clamp(lag[k] - (p[k] - was[k]) * 0.3, -46, 46);
      if (hand) vlag[k] += (k ? hand.vy : hand.vx) * 9 * dt * smooth(this.size * 2.2, this.size * 0.6, Math.hypot(p[0] - hand.x, p[1] - hand.y));       // it can be knocked
      vlag[k] = clamp(vlag[k] + (-lag[k] * 46 - vlag[k] * 4.4) * dt, -900, 900); lag[k] = clamp(lag[k] + vlag[k] * dt, -60, 60);
    }
    this.was = p.slice();
    this.roll(dt, ran);
    const high = Math.max(p[2], this.size * 1.1 + 4);
    this.at = [p[0] + lag[0], p[1] + lag[1], high];
    this.off = [lag[0], lag[1], high - p[2]];
    this.face(this.turn, this.dir, 0.92 + Math.sin(now * 0.47) * 0.13 + clamp(lag[0] * 0.006, -0.2, 0.2));
    this.apart = 0;
  }

  // It turns as the thread runs out, and comes to rest the right way up.
  roll(dt, ran) {
    const want = clamp(ran / dt / (this.size * 0.42), -46, 46);
    this.vspin += (want - this.vspin) * (Math.abs(want) > Math.abs(this.vspin) ? 1 - Math.exp(-dt * 16) : 1 - Math.exp(-dt * 1.7));
    if (Math.abs(this.vspin) < 2.2 && !this.jump) { const up = Math.round(this.spin / TAU) * TAU; this.vspin += ((up - this.spin) * 9 - this.vspin * 3.2) * dt; }
    this.spin += this.vspin * dt; this.blur = this.vspin * Math.min(dt, 1 / 60);
  }

  // Go round the skills circle in two halves: the backend half down the left, the AI half down the right.
  // ring: the circle's middle and radius; half: how far down they are, 0 to 1
  round(dt, now, ring, half, ran) {
    const u = this.apart = smooth(0, 0.075, half) * smooth(1, 0.925, half), lean = 0.92 + Math.sin(now * 0.47) * 0.13;
    this.roll(dt, ran); this.was = null; this.dir = [0, 1]; this.lag = [0, 0]; this.vlag = [0, 0];
    this.halves.forEach((h, i) => {
      const s = i ? 1 : -1, a = half * Math.PI * s;
      const r = ring[2] - this.size * 0.94 * u;        // they roll along the inside of it, clear of the words around it
      h.at = [ring[0] + Math.sin(a) * r, ring[1] - Math.cos(a) * r, this.size * 1.1 + 4];
      // the ivory half opens like the cover of a book, so that it shows its face too
      this.face(h.turn, [Math.cos(a) * s * u, mix(1, Math.sin(a) * s, u)], s > 0 ? lean : mix(lean, -lean, u));
    });
  }

  // Whether it is still moving by itself.
  get restless() { return !!this.jump || Math.abs(this.vspin) > 0.02 || Math.abs(this.vlag[0]) + Math.abs(this.vlag[1]) > 0.6; }

  // Bring the end of the thread to its axle; a to b are the points in play this frame.
  hold(thread, geo, a, b) {
    const { off, tip } = this, d = thread.at;
    for (let i = Math.max(a, Math.floor((tip - REACH) / geo.step)); i <= Math.min(b, Math.ceil(tip / geo.step) + 2); i++) {
      const s = i * geo.step, w = smooth(tip - REACH, tip, s), o = thread.o(i);
      d[o] += off[0] * w; d[o + 1] += off[1] * w; d[o + 2] += off[2] * smooth(tip - REACH * 0.6, tip, s) * (1 - geo.near[i]);      // it still goes under words
    }
  }

  draw(pass, shared) {
    if (!this.on) return;
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.mark); gl.activeTexture(gl.TEXTURE0);
    this.program.use(shared).set({ uPass: pass, uMark: 1, uAt: this.at, uTurn: this.turn, uSize: this.size * this.grown, uSpin: this.spin, uBlur: this.blur, uWound: this.wound, uHalf: 0, uMarkTo: 0, uPaper: this.paper, uFine: shared.uView[3] < 1.6 ? 4 : 2 });
    gl.bindVertexArray(this.vao);
    if (pass === SHADOW) { gl.disable(gl.DEPTH_TEST); gl.depthMask(false); }
    if (this.apart > 0) this.halves.forEach((h, i) => {
      this.program.set({ uHalf: i ? 1 : -1, uAt: h.at, uTurn: h.turn, uSpin: i ? this.spin : -this.spin, uMarkTo: this.apart });
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
    else gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
  }
}
