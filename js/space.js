// The first screen's world: streaks of light circling a funnel, a light growing at its tip, and the name in front.
// The canvas lies on top of the film. Once the light has filled it, the page fades it away and the film is there.
// Plain WebGL2, one canvas, no post-processing, so it stays light on laptop graphics.

const COMMON = `#version 300 es
precision highp float;
uniform vec3 uEye,uR,uU,uF; uniform vec2 uC,uRes; uniform float uK; uniform vec4 uS;
float surf(float r){ return -uS.x*pow(uS.y/r,uS.z)+uS.w*r*r; }
float slope(float r){ return uS.x*uS.z*pow(uS.y/r,uS.z)/r+2.*uS.w*r; }
float lobe(float th,float c,float k){ return pow(.5+.5*cos(th-c),k); }
vec4 clip(vec2 px){ vec2 n=px/uRes*2.-1.; return vec4(n.x,-n.y,0.,1.); }
`;
const LIGHT = `
uniform float uTip,uBoth,uHot,uNear,uFar,uFade,uLow;
float lit(float r,float th){
  float l=.20+1.25*lobe(th,.45,4.)*clamp(r/2.6,.35,1.5)+.66*lobe(th,-2.45,4.4)*clamp(r/5.,.5,1.3)+.60*lobe(th,-.9,6.2)+exp(-(r-1.75)*(r-1.75)/.64);
  l=mix(l,.85+.5*lobe(th,.45,2.),uHot*smoothstep(9.,2.,r));
  return r<1.?l*smoothstep(0.,.35,uTip+surf(r))*(.75+.5*uHot):l;
}
float air(float d){ return clamp((d-uNear)/(uNear*2.2+.02),0.,1.)*sqrt(clamp(6.5/d,.05,1.25))*exp(-max(d-uFar,0.)/uFade); }
float facing(float r,float th,vec3 p){ float s=slope(r); vec3 n=vec3(-s*cos(th),1.,-s*sin(th))/sqrt(1.+s*s); return max(clamp(dot(n,normalize(uEye-p))/.10,0.,1.),uBoth); }
float low(float y){ return 1.-uLow*clamp((y/uRes.y-.752)/.248,0.,1.); }
`;
const STREAK_V = COMMON + LIGHT + `
layout(location=0) in vec4 a; layout(location=1) in float b;
uniform float uSeg,uPhase,uStretch,uGain,uWide,uPx,uDotV,uThin;
out float vA,vT,vE; flat out float vH;
void main(){
  float t=float(gl_VertexID>>1)/uSeg, sd=float(gl_VertexID&1)*2.-1.;
  float len=a.z*uStretch, th=a.y+uPhase*pow(a.x,-1.1)-len*(1.-t), r=a.x*(1.+.06*len*(1.-t));
  float c=cos(th), s=sin(th); vec3 p=vec3(r*c,surf(r)+b*clamp(r/5.,.04,2.),r*s);
  vec3 q=p-uEye; float d=dot(q,uF); vec2 v=vec2(dot(q,uR),-dot(q,uU)); float k=uK/max(d,.03);
  vec3 dp=vec3(-s,0.,c); vec2 dv=vec2(dot(dp,uR),-dot(dp,uU))*d-v*dot(dp,uF); dv/=max(length(dv),1e-5);
  float h=clamp(uWide*k,.5*uPx,1.45*uPx)*mix(1.,.9,uDotV); vH=h; vE=sd*(h+1.); vT=t;
  vec2 px=uC+v*k+vec2(-dv.y,dv.x)*vE+dv*(t*2.-1.)*(.7+.5*uDotV)*uPx;
  vA=d<.03?0.:a.w*lit(r,th)*air(d)*facing(r,th,p)*uGain*low(px.y)*mix(1.,clamp(uWide*k/(.5*uPx),0.,1.),.35);
  // in the fall the outer rings thin out, so the funnel stands alone over the blue
  float pick=fract(a.y*57.31+b*13.); vA*=mix(1.,step(pick,clamp(1.12-(r-1.5)*.22,.055,1.))*(1.+.9*smoothstep(3.,7.,r)),uThin*step(1.,r));
  gl_Position=clip(px);
}`;
const STREAK_F = `#version 300 es
precision mediump float; in float vA,vT,vE; flat in float vH; uniform float uDot; out vec4 o;
void main(){ float e=clamp(vH+.5-abs(vE),0.,1.), t=clamp(vT*1.15,0.,1.), q=1.-abs(vT*2.-1.); t=mix(t*sqrt(sqrt(t))*clamp((1.-vT)*9.,0.,1.),min(1.,q*2.),uDot); o=vec4(vec3(.933,.957,.980)*vA*e*t,0.); }`;
const HAZE_V = COMMON + LIGHT + `
layout(location=0) in vec2 a; uniform float uGain; out float vA; out vec2 vP;
void main(){
  float r=a.x, th=a.y; vec3 p=vec3(r*cos(th),surf(r),r*sin(th)), q=p-uEye; float d=dot(q,uF); vec2 v=vec2(dot(q,uR),-dot(q,uU));
  vec2 px=uC+v*uK/max(d,.03); vA=uGain*lit(r,th)*air(d)*facing(r,th,p)*low(px.y); vP=vec2(log(r),th);
  vec2 n=(uC*d+v*uK)/uRes*2.-d; gl_Position=vec4(n.x,-n.y,0.,d);
}`;
const HAZE_F = `#version 300 es
precision highp float; in float vA; in vec2 vP; uniform float uGroove; out vec4 o;
void main(){ float q=vP.x; float g=.5+.5*sin(q*21.+1.3*sin(q*5.3)), g2=.5+.5*sin(q*47.+2.1*sin(q*9.)); float m=mix(1.,(.12+1.1*g*g)*(.35+.8*g2),uGroove); o=vec4(vec3(.933,.957,.980)*vA*m,0.); }`;
const SKY_V = `#version 300 es
void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); gl_Position=vec4(p,0.,1.); }`;
const SKY_F = `#version 300 es
precision highp float; uniform vec2 uRes; uniform vec4 uGlow; uniform float uDim,uWhite,uGrain; out vec4 o;
float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void main(){
  vec2 px=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y); float y=px.y/uRes.y, k=pow(clamp((y-.34)/.66,0.,1.),1.3);
  vec3 c=mix(vec3(.004,.005,.007)+vec3(.018,.022,.027)*clamp(y/.5,0.,1.),vec3(.204,.259,.310),k);
  // the light: a hard bright heart and a wide soft air around it
  float d=distance(px,uGlow.xy)/uGlow.z, g=uGlow.w*(1.15*exp(-d*.85)+2.6*exp(-d*d*.95)); c=mix(c,vec3(.975,.985,1.),1.-exp(-g));
  c=mix(c*uDim,vec3(1.),uWhite);
  float n=h(gl_FragCoord.xy)+h(gl_FragCoord.yx+71.3)-1.; o=vec4(c+n*uGrain*(1.-uWhite),1.);
}`;
// the light clears from the middle outwards, and the film shows through
const CLEAR_F = `#version 300 es
precision highp float; uniform vec2 uRes; uniform vec4 uHole; out vec4 o;
float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void main(){ vec2 px=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y); float d=distance(px,uHole.xy), a=clamp((d-uHole.z)/uHole.w,0.,1.); a=a*a*a*(a*(a*6.-15.)+10.); a=clamp(a+(h(gl_FragCoord.xy)-.5)*.012*step(.001,a)*step(a,.999),0.,1.); o=vec4(a); }`;
const TEXT_V = `#version 300 es
precision highp float; layout(location=0) in vec4 a; layout(location=1) in vec2 b; uniform vec2 uRes; uniform vec4 uW[16]; uniform float uSoft; out float vA;
void main(){ vec4 w=uW[int(b.y)]; vec2 p=w.xy+a.xy*w.z+a.zw*(b.x-.5)*uSoft, n=p/uRes*2.-1.; vA=(1.-b.x)*w.w; gl_Position=w.w<=0.?vec4(2.,2.,2.,1.):vec4(n.x,-n.y,0.,1.); }`;
const TEXT_F = `#version 300 es
precision mediump float; in float vA; uniform vec3 uInk; out vec4 o; void main(){ o=vec4(uInk*vA,vA); }`;

