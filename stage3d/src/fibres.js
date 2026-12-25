import { Program, buffer } from './gl.js';
import { LINE_FRAG, LINE_VERT, SHADOW } from './lines.js';
import { mix, smooth } from './util.js';

/* From raw data to the right answer: the thread comes apart into its loose fibres, they drift about
   in a cloud, and then they are spun back into one clean thread. */
export const WHOLE = 0.84;                             // how far down the figure it is one thread again
const COUNT = 96, STEPS = 150, SHADED = 22;             // fibres, points along each, and how many of them throw a shadow of their own

const VERT = LINE_VERT + /* glsl */`
  layout(location = 0) in vec4 aSeed;          // four random numbers, 0 to 1
  uniform vec2 uFrom, uTo;                     // on the page: where the thread comes apart, and where it is whole again
  uniform vec2 uFacing;                        // the point the drawing is seen straight on from
  uniform float uTime, uGrown, uWide, uRadius;
  uniform vec3 uHand;                          // the pointer on the page, and how much it pushes
  out float vT;
  out float vAt;
  out float vTint;

  vec3 fibre(float t) {
    vec4 s = aSeed, q = fract(aSeed.wzxy * 7.31 + 0.17);
    float open = smoothstep(0.0, 0.22, t) * pow(1.0 - smoothstep(0.34, 0.86, t), 1.5);     // a cloud, then a funnel, then one strand
    float loose = 1.0 - smoothstep(0.34, 0.66, t);
    float turn = s.y * 6.2832 + uTime * 0.5 + t * 2.0 + 8.0 * smoothstep(0.34, 1.0, t);
    vec3 p = vec3(mix(uFrom, uTo, t), 5.0 + uWide * 1.25 * open);
    p.xz += vec2(cos(turn), sin(turn)) * (uRadius * 0.6 * s.w + uWide * mix(0.15, 0.9, sqrt(s.x)) * open);
    vec3 wave = sin(vec3(16.0, 19.0, 15.0) * t * (0.72 + 0.7 * q.xyz) * (uPass == ${SHADOW} ? 0.45 : 1.0) + s.zwx * 40.0 + vec3(0.21, -0.17, 0.24) * uTime);
    p += wave * uWide * vec3(0.42, 0.44, 0.38) * open * loose * mix(0.45, 1.15, q.w);
    vec2 away = p.xy - uHand.xy; float d = length(away);
    p.xy += away / (d + 8.0) * uHand.z * 42.0 * exp(-d * d / 6000.0) * open;
    return vec3(uFacing + (p.xy - uFacing) * (uEye.z - p.z) / uEye.z, p.z);
  }

  void main() {
    float t = float(gl_VertexID >> 1) / float(${STEPS}), side = float(gl_VertexID & 1) * 2.0 - 1.0, e = 0.5 / float(${STEPS});
    strip(fibre(max(t - e, 0.0)), fibre(t), fibre(t + e), side, uRadius * mix(0.26, 0.42, aSeed.z) * (uPass == ${SHADOW} ? 1.6 : 1.0));
    vAt = t; vT = t - (uGrown * 1.12 - 0.12 * aSeed.x);
    vTint = aSeed.w;
  }
`;

const FRAG = LINE_FRAG + /* glsl */`
  uniform vec3 uInk;
  uniform float uShade;
  in float vT;
  in float vAt;
  in float vTint;
  void main() {
    float a = cover() * smoothstep(0.0, -0.02, vT) * (1.0 - smoothstep(${WHOLE}, ${WHOLE} + 0.06, vAt));
    if (a < 0.004) discard;
    if (uPass == ${SHADOW}) { colour = ink(vec3(0.085, 0.04, 0.02), a * uShade * 0.42 * smoothstep(0.0, 6.0, vHigh) * smoothstep(0.42, 0.6, vAt)); return; }
    vec3 h = normalize(light() + vec3(0.0, 0.0, 1.0));
    float along = dot(vRun, h), sheen = pow(max(0.0, 1.0 - along * along), 10.0);
    vec3 rgb = uInk * mix(0.8, 1.0, vTint) * mix(0.9, 1.05, smoothstep(0.0, 260.0, vHigh)) + (uInk * 0.4 + vec3(0.25, 0.2, 0.16)) * sheen * 0.45;
    colour = ink(min(rgb, vec3(1.0)), a * mix(0.66, 0.95, vTint));
  }
`;

