import { Program, buffer, CORNERS } from './gl.js';
import { GAP, LINE_FRAG, LINE_VERT, SHADOW } from './lines.js';

/* The thread: one fine strand down the whole page. Its points live in one buffer that is rewritten as
   it moves; the graphics card joins them up, four neighbours at a time, so the strip bends smoothly. */
const VERT = LINE_VERT + /* glsl */`
  layout(location = 0) in vec2 aCorner;
  layout(location = 1) in vec4 a0;   // x, y, z and how far along the thread, for four points in a row
  layout(location = 2) in vec4 a1;
  layout(location = 3) in vec4 a2;
  layout(location = 4) in vec4 a3;
  layout(location = 5) in vec4 b1;   // thickness · may go under the page · lies over something pale
  layout(location = 6) in vec4 b2;
  uniform float uRadius;
  out float vAlong;
  out vec2 vPaper;
  void main() {
    bool far = aCorner.x > 0.5;
    vec4 p = far ? a2 : a1, how = far ? b2 : b1;
    strip(far ? a1.xyz : a0.xyz, p.xyz, far ? a3.xyz : a2.xyz, aCorner.y, uRadius);
    vAlong = p.w; vPaper = how.yz;
    if (min(b1.x, b2.x) < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);          // something else draws this stretch
  }
`;

const FRAG = LINE_FRAG + /* glsl */`
  uniform float uDrawn;
  uniform vec3 uInk;
  uniform float uShade;
  uniform sampler2D uName;
  uniform vec4 uNameBox;
  in float vAlong;
  in vec2 vPaper;

  float letter(vec2 at, float blur) {
    vec2 q = (at - uNameBox.xy) / uNameBox.zw;
    if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) return 0.0;
    return textureLod(uName, q, blur).r;
  }

  void main() {
    if (vAlong > uDrawn) discard;
    float a = cover();
    if (vPaper.x > 0.5) a *= smoothstep(-1.4, 0.5, vHigh);                      // gone under the page
    else if (vHigh < 0.0 && uPass != ${SHADOW}) a *= 1.0 - letter(vPage, 0.0);  // behind a letter
    if (uPass == ${SHADOW}) {
      a *= uShade * max(vPaper.y, letter(vPage, 0.0)) * smoothstep(0.0, 3.0, vHigh) * (1.0 - smoothstep(70.0, 130.0, vHigh));
      colour = ink(vec3(0.085, 0.04, 0.02), a);
      return;
    }
    if (uPass == ${GAP}) { if (a < 0.5) discard; colour = vec4(0.0); return; }

    // a smooth, tightly spun strand: soft shading across it, and a sheen that runs along it wherever
    // it turns to face the light
    vec3 n = roundNormal(), l = light(), h = normalize(l + vec3(0.0, 0.0, 1.0));
    float lit = 0.5 + 0.5 * dot(n, l), along = dot(vRun, h);
    float fine = smoothstep(1.6, 3.2, vLine.y * uView.w);                       // the twist, once there are pixels for it
    float twist = 0.5 + 0.5 * cos(vAlong * 2.05 + vLine.x / vLine.y * 1.9);
    float sheen = pow(max(0.0, 1.0 - along * along), 14.0) * smoothstep(0.35, 1.0, dot(n, h));
    vec3 rgb = uInk * mix(0.58, 1.12, lit * lit * 1.15);
    rgb *= 1.0 - fine * 0.16 * (1.0 - twist);
    rgb += (uInk * 0.55 + vec3(0.30, 0.24, 0.20)) * sheen * mix(0.5, 0.35 + 0.5 * twist, fine);
    // further back it is dimmer, and the letters in front shade it
    if (vPaper.x < 0.5) {
      rgb *= mix(1.0, 0.42, smoothstep(0.0, 420.0, -vHigh));
      if (vHigh < 0.0) rgb *= 1.0 - 0.6 * letter(vPage + uFall * vHigh * 0.5, 2.0 + min(3.0, -vHigh * 0.02));
    }
    colour = ink(min(rgb, vec3(1.0)), a);
  }
`;

