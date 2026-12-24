import { Program, buffer, CORNERS } from './gl.js';
import { INK, LINE_FRAG, LINE_VERT } from './lines.js';
import { TAU } from './util.js';

/* Line drawing in space. Edges are fine lines like the ones in the flat drawings; faces are filled with
   the colour of the page, so a solid hides the lines behind it the way a careful drawing would. The
   whole drawing is made again every frame, which keeps moving parts simple. */
export const PALE = 0, HOT = 1, TUBE = 2, DASH = 3, DOT = 4;            // what a stretch of line looks like

const VERT = LINE_VERT + /* glsl */`
  layout(location = 0) in vec2 aCorner;
  layout(location = 1) in vec4 a0;   // x, y, z and how far along the line, for four points in a row
  layout(location = 2) in vec4 a1;
  layout(location = 3) in vec4 a2;
  layout(location = 4) in vec4 a3;
  layout(location = 5) in vec4 b1;   // half the width, the kind of line, how strong, 0 where the line is broken
  layout(location = 6) in vec4 b2;
  out float vAlong;
  out float vStrong;
  flat out int vKind;
  void main() {
    bool far = aCorner.x > 0.5;
    vec4 p = far ? a2 : a1, how = far ? b2 : b1;
    strip(far ? a1.xyz : a0.xyz, p.xyz, far ? a3.xyz : a2.xyz, aCorner.y, how.x);
    vAlong = p.w; vStrong = how.z; vKind = int(b1.y + 0.5);
    gl_Position.z += vKind == ${TUBE} ? 0.0022 : -0.002;                       // lines sit on top of what they are drawn on
    if (min(b1.w, b2.w) < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;
const FRAG = LINE_FRAG + /* glsl */`
  uniform vec3 uInk, uPale, uGround;
  uniform float uLine;
  in float vAlong;
  in float vStrong;
  flat in int vKind;
  void main() {
    float far = smoothstep(60.0, -190.0, vHigh), a = cover();
    vec3 rgb = mix(uPale, uGround, far * 0.55);
    if (vKind == ${HOT}) rgb = uInk;
    if (vKind == ${DOT}) { rgb = uInk; a = smoothstep(0.7, -0.7, (length(vec2(vAlong, vLine.x)) - vLine.y) * uView.w); }
    if (vKind == ${DASH}) a *= smoothstep(0.35, 0.65, abs(fract(vAlong / 8.0) - 0.5) * 2.0) * 0.75;
    if (vKind == ${TUBE}) {
      // a round pipe: filled with the page's colour, with a line down either side
      if (a < 0.03) discard;
      float side = smoothstep(uLine * 2.0 + 0.7 / uView.w, uLine * 2.0 - 0.7 / uView.w, vLine.y - abs(vLine.x));
      float round = 1.0 - abs(vLine.x) / vLine.y;
      colour = ink(mix(uGround + 0.014 + 0.022 * round, rgb, side * vStrong), a);
      return;
    }
    a *= vStrong;
    if (a < 0.01) discard;
    colour = ink(rgb, a);
  }
`;
const FILL_VERT = LINE_VERT + /* glsl */`
  layout(location = 0) in vec4 aPoint;         // x, y, z and how light the face is
  out float vLight;
  void main() { vLight = aPoint.w; vLine = vec3(0.0); vPage = vec2(0.0); vRun = vec3(0.0); vSide = vec2(0.0); vHigh = aPoint.z; gl_Position = onCanvas(seen(aPoint.xyz)); }
`;
const FILL_FRAG = /* glsl */`
  uniform vec3 uGround;
  in float vLight;
  out vec4 colour;
  void main() { colour = vec4(uGround + vLight, 1.0); }
