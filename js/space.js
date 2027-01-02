// The first screen's world: streaks of light circling a funnel, a light growing at its tip, and the name in front.
// The canvas lies on top of the film. Once the light has filled it, the page fades it away and the film is there.
// Plain WebGL2, one canvas. The sky is drawn small, with lines one pixel thin, and then enlarged: that gives the fine
// grain and keeps it light on laptop graphics. Only the letters are drawn at full sharpness.

const COMMON = `#version 300 es
precision highp float;
uniform vec3 uEye,uR,uU,uF; uniform vec2 uC,uRes; uniform float uK; uniform vec4 uS;
float surf(float r){ return -uS.x*pow(r,-uS.y)+uS.z*pow(r*.1,uS.w); }
float slope(float r){ return uS.x*uS.y*pow(r,-uS.y-1.)+uS.z*uS.w*.1*pow(r*.1,uS.w-1.); }
float lobe(float th,float c,float k){ return pow(.5+.5*cos(th-c),k); }
// th: 0 is right, a quarter turn is near, three quarters is far. Real depth goes to the card, so lines are cut cleanly behind the eye
vec4 see(vec3 p,out float d){ vec3 q=p-uEye; d=dot(q,uF); vec2 v=vec2(dot(q,uR),-dot(q,uU)), n=(uC*d+v*uK)/uRes*2.-d; return vec4(n.x,-n.y,0.,d); }
`;
const LIGHT = `
uniform float uTip,uBoth,uHot,uNear,uFar,uFade;
float lit(float r,float th){
  float s=sin(th), far=smoothstep(.25,-.45,s), l;
  l=smoothstep(1.1,2.4,r)*(1.-.45*smoothstep(2.6,6.5,r)*step(r,6.9))+2.3*smoothstep(.8,1.25,r)*smoothstep(4.6,1.9,r)*lobe(th,1.55,7.); l*=1.-.3*smoothstep(0.,.8,s)*smoothstep(6.8,7.,r);
  l*=mix(1.,mix(.22+.5*lobe(th,.9,6.),1.,far),smoothstep(7.9,9.2,r));
  l=mix(l,.85+.5*lobe(th,.45,2.),uHot*smoothstep(9.,2.,r));
  return r<1.?mix(l,1.,uHot)*smoothstep(0.,.35,uTip+surf(r))*(.75+.5*uHot):l;
}
float air(float d){ return smoothstep(uNear*.45,uNear*1.7,d)*sqrt(clamp(6.5/max(d,.1),.05,1.25))*exp(-max(d-uFar,0.)/uFade); }
float facing(float r,float th,vec3 p){ float s=slope(r); vec3 n=vec3(-s*cos(th),1.,-s*sin(th))/sqrt(1.+s*s); return max(clamp(dot(n,normalize(uEye-p))/.10,0.,1.),uBoth); }
`;
const STREAK_V = COMMON + LIGHT + `
layout(location=0) in vec4 a; layout(location=1) in float b;
uniform float uSeg,uPhase,uStretch,uGain,uDot,uThin,uSize;
out float vA;
void main(){
  float t=float(gl_VertexID)/uSeg, h1=fract(a.y*91.7+b*7.), len=a.z*uStretch, back=len*(1.-t);
  float th=a.y+uPhase/a.x-back, r=a.x*(1.+(h1-.5)*.05*back), d;
  vec3 p=vec3(r*cos(th),surf(r)+b,r*sin(th));
  gl_Position=see(p,d); gl_PointSize=uSize*(d<5.5&&h1>.8?2.:1.);
  vA=a.w*lit(r,th)*air(d)*facing(r,th,p)*uGain*mix(.35+.65*t,1.,uDot);
  // in the fall the outer rings thin out, so the funnel stands alone over the blue
  float pick=fract(a.y*57.31+b*13.); vA*=mix(1.,step(pick,clamp(1.12-(r-1.5)*.22,.055,1.))*(1.+.9*smoothstep(3.,7.,r)),uThin*step(1.,r));
}`;
const STREAK_F = `#version 300 es
precision mediump float; in float vA; out vec4 o;
void main(){ o=vec4(vec3(.945,.965,.985)*min(vA,1.),0.); }`;
// far stars, standing still behind everything
const STAR_V = `#version 300 es
precision highp float; uniform vec2 uShift; uniform float uGain,uSize; out float vA;
float h(float n){ return fract(sin(n*12.9898)*43758.5453); }
void main(){ float i=float(gl_VertexID); vec2 p=fract(vec2(h(i+1.),h(i+77.))+uShift*(.5+h(i+9.))); float b=h(i+31.); vA=uGain*(.10+.75*b*b*b); gl_PointSize=uSize; gl_Position=vec4(p*2.-1.,0.,1.); }`;
const BLIT_F = `#version 300 es
precision mediump float; uniform sampler2D uPic; uniform vec2 uOut; uniform vec4 uRest; uniform float uCalm; out vec4 o;
// uRest: an oval behind the small text where no line may get bright, so the words stay easy to read
void main(){ vec3 c=texture(uPic,gl_FragCoord.xy/uOut).rgb; vec2 q=(vec2(gl_FragCoord.x,uOut.y-gl_FragCoord.y)-uRest.xy)/uRest.zw; float m=uCalm*(1.-smoothstep(.35,1.,length(q))); c*=mix(1.,min(1.,.23/max(max(c.r,max(c.g,c.b)),.001)),m); o=vec4(c,1.); }`;
const HAZE_V = COMMON + LIGHT + `
layout(location=0) in vec2 a; uniform float uGain; out float vA; out vec2 vP;
void main(){
  float r=a.x, th=a.y, d; vec3 p=vec3(r*cos(th),surf(r),r*sin(th)); gl_Position=see(p,d); vA=uGain*lit(r,th)*air(d)*facing(r,th,p); vP=vec2(log(r),th);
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
  vec2 px=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y); float y=px.y/uRes.y;
  vec3 c=vec3(.226,.284,.349)*(pow(y,1.7)*.96+.012*y);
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
const rnd = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

function program(gl, v, f) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); p['s' + t] = o; }
  gl.linkProgram(p);
  return { p, u: null, use() { if (!this.u) { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p) + gl.getShaderInfoLog(p['s' + gl.VERTEX_SHADER]) + gl.getShaderInfoLog(p['s' + gl.FRAGMENT_SHADER])); this.u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name.replace('[0]', ''); this.u[k] = gl.getUniformLocation(p, k); } } gl.useProgram(p); return this.u; } };
}

// Streaks, sorted into groups by how many pieces each one needs to look round: [pieces, data, inside the funnel].
// The rings have gaps between them: a tight one at the edge of the hole, a wide quiet field, one bright thin ring, then loose dashes.
function makeStreaks(count) {
  const rand = rnd(7), tube = { 1: [], 12: [], 24: [] }, g = () => Math.sqrt(-2 * Math.log(rand() + 1e-9)) * Math.cos(6.28318 * rand()), sets = { 1: [], 2: [], 5: [], 12: [] };
  const fine = r => { const q = Math.log(r), a = Math.sin(q * 23 + 1.3 * Math.sin(q * 5.3)), b = Math.sin(q * 61 + 2.1 * Math.sin(q * 9)), c = Math.sin(q * 139 + 2 * Math.sin(q * 13)); return Math.max(.12, 1 + .2 * a + .55 * b + .6 * c) * (1 + .5 * Math.exp(-(((r - 2.45) / .4) ** 2))); };
  const zone = (share, r0, r1, pow, lo, hi, gain, spread, wob, dot) => { for (let i = count * share | 0; i--;) {
    const r = r0 + (r1 - r0) * rand() ** pow, len = dot ? 0 : lo * (hi / lo) ** rand(), turn = len * Math.sqrt(r), w = gain * Math.exp(-spread * spread * .5 + spread * g()) * (r < 6.6 ? fine(r) : 1);
    sets[dot ? 1 : turn < .16 ? 2 : turn < .42 ? 5 : 12].push(r, rand() * 6.28318, len, w, wob * g() * r / 7); } };
  //   share, from, to, crowding, length from, to, light, spread, height
  zone(.50, 1.0, 6.7, 1.22, .03, .24, .085, .95, .008);
  zone(.007, 6.95, 7.5, 1, .04, .12, 1.0, .65, .025);
  zone(.013, 7.5, 8.5, 1, .03, .12, .78, .8, .035);
  zone(.070, 8.5, 13.5, 1.05, .025, .09, .38, .85, .03);
  zone(.11, 12, 32, 1.1, .04, .14, .24, .7, .07);
  zone(.11, 1.1, 6.5, .9, 0, 0, .20, .9, .02, true);
  zone(.19, 4, 12, .9, 0, 0, .46, .7, .14, true);
  // the funnel under the hole: fine rings and dots
  for (let i = 0; i < count * .16; i++) { const y = .95 + 1.45 * rand() ** .9, r = (.95 / y) ** (1 / 1.35), dot = rand() < .45, len = dot ? 0 : .12 + .8 * rand() ** 2; tube[dot ? 1 : len > .42 ? 24 : 12].push(r, rand() * 6.28318, len, Math.exp(-.75 + .8 * g()), 0); }
  // mixed well, so that drawing only a share of them thins every ring alike
  for (const d of [...Object.values(sets), ...Object.values(tube)]) for (let i = d.length / 5 - 1; i > 0; i--) { const j = rand() * (i + 1) | 0; for (let k = 0; k < 5; k++) { const v = d[i * 5 + k]; d[i * 5 + k] = d[j * 5 + k]; d[j * 5 + k] = v; } }
  return [...Object.entries(sets).map(([k, d]) => [+k, d, 0]), ...Object.entries(tube).map(([k, d]) => [+k, d, 1])];
}

export function makeSpace(canvas, { shapes, count = 60000, ink = [1, 1, 1] }) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', desynchronized: false });
  if (!gl) return null;
  const P = { streak: program(gl, STREAK_V, STREAK_F), haze: program(gl, HAZE_V, HAZE_F), sky: program(gl, SKY_V, SKY_F), text: program(gl, TEXT_V, TEXT_F), clear: program(gl, SKY_V, CLEAR_F), star: program(gl, STAR_V, STREAK_F), blit: program(gl, SKY_V, BLIT_F) };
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

  const W = new Float32Array(64), pic = gl.createTexture(), small = gl.createFramebuffer(); let pw = 0, ph = 0, f = 1;
  const fit = scale => {
    const w = Math.max(2, Math.round(canvas.width * scale)), h = Math.max(2, Math.round(canvas.height * scale)); f = w / canvas.width; if (w === pw && h === ph) return; pw = w; ph = h;
    gl.bindTexture(gl.TEXTURE_2D, pic); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, small); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, pic, 0);
  };
  const camera = (u, s) => {
    gl.uniform3fv(u.uEye, s.eye); gl.uniform3fv(u.uR, s.right); gl.uniform3fv(u.uU, s.up); gl.uniform3fv(u.uF, s.fwd); gl.uniform2f(u.uC, s.cx * f, s.cy * f); gl.uniform2f(u.uRes, pw, ph); gl.uniform1f(u.uK, s.focal * f);
    gl.uniform4fv(u.uS, s.surf); gl.uniform1f(u.uTip, s.tip); gl.uniform1f(u.uBoth, s.both); gl.uniform1f(u.uHot, s.hot); gl.uniform1f(u.uNear, s.near); gl.uniform1f(u.uFar, 15); gl.uniform1f(u.uFade, s.fade);
  };
  return {
    gl, canvas, sets, share: 1, setShapes,
    // x, y: the middle. r: fully clear inside. soft: how wide the edge is
    clear(x, y, r, soft) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.BLEND); gl.bindVertexArray(empty); const u = P.clear.use(); gl.uniform2f(u.uRes, canvas.width, canvas.height); gl.uniform4f(u.uHole, x, y, r, soft); gl.drawArrays(gl.TRIANGLES, 0, 3); },
    // grid: how many css pixels one pixel of the sky covers
    draw(s) {
      fit(Math.min(1, 1 / (s.px * s.grid)));
      gl.bindFramebuffer(gl.FRAMEBUFFER, small); gl.viewport(0, 0, pw, ph);
      gl.disable(gl.BLEND); gl.bindVertexArray(empty);
      let u = P.sky.use(); gl.uniform2f(u.uRes, pw, ph); gl.uniform4f(u.uGlow, s.glow[0] * f, s.glow[1] * f, s.glow[2] * f, s.glow[3]); gl.uniform1f(u.uDim, s.dim); gl.uniform1f(u.uWhite, s.white); gl.uniform1f(u.uGrain, s.grain); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND);
      if (s.light > .002) {
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
        if (s.stars > .01) { u = P.star.use(); gl.uniform2fv(u.uShift, s.shift); gl.uniform1f(u.uGain, s.stars * s.light); gl.uniform1f(u.uSize, 1); gl.drawArrays(gl.POINTS, 0, 560); }
        if (s.haze > .01) { u = P.haze.use(); camera(u, s); gl.uniform1f(u.uGain, .115 * s.light * s.haze); gl.uniform1f(u.uGroove, .55); gl.bindVertexArray(haze); gl.drawElements(gl.TRIANGLES, mi.length, gl.UNSIGNED_SHORT, 0); }
        u = P.streak.use(); camera(u, s); gl.uniform1f(u.uPhase, s.phase); gl.uniform1f(u.uGain, s.gain * s.light / Math.sqrt(this.share)); gl.uniform1f(u.uThin, s.thin); gl.uniform1f(u.uSize, 1); gl.uniform1f(u.uStretch, s.stretch);
        for (const g of sets) { if (g.inner && s.tip < .96) continue; const dot = g.seg === 1; gl.uniform1f(u.uSeg, g.seg); gl.uniform1f(u.uDot, dot ? 1 : 0); gl.bindVertexArray(g.vao); gl.drawArraysInstanced(dot ? gl.POINTS : gl.LINE_STRIP, 0, dot ? 1 : g.seg + 1, g.n * this.share | 0); }
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.BLEND); gl.bindVertexArray(empty); gl.bindTexture(gl.TEXTURE_2D, pic);
      u = P.blit.use(); gl.uniform1i(u.uPic, 0); gl.uniform2f(u.uOut, canvas.width, canvas.height); gl.uniform4fv(u.uRest, s.rest); gl.uniform1f(u.uCalm, s.calm); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (s.words) {
        W.fill(0); s.words.forEach((w, i) => W.set(w, i * 4)); u = P.text.use(); gl.uniform2f(u.uRes, canvas.width, canvas.height); gl.uniform4fv(u.uW, W); gl.uniform1f(u.uSoft, 1); gl.uniform3fv(u.uInk, ink); gl.bindVertexArray(text); gl.drawElements(gl.TRIANGLES, letters, gl.UNSIGNED_SHORT, 0);
      }
    },
  };
}

// Camera that circles the hole: az and el in degrees, dist from the point at height ty on the axis.
// yaw and pitch say where it looks: 0 and el is straight at that point, anything else puts the hole off the middle.
export function orbit({ az, el, dist, ty, yaw, pitch, roll }) {
  const r = Math.PI / 180, sin = v => Math.sin(v * r), cos = v => Math.cos(v * r), ca = cos(az), sa = sin(az), cr = cos(roll), sr = sin(roll), turn = ([x, y, z]) => [x * ca + z * sa, y, z * ca - x * sa];
  const eye = turn([0, sin(el) * dist, cos(el) * dist]), fwd = turn([sin(yaw) * cos(pitch), -sin(pitch), -cos(yaw) * cos(pitch)]), R = turn([cos(yaw), 0, sin(yaw)]), U = [R[1] * fwd[2] - R[2] * fwd[1], R[2] * fwd[0] - R[0] * fwd[2], R[0] * fwd[1] - R[1] * fwd[0]];
  eye[1] += ty; return { eye, fwd, right: R.map((v, i) => v * cr + U[i] * sr), up: U.map((v, i) => v * cr - R[i] * sr) };
}