const SPARE = 1;                                       // one extra point before the first and two after the last

export class Thread {
  // like: another thread, whose shader this one can share
  constructor(gl, max, like) {
    this.gl = gl; this.max = max; this.count = 0;
    this.at = new Float32Array((max + 3) * 4);
    this.how = new Float32Array((max + 3) * 4);
    this.program = like ? like.program : new Program(gl, VERT, FRAG);
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    buffer(gl, CORNERS); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.atBuf = buffer(gl, this.at, gl.DYNAMIC_DRAW); this.howBuf = buffer(gl, this.how, gl.STATIC_DRAW);
    for (let k = 1; k <= 6; k++) { gl.enableVertexAttribArray(k); gl.vertexAttribDivisor(k, 1); }
    gl.bindVertexArray(null);
  }

  // where point i starts in the data
  o(i) { return (i + SPARE) * 4; }

  // The plan has changed: thickness and what lies underneath, for every point.
  plan(route) {
    const { gl, how, at } = this; this.count = route.n;
    for (let i = 0; i < route.n; i++) {
      const o = this.o(i);
      at[o] = route.x[i]; at[o + 1] = route.y[i]; at[o + 2] = route.z[i]; at[o + 3] = i * route.step;
      how[o] = route.shown[i]; how[o + 1] = route.under[i]; how[o + 2] = route.paper[i];
    }
    this.moved(0, route.n - 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.howBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, how);
  }

  // A plain length of n points, all in the open; its points are set by whoever made it.
  fill(n, paper) {
    const { gl, how } = this; this.count = n;
    for (let i = 0; i < n + 3; i++) { how[i * 4] = 1; how[i * 4 + 1] = 0; how[i * 4 + 2] = paper; }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.howBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, how);
  }

  // Send points a to b again after they have moved.
  moved(a, b) {
    const { gl, at } = this, from = Math.max(0, a), to = Math.min(this.count - 1, b);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.atBuf);
    if (from === 0 && to === this.count - 1) {          // the spare points repeat the two ends
      const last = this.o(to);
      for (let k = 0; k < 4; k++) { at[k] = at[4 + k]; at[last + 4 + k] = at[last + 8 + k] = at[last + k]; }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, at, 0, last + 12);
      return;
    }
    gl.bufferSubData(gl.ARRAY_BUFFER, this.o(from) * 4, at, this.o(from), (to - from + 1) * 4);
  }

  // a point on the thread as it is right now, s pixels along
  point(s, step, out) {
    const u = Math.min(this.count - 1.001, Math.max(0, s / step)), i = u | 0, k = u - i, o = this.o(i), d = this.at;
    for (let c = 0; c < 3; c++) out[c] = d[o + c] + (d[o + 4 + c] - d[o + c]) * k;
    return out;
  }

  // points a to b, as far along as `drawn`
  draw(a, b, pass, shared, drawn) {
    if (b <= a) return;
    const { gl } = this;
    this.program.use(shared).set({ uPass: pass, uDrawn: drawn });
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.atBuf);
    for (let k = 0; k < 4; k++) gl.vertexAttribPointer(1 + k, 4, gl.FLOAT, false, 16, (this.o(a) - 4 + k * 4) * 4);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.howBuf);
    for (let k = 0; k < 2; k++) gl.vertexAttribPointer(5 + k, 4, gl.FLOAT, false, 16, (this.o(a) + k * 4) * 4);
    gl.depthMask(pass === GAP); gl.colorMask(pass !== GAP, pass !== GAP, pass !== GAP, pass !== GAP);
    if (pass === SHADOW) gl.disable(gl.DEPTH_TEST); else gl.enable(gl.DEPTH_TEST);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, b - a);
    gl.colorMask(true, true, true, true); gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
  }
}
