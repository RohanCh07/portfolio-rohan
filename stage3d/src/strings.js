import { Program, buffer } from './gl.js';
import { GAP, INK, LINE_FRAG, LINE_VERT } from './lines.js';
import { Thread } from './thread.js';
import { TAU } from './util.js';

/* The skills circle, strung like string art. The page's thread parts at the top and runs down both
   sides; from it, fine threads cross to a second circle far behind that slowly turns, so they meet in
   the middle: ivory from the backend side, orange from the AI side, and neither holds without the
   other. Brush them, or point at a skill, and they ring. */
const COUNT = 144, STEPS = 24, ARC = 260;

const VERT = LINE_VERT + /* glsl */`
  layout(location = 0) in vec2 aString;        // where on the circle it starts, and a random number
  layout(location = 1) in float aLoud;         // how hard it is ringing
  uniform vec3 uRing;                          // the circle: centre and radius
  uniform float uTime, uTurn, uDeep, uHalf;
  out float vGrown;
  out float vFrom;
  out float vLoud;

  vec3 at(float t) {
    float a = aString.x, b = a + uTurn;
    vec3 p = mix(vec3(uRing.xy + uRing.z * vec2(sin(a), -cos(a)), 0.0), vec3(uRing.xy + uRing.z * vec2(sin(b), -cos(b)), -uDeep), t);
    p.xy += vec2(cos(a + uTurn * 0.5), sin(a + uTurn * 0.5)) * aLoud * sin(t * 3.1416) * sin(uTime * 46.0 + aString.y * 6.0) * 6.0;
    return p;
  }

  void main() {
    float t = float(gl_VertexID >> 1) / float(${STEPS}), side = float(gl_VertexID & 1) * 2.0 - 1.0;
    strip(at(t - 0.02), at(t), at(t + 0.02), side, 0.5);
    float gone = abs(aString.x) / 3.1416;      // how far round from the top it starts, 0 to 1
    vGrown = t - clamp((uHalf - gone) * 7.0, 0.0, 1.0) * 1.05;
    vFrom = aString.x; vLoud = aLoud;
  }
`;

const FRAG = LINE_FRAG + /* glsl */`
  uniform vec3 uInk, uPale;
  in float vGrown;
  in float vFrom;
  in float vLoud;
  void main() {
    float a = cover() * smoothstep(0.0, -0.03, vGrown);
    if (a < 0.004) discard;
    vec3 rgb = vFrom < 0.0 ? uPale : uInk;
    a *= mix(vFrom < 0.0 ? 0.62 : 0.95, 0.26, smoothstep(0.0, 560.0, -vHigh)) + 0.5 * vLoud;
    colour = ink(rgb, min(a, 1.0));
  }
`;

export class Strings {
  // like: the page's thread, so the circle is drawn as more of the same
  constructor(gl, like) {
    this.gl = gl;
    this.program = new Program(gl, VERT, FRAG);
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    let n = 11; const list = this.list = new Float32Array(COUNT * 2);
    for (let i = 0; i < COUNT; i++) { n = (n * 16807) % 2147483647; list[i * 2] = ((i + 0.5) / COUNT - 0.5) * TAU; list[i * 2 + 1] = n / 2147483647; }
    buffer(gl, list); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(0, 1);
    this.loud = new Float32Array(COUNT); this.loudBuf = buffer(gl, this.loud, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1);
    gl.bindVertexArray(null);
    this.sides = [-1, 1].map(() => new Thread(gl, ARC, like));
    this.turn = 2.25; this.on = false;
  }

  // svg: the page's own flat drawing of the circle
  place(svg, stage) {
    this.on = !!svg && window.innerWidth > 1100 && svg.getClientRects().length > 0;
    if (!this.on) return;
    const m = svg.getScreenCTM(), mr = stage.main.getBoundingClientRect(), r = 330 * m.d;
    this.ring = [500 * m.a + m.e - mr.left, 350 * m.d + m.f - mr.top, r];
    this.top = this.ring[1] - r; this.bottom = this.ring[1] + r;
    this.sides.forEach((line, s) => {
      line.fill(ARC, 0);
      for (let i = 0; i < ARC; i++) {
        const u = i / (ARC - 1), a = u * Math.PI * (s ? 1 : -1), o = line.o(i), d = line.at;
        d[o] = this.ring[0] + Math.sin(a) * r; d[o + 1] = this.ring[1] - Math.cos(a) * r; d[o + 2] = 0; d[o + 3] = u * 1000;
      }
      line.moved(0, ARC - 1);
    });
  }

  // Touch the strings that start near a point on the page.
  pluck(x, y) {
    const a = Math.atan2(x - this.ring[0], this.ring[1] - y);
    for (let i = 0; i < COUNT; i++) { const d = Math.sin((this.list[i * 2] - a) / 2); this.loud[i] = Math.max(this.loud[i], 0.9 * Math.exp(-d * d * 420)); }
  }

  // Ring every string that the pointer has just crossed, on its way from (x0, y0) to (x1, y1).
  brush(x0, y0, x1, y1, stage) {
    const { ring, turn, list, loud } = this, speed = Math.min(1, Math.hypot(x1 - x0, y1 - y0) / 24);
    for (let i = 0; i < COUNT; i++) {
      const a = list[i * 2], b = a + turn, p = stage.seen(ring[0] + ring[2] * Math.sin(a), ring[1] - ring[2] * Math.cos(a), 0), q = stage.seen(ring[0] + ring[2] * Math.sin(b), ring[1] - ring[2] * Math.cos(b), -ring[2] * DEEP);
      const side = (x, y) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]), over = (x, y) => (x1 - x0) * (y - y0) - (y1 - y0) * (x - x0);
      if (side(x0, y0) * side(x1, y1) < 0 && over(p[0], p[1]) * over(q[0], q[1]) < 0) loud[i] = Math.max(loud[i], 0.35 + 0.65 * speed);
    }
  }

  draw(shared, half, dt, now) {
    if (half <= 0.002) return;
    const { gl, ring, loud } = this, fade = Math.exp(-dt * 2.4);
    for (let i = 0; i < COUNT; i++) loud[i] = loud[i] < 0.01 ? 0 : loud[i] * fade;
    this.turn = 2.25 + Math.sin(now * 0.16) * 0.4;
    this.program.use(shared).set({
      uPass: INK, uRing: ring, uTime: now, uDeep: ring[2] * DEEP, uHalf: half * 1.16, uTurn: this.turn, uPale: [0.945, 0.933, 0.902]
    });
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.loudBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, loud);
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (STEPS + 1) * 2, COUNT);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
    for (const line of this.sides) for (const pass of [GAP, INK]) line.draw(0, ARC - 1, pass, shared, half > 0.998 ? 1e9 : half * 1000);
  }
}
const DEEP = 1.5;                                      // how far behind the page the second circle is, in radii