// the cloud is too loose to throw lines: just a soft patch of shade
const PATCH_VERT = LINE_VERT + /* glsl */`
  uniform vec4 uPatch;                         // middle, and half its width and height
  void main() {
    vLine = vec3(float(gl_VertexID & 1) * 2.0 - 1.0, float(gl_VertexID >> 1) * 2.0 - 1.0, 0.0);
    gl_Position = onCanvas(vec3(uPatch.xy + vLine.xy * uPatch.zw, 1.0));
  }
`;
const PATCH_FRAG = /* glsl */`
  uniform float uShade;
  in vec3 vLine;
  out vec4 colour;
  void main() { float d = max(0.0, 1.0 - dot(vLine.xy, vLine.xy)), a = uShade * d * d; colour = vec4(vec3(0.085, 0.04, 0.02) * a, a); }
`;

export class Fibres {
  constructor(gl) {
    this.gl = gl;
    this.program = new Program(gl, VERT, FRAG); this.patch = new Program(gl, PATCH_VERT, PATCH_FRAG);
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    // the same fibres on every visit
    let n = 7; const seeds = new Float32Array(COUNT * 4).map(() => { n = (n * 16807) % 2147483647; return n / 2147483647; });
    buffer(gl, seeds); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(0, 1);
    gl.bindVertexArray(null);
    this.hand = [0, 0, 0];
  }

  // f: the figure main.js planned; wide: how far the cloud reaches to either side
  place(f, wide, W) {
    this.from = f.pts[0]; this.to = f.pts[f.pts.length - 1]; this.wide = wide;
    this.top = this.from[1] - wide * 0.5; this.bottom = this.to[1] + wide * 0.6;
    this.facing = [W / 2, (this.from[1] + this.to[1]) / 2];
  }

  // the middle of the cloud, t of the way down it; p: that spot on the plain thread, moved to there
  middle(t, p, stage) {
    const { from, to, wide, facing } = this, open = smooth(0, 0.22, t) * Math.pow(1 - smooth(0.34, 0.86, t), 1.5), z = 5 + wide * 1.25 * open, k = (stage.D - z) / stage.D;
    if (t < 1) { p[0] = facing[0] + (mix(from[0], to[0], t) - facing[0]) * k; p[1] = facing[1] + (mix(from[1], to[1], t) - facing[1]) * k; p[2] = z; }
  }

  draw(pass, shared, grown, now, ptr) {
    if (grown <= 0) return;
    const { gl, hand } = this;
    hand[2] += ((ptr ? 1 : 0) - hand[2]) * 0.08; if (ptr) { hand[0] = ptr.x; hand[1] = ptr.y; }
    this.program.use(shared).set({ uPass: pass, uFrom: this.from, uTo: this.to, uFacing: this.facing, uTime: now, uGrown: grown, uWide: this.wide, uHand: hand, uFocal: this.wide * 1.2 });
    gl.bindVertexArray(this.vao);
    if (pass === SHADOW) gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (STEPS + 1) * 2, pass === SHADOW ? SHADED : COUNT);
    if (pass === SHADOW) {
      const { from, to, wide } = this, [fx, fy] = shared.uFall, y = from[1] + (to[1] - from[1]) * 0.27;
      this.patch.use(shared).set({ uPatch: [from[0] + fx * wide * 1.1, y + fy * wide * 1.1, wide * 1.5, wide * 1.25], uShade: 0.15 * Math.min(1, grown * 2.5) });
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
  }
}