const SURF = { depth: .95, r0: 1, p: 1.35, rise: 5.6, R: 20 };
const rnd = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

function program(gl, v, f) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); p['s' + t] = o; }
  gl.linkProgram(p);
  return { p, u: null, use() { if (!this.u) { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p) + gl.getShaderInfoLog(p['s' + gl.VERTEX_SHADER]) + gl.getShaderInfoLog(p['s' + gl.FRAGMENT_SHADER])); this.u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name.replace('[0]', ''); this.u[k] = gl.getUniformLocation(p, k); } } gl.useProgram(p); return this.u; } };
}

// streaks, sorted into groups by how many pieces each one needs to look round
function makeStreaks(count) {
  const rand = rnd(7), tube = { 1: [], 12: [], 24: [] }, g = () => Math.sqrt(-2 * Math.log(rand() + 1e-9)) * Math.cos(6.28318 * rand()), sets = { 1: [], 3: [], 6: [], 12: [] };
  const groove = (r, m) => { const q = Math.log(r), a = .5 + .5 * Math.sin(q * 21 + 1.3 * Math.sin(q * 5.3)), b = .5 + .5 * Math.sin(q * 47 + 2.1 * Math.sin(q * 9)); return (1 - m) + m * (.12 + 1.1 * a ** 2.2) * (.35 + .8 * b); };
  const put = (r, len, b, wob, seg) => sets[seg].push(r, rand() * 6.28318, len, b, wob);
  const need = (r, len) => { const k = len * Math.sqrt(r) * 7; return k < 3.2 ? 3 : k < 7 ? 6 : 12; };
  const some = (n, rout, dens, lo, hi, gain, m, wob, dot) => { for (let i = 0; i < n; i++) { const r = 1 + (rout - 1) * rand() ** dens, len = Math.exp(Math.log(lo) + (Math.log(hi) - Math.log(lo)) * rand()); put(r, len, Math.exp(-.9 + .95 * g()) * groove(r, m) * gain, wob * g(), dot ? 1 : need(r, len)); } };
  some(count * .36 | 0, 24, 1.25, .10, .70, 1.0, .72, .03);
  some(count * .30 | 0, 21, 1.45, .03, .14, 1.15, .72, .03);
  some(count * .34 | 0, 20, 1.25, .0015, .004, 1.5, .55, .10, true);
  // the funnel under the hole: fine rings and dots
  for (let i = 0; i < count * .11; i++) { const y = .95 + 1.45 * rand() ** .9, r = (SURF.depth / y) ** (1 / SURF.p), dot = rand() < .45, len = dot ? .012 : .12 + .8 * rand() ** 2; tube[dot ? 1 : len > .42 ? 24 : 12].push(r, rand() * 6.28318, len, Math.exp(-.75 + .8 * g()), 0); }
  return [...Object.entries(sets).map(([k, d]) => [+k, d, 0]), ...Object.entries(tube).map(([k, d]) => [+k, d, 1])];
}

