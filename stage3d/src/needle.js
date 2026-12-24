import { Program } from './gl.js';
import { LINE_FRAG, LINE_VERT, SHADOW } from './lines.js';

/* The needle that leads the thread down the page: a slim steel one with the thread through its eye. */
const VERT = LINE_VERT + /* glsl */`
  uniform vec3 uEyeEnd, uTip;
  uniform float uWide;
  out float vAt;
  void main() {
    vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1) * 2.0 - 1.0);
    vec3 run = uTip - uEyeEnd, p = mix(uEyeEnd, uTip, c.x);
    strip(p - run * 0.1, p, p + run * 0.1, c.y, uWide);
    vAt = c.x;
  }
`;

const FRAG = LINE_FRAG + /* glsl */`
  uniform float uLong, uClip, uShade, uPale;
  uniform sampler2D uName;
  uniform vec4 uNameBox;
  in float vAt;
  float letter(vec2 at) {
    vec2 q = (at - uNameBox.xy) / uNameBox.zw;
    return q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0 ? 0.0 : textureLod(uName, q, 0.0).r;
  }
  void main() {
    // half its width along the way: rounded end, a flattened eye, a straight shaft, a long point
    float eye = smoothstep(0.0, 0.035, vAt) * (1.0 - smoothstep(0.13, 0.21, vAt));
    float w = vLine.y * mix(0.62, 1.0, eye) * sqrt(clamp(vAt / 0.022, 0.0, 1.0)) * pow(clamp((1.0 - vAt) / 0.3, 0.0, 1.0), 0.62);
    float a = cover(w), hole = length(vec2((vAt - 0.082) / 0.052, vLine.x / (vLine.y * 0.44)));
    a *= smoothstep(1.0 - 0.9 / (uView.w * vLine.y * 0.44), 1.0 + 0.5 / (uView.w * vLine.y * 0.44), hole);
    if (uClip > 0.5) a *= smoothstep(-1.0, 0.5, vHigh);
    else if (vHigh < 0.0 && uPass != ${SHADOW}) a *= 1.0 - letter(vPage);
    if (uPass == ${SHADOW}) { a *= uShade * max(uPale, letter(vPage)) * smoothstep(0.0, 3.0, vHigh) * (1.0 - smoothstep(70.0, 130.0, vHigh)); colour = ink(vec3(0.085, 0.04, 0.02), a); return; }
    // polished steel: a bright band along it, dark edges, and the light running down it as it turns
    float u = clamp(vLine.x / max(w, 0.2), -1.0, 1.0), run = dot(vRun, normalize(light() + vec3(0.0, 0.0, 1.0)));
    float m = 0.34 + 0.62 * exp(-pow((u + 0.28) / 0.34, 2.0)) + 0.22 * exp(-pow((u - 0.62) / 0.2, 2.0));
    m *= mix(1.0, 0.5, smoothstep(0.72, 1.0, abs(u)));
    m += 0.75 * exp(-pow((vAt - 0.5 - run * 0.9) / 0.13, 2.0)) * (1.0 - u * u);
    colour = ink(min(vec3(0.90, 0.92, 0.95) * m, vec3(1.0)), a);
  }
`;

export class Needle {
  constructor(gl) {
    this.gl = gl;
    this.program = new Program(gl, VERT, FRAG);
    this.vao = gl.createVertexArray();
    this.a = [0, 0, 0]; this.b = [0, 0, 0];
  }

  // Put it at the end of what has been drawn. Returns false where it has nothing to lead.
  follow(thread, g, T, drawn, size) {
    const end = drawn + size.long;
    const busy = g.handed.some((f) => drawn > f.start - 3 && drawn < f.end + 3);
    this.on = drawn > 6 && drawn < T.total - size.long * 0.4 && !busy;
    if (!this.on) return false;
    thread.point(drawn, g.step, this.a); thread.point(Math.min(T.total, end), g.step, this.b);
    // always its full length, along the way the thread is about to go
    const d = this.b.map((v, k) => v - this.a[k]), l = Math.hypot(...d) || 1, back = size.long * 0.082;
    for (let k = 0; k < 3; k++) { const u = d[k] / l; this.b[k] = this.a[k] + u * (size.long - back); this.a[k] -= u * back; }
    const i = Math.min(g.n - 1, Math.round((drawn + size.long * 0.4) / g.step));
    this.clip = g.under[i]; this.pale = g.paper[i]; this.long = size.long; this.wide = size.wide;
    return true;
  }

  draw(pass, shared) {
    if (!this.on) return;
    const { gl } = this;
    this.program.use(shared).set({ uPass: pass, uEyeEnd: this.a, uTip: this.b, uWide: this.wide, uLong: this.long, uClip: this.clip, uPale: this.pale });
    gl.bindVertexArray(this.vao);
    if (pass === SHADOW) gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
  }
}