`;

const LINES = 9000, TUBES = 1400, FACES = 4000;

// A run of points in a buffer that is filled again every frame.
class Runs {
  constructor(gl, max) {
    this.gl = gl; this.max = max; this.n = 0;
    this.at = new Float32Array(max * 4); this.how = new Float32Array(max * 4);
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    buffer(gl, CORNERS); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.atBuf = buffer(gl, this.at, gl.DYNAMIC_DRAW);
    for (let k = 0; k < 4; k++) { gl.enableVertexAttribArray(1 + k); gl.vertexAttribPointer(1 + k, 4, gl.FLOAT, false, 16, k * 16); gl.vertexAttribDivisor(1 + k, 1); }
    this.howBuf = buffer(gl, this.how, gl.DYNAMIC_DRAW);
    for (let k = 0; k < 2; k++) { gl.enableVertexAttribArray(5 + k); gl.vertexAttribPointer(5 + k, 4, gl.FLOAT, false, 16, 16 + k * 16); gl.vertexAttribDivisor(5 + k, 1); }
    gl.bindVertexArray(null);
  }
  push(x, y, z, s, w, kind, strong, on) {
    if (this.n >= this.max) return;
    const o = this.n++ * 4, a = this.at, h = this.how;
    a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = s; h[o] = w; h[o + 1] = kind; h[o + 2] = strong; h[o + 3] = on;
  }
  // once more, out of sight: breaks the line and gives its ends a neighbour
  again() { const o = (this.n - 1) * 4, a = this.at; this.push(a[o], a[o + 1], a[o + 2], a[o + 3], 0, 0, 0, 0); }
  draw() {
    const { gl, n } = this; if (n < 4) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.atBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.at, 0, n * 4);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.howBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.how, 0, n * 4);
    gl.bindVertexArray(this.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n - 3);
  }
}

export class Pen {
  constructor(gl) {
    this.gl = gl;
    this.program = new Program(gl, VERT, FRAG); this.filler = new Program(gl, FILL_VERT, FILL_FRAG);
    this.lines = new Runs(gl, LINES); this.tubes = new Runs(gl, TUBES);
    this.faces = new Float32Array(FACES * 4);
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    this.faceBuf = buffer(gl, this.faces, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    this.m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]; this.p = [0, 0, 0];
    this.width = 0.75; this.strong = 1;
  }

  start(eye) { this.lines.n = this.tubes.n = this.nf = 0; this.eye = eye; this.strong = 1; }

  // m: three rows of four. Everything drawn from now on is moved by it.
  move(m) { this.m = m; this.scale = Math.hypot(m[0], m[4], m[8]); }
  put(x, y, z) { const m = this.m, p = this.p; p[0] = m[0] * x + m[1] * y + m[2] * z + m[3]; p[1] = m[4] * x + m[5] * y + m[6] * z + m[7]; p[2] = m[8] * x + m[9] * y + m[10] * z + m[11]; return p; }

  // A flat, convex face: x, y, z of each corner in a row. Unless told, its light comes from the way it is turned.
  face(c, light) {
    const f = this.faces, w = [], n = c.length / 3; if (this.nf + (n - 2) * 3 > FACES) return;
    for (let i = 0; i < n; i++) w.push(this.put(c[i * 3], c[i * 3 + 1], c[i * 3 + 2]).slice());
    if (light === undefined) {
      const u = w[1].map((v, k) => v - w[0][k]), v = w[n - 1].map((q, k) => q - w[0][k]);
      let nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0]; const l = (Math.hypot(nx, ny, nz) || 1) * (nz < 0 ? -1 : 1);
      light = 0.075 * Math.max(0, (-0.42 * nx - 0.62 * ny + 0.5 * nz) / l);
    }
    for (let i = 1; i < n - 1; i++) for (const q of [w[0], w[i], w[i + 1]]) { const o = this.nf++ * 4; f[o] = q[0]; f[o + 1] = q[1]; f[o + 2] = q[2]; f[o + 3] = light; }
  }

  // A straight edge.
  edge(x0, y0, z0, x1, y1, z1, kind = PALE) {
    const L = this.lines, w = this.width, s = this.strong, a = this.put(x0, y0, z0).slice(), b = this.put(x1, y1, z1), d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    L.push(a[0], a[1], a[2], 0, w, kind, s, 0); L.push(a[0], a[1], a[2], 0, w, kind, s, 1); L.push(b[0], b[1], b[2], d, w, kind, s, 1); L.push(b[0], b[1], b[2], d, w, kind, s, 0);
  }
  // The edges of a face, corner to corner.
  outline(c) { const n = c.length; for (let i = 0; i < n; i += 3) { const j = (i + 3) % n; this.edge(c[i], c[i + 1], c[i + 2], c[j], c[j + 1], c[j + 2]); } }

  // A smooth curve through points (x, y, z in a row); with a radius it is a pipe.
  curve(c, radius = 0, kind = PALE) {
    const L = radius ? this.tubes : this.lines, w = radius ? radius * this.scale : this.width, k = radius ? TUBE : kind; let s = 0, q = null;
    for (let i = 0; i < c.length; i += 3) {
      const p = this.put(c[i], c[i + 1], c[i + 2]); if (q) s += Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
      if (!i) L.push(p[0], p[1], p[2], 0, w, k, this.strong, 0);
      L.push(p[0], p[1], p[2], s, w, k, this.strong, 1); q = p.slice();
    }
    L.again();
  }

  // A circle round c in the plane of the unit vectors u and v. With `fill` it is a disc.
  circle(cx, cy, cz, r, u, v, { fill = false, line = true, light, kind = PALE, n = 40 } = {}) {
    if (line) this.bow([cx, cy, cz], r, u, v, 0, Math.PI, n, kind); if (!fill) return;
    const f = [];
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, c = Math.cos(a) * r, d = Math.sin(a) * r; f.push(cx + u[0] * c + v[0] * d, cy + u[1] * c + v[1] * d, cz + u[2] * c + v[2] * d); }
    this.face(f, light);
  }
  // Part of one: w to either side of angle m, measured from u towards v.
  bow(o, r, u, v, m, w, n = 40, kind = PALE) {
    const L = this.lines, k = this.strong; n = Math.max(6, Math.ceil(n * w / Math.PI)); let s = 0, qx, qy, qz;
    for (let i = -1; i <= n + 1; i++) {
      const a = m - w + 2 * w * i / n, c = Math.cos(a) * r, d = Math.sin(a) * r, p = this.put(o[0] + u[0] * c + v[0] * d, o[1] + u[1] * c + v[1] * d, o[2] + u[2] * c + v[2] * d);
      if (i > -1) s += Math.hypot(p[0] - qx, p[1] - qy, p[2] - qz); qx = p[0]; qy = p[1]; qz = p[2];
      L.push(p[0], p[1], p[2], s, this.width, kind, k, i >= 0 && i <= n ? 1 : 0);
    }
  }

  // Does something at o that faces the way of n show its face to the reader?
  shows(o, n) { const p = this.put(...o), e = this.eye, m = this.m; let s = 0; for (let k = 0; k < 3; k++) s += (m[k * 4] * n[0] + m[k * 4 + 1] * n[1] + m[k * 4 + 2] * n[2]) * (e[k] - p[k]); return s > 0; }

  // Which part of a round bar faces the reader: the middle of it, as an angle from u towards v, and
  // how far it goes to either side. Beyond that the bar curves out of sight.
  facing(o, r, u, v) {
    const e = this.eye, m = this.m, p = this.put(...o); let a = 0, b = 0;
    for (let k = 0; k < 3; k++) { const d = e[k] - p[k]; a += (m[k * 4] * u[0] + m[k * 4 + 1] * u[1] + m[k * 4 + 2] * u[2]) * d; b += (m[k * 4] * v[0] + m[k * 4 + 1] * v[1] + m[k * 4 + 2] * v[2]) * d; }
    const l = Math.hypot(a, b) / this.scale / this.scale;
    return [Math.atan2(b, a), l > r ? Math.acos(r / l) : 0];
  }

  // A round bar from a to b, across which u and v point. Its foot can be cut at a slant: `slant` is how
  // far that goes up the bar for each unit along u. Rings go round it at the given places.
  bar(a, b, r, u, v, { slant = 0, rings = [], light = 0.02 } = {}) {
    const [m, w] = this.facing(a, r, u, v);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), ax = [0, 1, 2].map((k) => (b[k] - a[k]) / len), su = [0, 1, 2].map((k) => u[k] + ax[k] * slant);
    if (slant) this.circle(...a, r, su, v, { fill: true, light, line: false });
    if (w) {
      const at = (q, f, g) => [0, 1, 2].map((k) => q[k] + g[k] * Math.cos(f) * r + v[k] * Math.sin(f) * r), c = [at(a, m - w, su), at(b, m - w, u), at(b, m + w, u), at(a, m + w, su)];
      this.face(c.flat(), light); this.edge(...c[0], ...c[1]); this.edge(...c[2], ...c[3]);
      this.bow(a, r, su, v, m, w); rings.forEach((q) => this.bow(q, r, u, v, m, w));
    }
    const top = this.shows(b, ax);
    this.circle(...b, r, u, v, { fill: true, light: top ? undefined : light });
    return top;
  }

  // A small round dot, always facing the reader.
  dot(x, y, z, r) {
    const L = this.lines, p = this.put(x, y, z), w = r * this.scale, s = this.strong; if (w < 0.2) return;
    L.push(p[0] - w, p[1], p[2], -w, w, DOT, s, 0); L.push(p[0] - w, p[1], p[2], -w, w, DOT, s, 1); L.push(p[0] + w, p[1], p[2], w, w, DOT, s, 1); L.push(p[0] + w, p[1], p[2], w, w, DOT, s, 0);
  }

  draw(shared) {
    const { gl } = this, look = { uPass: INK, uPale: [0.945, 0.933, 0.902], uGround: [0.0196, 0.0196, 0.0196], uLine: this.width };
    if (this.nf) {
      this.filler.use(shared).set(look);
      gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.faceBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.faces, 0, this.nf * 4);
      gl.drawArrays(gl.TRIANGLES, 0, this.nf);
    }
    this.program.use(shared).set(look);
    this.tubes.draw();
    gl.depthMask(false); this.lines.draw(); gl.depthMask(true);
  }
}