export function makeSpace(canvas, { shapes, count = 60000, ink = [1, 1, 1] }) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', desynchronized: false });
  if (!gl) return null;
  const P = { streak: program(gl, STREAK_V, STREAK_F), haze: program(gl, HAZE_V, HAZE_F), sky: program(gl, SKY_V, SKY_F), text: program(gl, TEXT_V, TEXT_F), clear: program(gl, SKY_V, CLEAR_F) };
  const buf = (d, t = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
  const empty = gl.createVertexArray();

  const sets = makeStreaks(count).map(([seg, d, inner]) => {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); buf(new Float32Array(d));
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0); gl.vertexAttribDivisor(0, 1); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 16); gl.vertexAttribDivisor(1, 1);
    return { seg, vao, inner, n: d.length / 5 };
  });

  const NR = 44, NT = 72, mv = [], mi = [];
  for (let i = 0; i <= NR; i++) for (let j = 0; j <= NT; j++) mv.push(Math.exp(Math.log(1) + (Math.log(24)) * i / NR), j / NT * 6.28318);
  for (let i = 0; i < NR; i++) for (let j = 0; j < NT; j++) { const a = i * (NT + 1) + j, b = a + NT + 1; mi.push(a, b, a + 1, a + 1, b, b + 1); }
  const haze = gl.createVertexArray(); gl.bindVertexArray(haze); buf(new Float32Array(mv)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); buf(new Uint16Array(mi), gl.ELEMENT_ARRAY_BUFFER);

  const text = gl.createVertexArray(), textV = gl.createBuffer(), textI = gl.createBuffer(); let letters = 0;
  const setShapes = s => {
    gl.bindVertexArray(text); gl.bindBuffer(gl.ARRAY_BUFFER, textV); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(s.v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, textI); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(s.i), gl.STATIC_DRAW); letters = s.i.length; gl.bindVertexArray(null);
  };
  setShapes(shapes);

  const W = new Float32Array(64);
  const camera = (u, s) => {
    gl.uniform3fv(u.uEye, s.eye); gl.uniform3fv(u.uR, s.right); gl.uniform3fv(u.uU, s.up); gl.uniform3fv(u.uF, s.fwd); gl.uniform2f(u.uC, s.cx, s.cy); gl.uniform2f(u.uRes, canvas.width, canvas.height); gl.uniform1f(u.uK, s.focal);
    gl.uniform4f(u.uS, SURF.depth, SURF.r0, SURF.p, SURF.rise / SURF.R ** 2); gl.uniform1f(u.uTip, s.tip); gl.uniform1f(u.uBoth, s.both); gl.uniform1f(u.uHot, s.hot); gl.uniform1f(u.uNear, s.near); gl.uniform1f(u.uFar, 15); gl.uniform1f(u.uFade, 11); gl.uniform1f(u.uLow, s.low);
  };
  return {
    gl, canvas, sets, share: 1, setShapes,
    // x, y: the middle. r: fully clear inside. soft: how wide the edge is
    clear(x, y, r, soft) { gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.BLEND); gl.bindVertexArray(empty); const u = P.clear.use(); gl.uniform2f(u.uRes, canvas.width, canvas.height); gl.uniform4f(u.uHole, x, y, r, soft); gl.drawArrays(gl.TRIANGLES, 0, 3); },
    draw(s) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.disable(gl.BLEND); gl.bindVertexArray(empty);
      let u = P.sky.use(); gl.uniform2f(u.uRes, canvas.width, canvas.height); gl.uniform4f(u.uGlow, s.glow[0], s.glow[1], s.glow[2], s.glow[3]); gl.uniform1f(u.uDim, s.dim); gl.uniform1f(u.uWhite, s.white); gl.uniform1f(u.uGrain, s.grain); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND);
      if (s.light > .002) {
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
        u = P.haze.use(); camera(u, s); gl.uniform1f(u.uGain, .115 * s.light * s.haze); gl.uniform1f(u.uGroove, .55); gl.bindVertexArray(haze); gl.drawElements(gl.TRIANGLES, mi.length, gl.UNSIGNED_SHORT, 0);
        u = P.streak.use(); camera(u, s); gl.uniform1f(u.uPhase, s.phase); gl.uniform1f(u.uGain, s.gain * s.light); gl.uniform1f(u.uWide, .0030); gl.uniform1f(u.uPx, s.px);
        for (const g of sets) { if (g.inner && s.tip < .96) continue; gl.uniform1f(u.uSeg, g.seg); gl.uniform1f(u.uDot, g.seg === 1 ? 1 : 0); gl.uniform1f(u.uDotV, g.seg === 1 ? 1 : 0); gl.uniform1f(u.uStretch, g.seg === 1 ? 1 : s.stretch); gl.uniform1f(u.uThin, s.thin); gl.bindVertexArray(g.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, g.seg * 2 + 2, g.n * this.share | 0); }
      }
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (s.words) {
        W.fill(0); s.words.forEach((w, i) => W.set(w, i * 4)); u = P.text.use(); gl.uniform2f(u.uRes, canvas.width, canvas.height); gl.uniform4fv(u.uW, W); gl.uniform1f(u.uSoft, 1); gl.uniform3fv(u.uInk, ink); gl.bindVertexArray(text); gl.drawElements(gl.TRIANGLES, letters, gl.UNSIGNED_SHORT, 0);
      }
    },
  };
}

// camera that circles the hole: az and el in degrees, looks at a point on the axis at height ty
export function orbit(az, el, dist, ty, roll) {
  const r = Math.PI / 180, ca = Math.cos(az * r), sa = Math.sin(az * r), ce = Math.cos(el * r), se = Math.sin(el * r), cr = Math.cos(roll * r), sr = Math.sin(roll * r);
  const eye = [sa * ce * dist, ty + se * dist, ca * ce * dist], fwd = [-sa * ce, -se, -ca * ce], R = [ca, 0, -sa], U = [-sa * se, ce, -ca * se];
  return { eye, fwd, right: R.map((v, i) => v * cr + U[i] * sr), up: U.map((v, i) => v * cr - R[i] * sr) };
}
