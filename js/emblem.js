// The R as a solid object: cut from the same outline as the logo, with soft edges, turning slowly.
import earcut from './vendor/earcut.js';
import { markRings } from './hero.js';

const V = `#version 300 es
precision highp float; layout(location=0) in vec3 a; layout(location=1) in vec3 b; uniform mat3 uR; uniform float uA; out vec3 vN; out vec3 vP;
void main(){ vec3 p=uR*a; vN=uR*b; vP=p; float z=5.2-p.z; gl_Position=vec4(p.x*6.1/uA,p.y*6.1,(z-4.)*.5*z,z); }`;
const F = `#version 300 es
precision highp float; in vec3 vN; in vec3 vP; out vec4 o;
void main(){
  vec3 n=normalize(vN), v=normalize(vec3(0.,0.,5.2)-vP); float key=dot(n,normalize(vec3(-.55,.75,.62))), side=dot(n,normalize(vec3(.9,-.1,.35))), up=n.y*.5+.5;
  float l=.58+.34*smoothstep(-.5,.95,key)+.10*max(side,0.)+.06*up; l+=.10*pow(max(dot(reflect(-normalize(vec3(-.45,.8,.75)),n),v),0.),16.); l-=.05*pow(1.-max(dot(n,v),0.),3.);
  vec3 c=mix(vec3(.40,.405,.43),vec3(.965,.962,.958),clamp((l-.48)/.50,0.,1.)); o=vec4(c,1.);
}`;

function solid() {
  const v = [], idx = [], K = 1 / 44, D = .30, B = .038;
  const put = (x, y, z, n) => { v.push((x - 22) * K, (22 - y) * K, z, n[0], -n[1], n[2]); return v.length / 6 - 1; };
  for (const r of markRings()) {
    let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += r[j][0] * r[i][1] - r[i][0] * r[j][1]; if (s < 0) r.reverse();
    const n = r.length, e = r.map((p, i) => { const q = r[(i + 1) % n], x = q[1] - p[1], y = p[0] - q[0], l = Math.hypot(x, y) || 1; return [x / l, y / l]; });
    const inset = r.map((p, i) => { const a = e[(i + n - 1) % n], b = e[i], q = Math.max(1 + a[0] * b[0] + a[1] * b[1], .35), d = B / K; return [p[0] - (a[0] + b[0]) / q * d, p[1] - (a[1] + b[1]) / q * d]; });
    const soft = i => { const a = e[(i + n - 1) % n], b = e[i], d = a[0] * b[0] + a[1] * b[1]; if (d < .82) return null; const l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l, 0]; };
    for (const f of [1, -1]) { const ids = inset.map(p => put(p[0], p[1], f * D, [0, 0, f])), t = earcut(inset.flat()); for (let i = 0; i < t.length; i += 3) idx.push(ids[t[i]], ids[t[f > 0 ? i + 2 : i + 1]], ids[t[f > 0 ? i + 1 : i + 2]]); }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, flat = [e[i][0], e[i][1], 0], na = soft(i) || flat, nb = soft(j) || flat, rows = [];
      // a rounded edge in five steps, the wall, and the same edge at the back
      const S = 5; for (const f of [1, -1]) for (let k = 0; k <= S; k++) { const t = (f > 0 ? k : S - k) / S * Math.PI / 2, out = Math.sin(t), zz = f * (D - B + B * Math.cos(t)), m = q => [q[0] * Math.sin(t), q[1] * Math.sin(t), f * Math.cos(t)]; const P = (a, b) => [a[0] + (b[0] - a[0]) * out, a[1] + (b[1] - a[1]) * out], A = P(inset[i], r[i]), C = P(inset[j], r[j]); rows.push([put(...A, zz, m(na)), put(...C, zz, m(nb))]); }
      for (let k = 0; k < rows.length - 1; k++) { const [a, b] = rows[k], [c, d] = rows[k + 1]; idx.push(a, c, b, b, c, d); }
    }
  }
  return { v: new Float32Array(v), i: new Uint16Array(idx) };
}

export function makeEmblem(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, depth: true }); if (!gl) return null;
  const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, F]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); gl.useProgram(p);
  const m = solid(), b = gl.createBuffer(), e = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); gl.enable(gl.DEPTH_TEST);
  const uR = gl.getUniformLocation(p, 'uR'), uA = gl.getUniformLocation(p, 'uA');
  return {
    size(px) { px = Math.round(px); if (canvas.width !== px) canvas.width = canvas.height = px; },
    draw(ry, rx, rz = -.10) {
      const [a, b2, c, d, f, g] = [Math.cos(ry), Math.sin(ry), Math.cos(rx), Math.sin(rx), Math.cos(rz), Math.sin(rz)];
      // turn about the upright axis, then tip it towards the viewer, then lean it a little
      const M = [a, d * b2, -c * b2, 0, c, d, b2, -d * a, c * a], R = new Float32Array(9); for (let i = 0; i < 3; i++) { const x = M[i * 3], y = M[i * 3 + 1]; R[i * 3] = f * x - g * y; R[i * 3 + 1] = g * x + f * y; R[i * 3 + 2] = M[i * 3 + 2]; }
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniformMatrix3fv(uR, false, R); gl.uniform1f(uA, canvas.width / canvas.height); gl.drawElements(gl.TRIANGLES, m.i.length, gl.UNSIGNED_SHORT, 0);
    },
  };
}
