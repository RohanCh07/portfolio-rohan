var V=Math.PI*2,b=(l,t,e)=>Math.min(e,Math.max(t,l)),E=(l,t,e)=>l+(t-l)*e,P=(l,t,e)=>{let o=b((e-l)/(t-l),0,1);return o*o*(3-2*o)},Se=l=>(l=b(l,0,1),l<.5?4*l*l*l:1-Math.pow(-2*l+2,3)/2);var Ut=class{constructor(t,{touch:e,anyway:o}){this.main=t,this.touch=e;let a=this.canvas=document.createElement("canvas");a.className="stage3d",a.setAttribute("aria-hidden","true");let r=this.gl=a.getContext("webgl2",{alpha:!0,antialias:!1,depth:!0,stencil:!1,premultipliedAlpha:!0,powerPreference:"high-performance",failIfMajorPerformanceCaveat:!o});if(!r)throw new Error("no WebGL 2 here");r.enable(r.BLEND),r.blendFunc(r.ONE,r.ONE_MINUS_SRC_ALPHA),r.enable(r.DEPTH_TEST),r.depthFunc(r.LEQUAL),r.clearColor(0,0,0,0),this.look={x:0,y:0,tx:0,ty:0},this.eye=[0,0,1e3],this.view=[1,1,0,1],this.sharp=2}layout(){let t=this.main.getBoundingClientRect();this.top=t.top+window.scrollY,this.left=t.left+window.scrollX,this.W=this.main.clientWidth,this.H=this.main.scrollHeight,this.vh=this.touch&&this.lastW===this.W?Math.max(this.vh,window.innerHeight):window.innerHeight,this.lastW=this.W,this.D=Math.max(1e3,this.vh*1.3);let e=this.over=Math.round(this.vh*(this.touch?.3:.08));this.CH=Math.min(this.H,this.vh+e*2);let o=this.dpr=Math.min(window.devicePixelRatio||1,this.sharp),a=Math.round(this.W*o),r=Math.round(this.CH*o),i=this.canvas;(i.width!==a||i.height!==r)&&(i.width=a,i.height=r,i.style.width=this.W+"px",i.style.height=this.CH+"px")}aim(t){let{W:e,vh:o,look:a}=this,r=this.y0=b(t-this.top-this.over,0,this.H-this.CH);this.canvas.style.transform=`translate3d(0,${r}px,0)`,this.eye[0]=e/2+a.x*e*.13,this.eye[1]=t-this.top+o/2+a.y*o*.15,this.eye[2]=this.D,this.view[0]=e,this.view[1]=this.CH,this.view[2]=r,this.view[3]=this.dpr}clear(){let{gl:t,canvas:e}=this;t.viewport(0,0,e.width,e.height),t.depthMask(!0),t.colorMask(!0,!0,!0,!0),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT)}under(t,e,o){let[a,r,i]=this.eye,s=(i-o)/i;return[a+(t-a)*s,r+(e-r)*s,o]}seen(t,e,o){let[a,r,i]=this.eye,s=i/(i-o);return[a+(t-a)*s,r+(e-r)*s,s]}};var C=class{constructor(t,e,o){this.gl=t,this.id=t.createProgram(),this.parts=[[t.VERTEX_SHADER,e],[t.FRAGMENT_SHADER,o]].map(([a,r])=>{let i=t.createShader(a);return t.shaderSource(i,`#version 300 es
precision highp float;
precision highp int;
`+r),t.compileShader(i),t.attachShader(this.id,i),i}),t.linkProgram(this.id)}use(t){let{gl:e}=this;return this.uniforms||this.ready(),e.useProgram(this.id),t&&this.set(t),this}ready(){let{gl:t}=this;if(!t.getProgramParameter(this.id,t.LINK_STATUS))throw new Error("3D layer: "+(this.parts.map(e=>t.getShaderInfoLog(e)).join(`
`)||t.getProgramInfoLog(this.id)));this.uniforms={};for(let e=t.getProgramParameter(this.id,t.ACTIVE_UNIFORMS)-1;e>=0;e--){let o=t.getActiveUniform(this.id,e);this.uniforms[o.name.replace("[0]","")]={at:t.getUniformLocation(this.id,o.name),type:o.type}}}set(t){let{gl:e}=this;for(let o in t){let a=this.uniforms[o],r=t[o];!a||r===void 0||(a.type===e.FLOAT?e.uniform1f(a.at,r):a.type===e.INT||a.type===e.SAMPLER_2D||a.type===e.BOOL?e.uniform1i(a.at,r):a.type===e.FLOAT_VEC2?e.uniform2fv(a.at,r):a.type===e.FLOAT_VEC3?e.uniform3fv(a.at,r):a.type===e.FLOAT_VEC4?e.uniform4fv(a.at,r):a.type===e.FLOAT_MAT3&&e.uniformMatrix3fv(a.at,!1,r))}}};function G(l,t,e){let o=l.createBuffer();return l.bindBuffer(l.ARRAY_BUFFER,o),l.bufferData(l.ARRAY_BUFFER,t,e||l.STATIC_DRAW),o}var Vt=new Float32Array([0,-1,1,-1,0,1,1,1]);var W=`
  uniform vec3 uEye;                 // where the reader is: x, y and how far from the page
  uniform vec4 uView;                // the canvas: width, height, its top on the page, screen pixels per CSS pixel
  uniform int uPass;
  uniform vec2 uFocus;               // how much blur per pixel in front of what is in focus, and behind it
  uniform float uFocal;              // how high above the page the focus is
  uniform vec2 uFall;                // how far to the side a shadow lands, per pixel of height
  out vec3 vLine;                    // distance from the middle, half the width, softness of the edge
  out vec2 vPage;                    // the spot on the page this is seen against
  out vec3 vRun;                     // the way the line runs
  out vec2 vSide;                    // across the line, on screen
  out float vHigh;                   // height above the page

  vec3 seen(vec3 p) {
    float k = uEye.z / (uEye.z - p.z);
    return vec3(uEye.xy + (p.xy - uEye.xy) * k, k);
  }
  vec4 onCanvas(vec3 s) {
    return vec4(s.x / uView.x * 2.0 - 1.0, 1.0 - (s.y - uView.z) / uView.y * 2.0, 1.0 - s.z * 0.5, 1.0);
  }

  // one edge of the strip at p, on a line that comes from a and goes on to b
  void strip(vec3 a, vec3 p, vec3 b, float side, float radius) {
    vRun = normalize(b - a + vec3(1e-5, 0.0, 0.0));
    vHigh = p.z;
    float off = p.z - uFocal, blur = off > 0.0 ? max(0.0, off - 40.0) * uFocus.x : max(0.0, -off - 60.0) * uFocus.y;
    if (uPass == 2) {
      blur = 0.4 + max(0.0, p.z) * 0.07;
      a = vec3(a.xy + uFall * a.z, 0.0); b = vec3(b.xy + uFall * b.z, 0.0); p = vec3(p.xy + uFall * p.z, 0.0);
    }
    vec3 s = seen(p);
    vec2 d = seen(b).xy - seen(a).xy;
    float l = length(d);
    d = l > 1e-4 ? d / l : vec2(1.0, 0.0);
    vSide = vec2(-d.y, d.x);
    float w = radius * s.z, soft = 0.8 / uView.w + blur * s.z, reach = w + soft + (uPass == 1 ? 1.2 : 0.0);
    vLine = vec3(side * reach, w, soft);
    vPage = s.xy + vSide * side * reach;
    gl_Position = onCanvas(vec3(vPage, s.z));
    if (uPass == 0) gl_Position.z -= 0.0022;       // a shade nearer than the gap it has just cleared
  }
`,at=`
  uniform vec4 uView;
  uniform int uPass;
  uniform vec2 uFall;
  in vec3 vLine;
  in vec2 vPage;
  in vec3 vRun;
  in vec2 vSide;
  in float vHigh;
  out vec4 colour;

  vec3 light() { return normalize(vec3(-uFall, 0.72)); }        // the way to the light, which hangs over the pointer

  // how much of this pixel the line covers: its width, blurred by the softness of its edge
  float edge(float x) { x = clamp(x * 0.5 + 0.5, 0.0, 1.0); return x * x * (3.0 - 2.0 * x); }
  float cover(float width) {
    float d = abs(vLine.x);
    return edge((width - d) / vLine.z) - edge((-width - d) / vLine.z);
  }
  float cover() { return cover(vLine.y); }

  // the surface facing the reader at this pixel, as if the line were a round strand
  vec3 roundNormal() {
    float u = clamp(vLine.x / (vLine.y + vLine.z * 0.35), -0.98, 0.98);
    return normalize(vec3(vSide * u, sqrt(1.0 - u * u)));
  }
  vec4 ink(vec3 rgb, float a) { return vec4(rgb * a, a); }
`,Mt=`
  uniform sampler2D uName;
  uniform vec4 uNameBox;
  float letter(vec2 at, float blur) {
    vec2 q = (at - uNameBox.xy) / uNameBox.zw;
    return q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0 ? 0.0 : textureLod(uName, q, blur).r;
  }
`;var Ye=W+`
  layout(location = 0) in vec2 aCorner;
  layout(location = 1) in vec4 a0;   // x, y, z and how far along the thread, for four points in a row
  layout(location = 2) in vec4 a1;
  layout(location = 3) in vec4 a2;
  layout(location = 4) in vec4 a3;
  layout(location = 5) in vec4 b1;   // thickness \xB7 may go under the page \xB7 lies over something pale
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
`,Xe=at+Mt+`
  uniform float uFrom, uDrawn;
  uniform vec3 uInk;
  uniform float uShade;
  in float vAlong;
  in vec2 vPaper;

  void main() {
    if (vAlong > uDrawn || vAlong < uFrom) discard;
    float a = cover();
    if (vPaper.x > 0.5) a *= smoothstep(-1.4, 0.5, vHigh);                      // gone under the page
    else if (vHigh < 0.0 && uPass != ${2}) a *= 1.0 - letter(vPage, 0.0);  // behind a letter
    if (uPass == ${2}) {
      a *= uShade * max(vPaper.y, letter(vPage, 0.0)) * smoothstep(0.0, 3.0, vHigh) * (1.0 - smoothstep(70.0, 130.0, vHigh));
      colour = ink(vec3(0.085, 0.04, 0.02), a);
      return;
    }
    if (uPass == ${1}) { if (a < 0.5) discard; colour = vec4(0.0); return; }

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
`,$e=1,ot=class{constructor(t,e,o){this.gl=t,this.max=e,this.count=0,this.at=new Float32Array((e+3)*4),this.how=new Float32Array((e+3)*4),this.program=o?o.program:new C(t,Ye,Xe),this.vao=t.createVertexArray(),t.bindVertexArray(this.vao),G(t,Vt),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0),this.atBuf=G(t,this.at,t.DYNAMIC_DRAW),this.howBuf=G(t,this.how,t.STATIC_DRAW);for(let a=1;a<=6;a++)t.enableVertexAttribArray(a),t.vertexAttribDivisor(a,1);t.bindVertexArray(null)}o(t){return(t+$e)*4}plan(t){let{gl:e,how:o,at:a}=this;this.count=t.n;for(let r=0;r<t.n;r++){let i=this.o(r);a[i]=t.x[r],a[i+1]=t.y[r],a[i+2]=t.z[r],a[i+3]=r*t.step,o[i]=t.shown[r],o[i+1]=t.under[r],o[i+2]=t.paper[r]}this.moved(0,t.n-1),e.bindBuffer(e.ARRAY_BUFFER,this.howBuf),e.bufferSubData(e.ARRAY_BUFFER,0,o)}fill(t,e){let{gl:o,how:a}=this;this.count=t;for(let r=0;r<t+3;r++)a[r*4]=1,a[r*4+1]=0,a[r*4+2]=e;o.bindBuffer(o.ARRAY_BUFFER,this.howBuf),o.bufferSubData(o.ARRAY_BUFFER,0,a)}moved(t,e){let{gl:o,at:a}=this,r=Math.max(0,t),i=Math.min(this.count-1,e);if(o.bindBuffer(o.ARRAY_BUFFER,this.atBuf),r===0&&i===this.count-1){let s=this.o(i);for(let n=0;n<4;n++)a[n]=a[4+n],a[s+4+n]=a[s+8+n]=a[s+n];o.bufferSubData(o.ARRAY_BUFFER,0,a,0,s+12);return}o.bufferSubData(o.ARRAY_BUFFER,this.o(r)*4,a,this.o(r),(i-r+1)*4)}point(t,e,o){let a=Math.min(this.count-1.001,Math.max(0,t/e)),r=a|0,i=a-r,s=this.o(r),n=this.at;for(let h=0;h<3;h++)o[h]=n[s+h]+(n[s+4+h]-n[s+h])*i;return o}draw(t,e,o,a,r,i=0){if(e<=t)return;let{gl:s}=this;this.program.use(a).set({uPass:o,uDrawn:r,uFrom:i}),s.bindVertexArray(this.vao),s.bindBuffer(s.ARRAY_BUFFER,this.atBuf);for(let n=0;n<4;n++)s.vertexAttribPointer(1+n,4,s.FLOAT,!1,16,(this.o(t)-4+n*4)*4);s.bindBuffer(s.ARRAY_BUFFER,this.howBuf);for(let n=0;n<2;n++)s.vertexAttribPointer(5+n,4,s.FLOAT,!1,16,(this.o(t)+n*4)*4);s.depthMask(o===1),s.colorMask(o!==1,o!==1,o!==1,o!==1),o===2?s.disable(s.DEPTH_TEST):s.enable(s.DEPTH_TEST),s.drawArraysInstanced(s.TRIANGLE_STRIP,0,4,e-t),s.colorMask(!0,!0,!0,!0),s.depthMask(!0),s.enable(s.DEPTH_TEST)}};var ue=22,At=14,Et=3,Fe=`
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
`,je=W+Fe+`
  uniform mat3 uTurn;
  uniform vec3 uAt;
  uniform float uSize;
  out vec2 vUv;
  out vec2 vFlat;
  void main() {
    vec2 uv = vec2(gl_VertexID >> 1, gl_InstanceID + 1 - (gl_VertexID & 1)) / float(${ue}) * 1.04 - 0.02;       // cut so that the spine runs along the edges
    vUv = uv;
    // the four corners of the sail: top, right, left and tail
    vFlat = uPart == 0 ? mix(mix(vec2(0.0, -1.0), vec2(1.0, -0.06), uv.x), mix(vec2(-1.0, -0.06), vec2(0.0, 1.0), uv.x), uv.y) : vec2(uv.x * 2.0 - 1.0, uv.y);
    vec3 p = uAt + uTurn * paper(vFlat) * uSize;
    vHigh = p.z;
    if (uPass == ${2}) p = vec3(p.xy + uFall * p.z, 0.0);
    vec3 s = seen(p);
    vPage = s.xy; vLine = vRun = vec3(0.0); vSide = vec2(0.0);
    gl_Position = onCanvas(s);
  }
`,Ke=at+Mt+Fe+`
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
    if (uPass == ${2}) {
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
`,le=[-.32,.42,1.6],It=[-.42,.44,.79],ce=.37,Qe=[0,1.18,.34],Le=1.2,Gt=class{constructor(t,e){this.gl=t,this.program=new C(t,je,Ke),this.vao=t.createVertexArray(),this.legs=new ot(t,At*2+1,e),this.wraps=new ot(t,Et*8+1,e),this.turn=new Float32Array(9),this.at=[0,0,0],this.v=[0,0,0],this.knot=[0,0,0],this.roll=ce,this.vroll=0,this.tilt=[0,0],this.gust=0,this.twist=0,this.held=null,this.on=!1,this.hang=le.slice(),this.n=It.slice(),this.depth=0,this.grown=1,this.flying=!1}place(t,e,o){let a=!this.on;this.on=!0,this.size=e,this.thick=o,this.face(It,ce);let[r,i,s]=this.out(le);this.home=[t[0]-r,t[1]-i,t[2]-s],a&&(this.at=this.home.slice()),this.legs.fill(At*2+1,0),this.wraps.fill(Et*8+1,0)}face(t,e){let o=Math.hypot(...t),a=t.map(h=>h/o),r=[-Math.sin(e),Math.cos(e),0],i=r[0]*a[0]+r[1]*a[1],s=[r[0]-a[0]*i,r[1]-a[1]*i,-a[2]*i],n=Math.hypot(...s);s=s.map(h=>h/n),this.turn.set([s[1]*a[2]-s[2]*a[1],s[2]*a[0]-s[0]*a[2],s[0]*a[1]-s[1]*a[0],...s,...a])}out(t){let e=this.turn,o=this.size*this.grown;return[0,1,2].map(a=>(e[a]*t[0]+e[3+a]*t[1]+e[6+a]*t[2])*o)}fly(t,e,o,a,r,i,s,n){let{at:h,v:c}=this,d=!this.flying,u=x=>d?1:1-Math.exp(-t*x);this.flying=!0,this.grown=s,this.depth+=((i===null?this.home[2]:i?-170:150)-this.depth)*u(i===null?4:8);let p=Math.atan2(r[0],-r[1])+Math.sin(e*8.5)*.09;p-=Math.round((p-this.roll)/(Math.PI*2))*Math.PI*2,d&&(this.roll=p),this.vroll+=((p-this.roll)*170-this.vroll*21)*t,this.roll+=this.vroll*t,[-r[0]*.5,-r[1]*.5,.78].forEach((x,y)=>{this.n[y]+=(x-this.n[y])*u(9)}),Qe.forEach((x,y)=>{this.hang[y]+=(x-this.hang[y])*u(12)}),this.face(this.n,this.roll);let f=(n.D-this.depth)/n.D,v=this.out(this.hang),m=[n.W/2+(o-n.W/2)*f,n.vh/2+(a-n.vh/2)*f,this.depth];for(let x=0;x<3;x++)c[x]=d?0:E(c[x],b((m[x]-h[x])/t,-1500,1500),.3),h[x]=m[x],this.knot[x]=h[x]+v[x];this.gust+=(.9-this.gust)*u(5),this.twist+=(b(this.vroll*.05,-.2,.2)-this.twist)*u(8),this.now=e,this.tie()}update(t,e,o,a){let{at:r,v:i,home:s,size:n}=this,h=this.held;this.flying=!1,this.grown+=(1-this.grown)*(1-Math.exp(-t*8));let c=h?a.under(h[0],h[1],s[2]+150):[s[0]+(Math.sin(e*.53)*.1+Math.sin(e*1.27+1)*.045)*n,s[1]+(Math.sin(e*.86+.6)*.075+Math.sin(e*1.9)*.03)*n,s[2]+Math.sin(e*.41+2)*.1*n],d=h?70:15,u=h?11:2.3,p=Math.max(1,Math.ceil(t/.01)),f=t/p,v=0,m=0;if(o&&!h){let T=a.seen(...r),A=Math.hypot(T[0]-o.x,T[1]-o.y),B=P(n*1.9,n*.4,A);v=o.vx*2.6*B,m=o.vy*2.6*B}for(let T=0;T<p;T++)for(let A=0;A<3;A++)i[A]=b(i[A]+((c[A]-r[A])*d-i[A]*u+(A===0?v:A===1?m:0))*f,-2400,2400),r[A]+=i[A]*f;let x=Math.hypot(i[0],i[1]),y=1-Math.exp(-t*6);this.gust+=(b(x/900,0,1)+.12+.1*Math.sin(e*.7)-this.gust)*y;let g=ce+b(i[0]*.0011,-.7,.7)+Math.sin(e*.53+.9)*.05;this.vroll+=((g-this.roll)*46-this.vroll*7)*t,this.roll+=this.vroll*t,this.twist+=(b(this.vroll*.1,-.16,.16)+Math.sin(e*.9)*.014-this.twist)*y,this.tilt[0]+=(b(i[0]*6e-4,-.4,.4)+Math.sin(e*.61)*.05-this.tilt[0])*y,this.tilt[1]+=(b(i[1]*6e-4,-.4,.4)+Math.sin(e*.77+1)*.04-this.tilt[1])*y;let w=1-Math.exp(-t*4.5);[It[0]-this.tilt[0],It[1]-this.tilt[1],It[2]].forEach((T,A)=>{this.n[A]+=(T-this.n[A])*w*1.6}),le.forEach((T,A)=>{this.hang[A]+=(T-this.hang[A])*w}),this.face(this.n,this.roll);let S=this.out(this.hang);for(let T=0;T<3;T++)this.knot[T]=r[T]+S[T];this.now=e,this.tie()}tie(){let{legs:t,wraps:e,at:o,knot:a}=this,r=t.at,i=[-.5,.5].map(f=>this.out([0,f,-.07*f*f+.01]).map((v,m)=>v+o[m]));for(let f=0;f<=At*2;f++){let v=f/At-1,m=Math.abs(v),x=i[v<0?0:1],y=t.o(f),g=4*m*(1-m)*this.size*.035;for(let w=0;w<3;w++)r[y+w]=E(a[w],x[w],m)+(w===1?g:0);r[y+3]=f}t.moved(0,At*2);let s=[0,1,2].map(f=>(i[0][f]+i[1][f])/2-a[f]),n=Math.hypot(...s)||1,[h,c,d]=s.map(f=>f/n),u=Math.hypot(h,c)||1,p=this.thick*1.15;for(let f=0;f<=Et*8;f++){let v=f*Math.PI/4,m=Math.cos(v)*p/u,x=Math.sin(v)*p/u,y=(f/8-Et/2)*this.thick*1.9,g=e.o(f);e.at[g]=a[0]+h*y-c*m-h*d*x,e.at[g+1]=a[1]+c*y+h*m-c*d*x,e.at[g+2]=a[2]+d*y+u*u*x,e.at[g+3]=f}e.moved(0,Et*8)}hold(t,e,o,a,r){let i=Math.min(e.n-1,Math.round(r/e.step)),s=this.knot[0]-e.x[i],n=this.knot[1]-e.y[i],h=this.knot[2]-e.z[i],c=b(320+Math.hypot(s,n)*1.1,320,1100),d=t.at;for(let u=Math.max(o,Math.floor(r/e.step));u<=Math.min(a,(r+c)/e.step);u++){let p=b(1-(u*e.step-r)/c,0,1),f=p*p,v=t.o(u);d[v]+=s*f,d[v+1]+=n*f,d[v+2]+=h*f}}draw(t,e){if(!this.on)return;let{gl:o}=this;this.program.use(e).set({uPass:t,uTurn:this.turn,uAt:this.at,uSize:this.size*this.grown,uTime:this.now,uGust:this.gust,uTwist:this.twist}),o.bindVertexArray(this.vao),t===2&&(o.disable(o.DEPTH_TEST),o.depthMask(!1));for(let a of[1,0])this.program.set({uPart:a}),o.drawArraysInstanced(o.TRIANGLE_STRIP,0,(ue+1)*2,ue);o.enable(o.DEPTH_TEST),o.depthMask(!0),t===0&&(this.legs.draw(0,At*2,0,e,1e9),this.wraps.draw(0,Et*8,0,e,1e9))}};var Ze=W+`
  uniform vec3 uAt;
  uniform float uSize;
  out vec3 vSpot;                              // the spot on a flat card through its middle that this pixel looks at
  void main() {
    vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
    vSpot = vec3(c * (uPass == ${2} ? 1.9 : 1.32), 0.0);
    vec3 p = uAt + vSpot * uSize;
    if (uPass == ${2}) p = vec3(p.xy + uFall * p.z, 0.0);
    vec3 s = seen(p);
    vPage = s.xy; vHigh = uAt.z; vLine = vRun = vec3(0.0); vSide = vec2(0.0);
    gl_Position = onCanvas(s);
  }
`,Je=Mt+`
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
    if (uPass == ${2}) {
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
`,fe=230,Wt=class{constructor(t){this.gl=t,this.program=new C(t,Ze,Je),this.vao=t.createVertexArray(),this.mark=t.createTexture(),this.at=[0,0,0],this.turn=new Float32Array(9),this.lag=[0,0],this.vlag=[0,0],this.was=null,this.dir=[0,1],this.spin=0,this.vspin=0,this.climb=0,this.jump=null,this.aside=0,this.on=!1,this.grown=1,this.tip=0,this.paper=0,this.wound=.7,this.halves=[0,1].map(()=>({at:[0,0,0],turn:new Float32Array(9)})),this.apart=0}place(t,e){this.on||(this.size=t),this.on=!0;let o=getComputedStyle(e),a=`${o.fontWeight} 112px ${o.fontFamily}`,r=a+document.fonts.check(a);if(r===this.key)return;this.key=r;let i=document.createElement("canvas"),s=256,n=i.getContext("2d"),{gl:h}=this;i.width=s*3,i.height=s,n.fillStyle="#fff",n.textAlign="center",n.textBaseline="alphabetic",n.font=a,"letterSpacing"in n&&(n.letterSpacing="-7px"),n.fillText("RC",s/2-3,s/2+40),n.font='600 128px "IBM Plex Mono", monospace',"letterSpacing"in n&&(n.letterSpacing="0px"),n.fillText("{",s*1.5-47,s/2+40),n.fillText("}",s*1.5+47,s/2+40),n.translate(s*2.5,s/2),n.beginPath();for(let c=0;c<4;c++){let d=c*Math.PI/2,u=74;c||n.moveTo(u,0),n.quadraticCurveTo(0,0,Math.cos(d+Math.PI/2)*u,Math.sin(d+Math.PI/2)*u)}n.fill(),h.activeTexture(h.TEXTURE1),h.bindTexture(h.TEXTURE_2D,this.mark),h.pixelStorei(h.UNPACK_ALIGNMENT,1),h.texImage2D(h.TEXTURE_2D,0,h.R8,h.RED,h.UNSIGNED_BYTE,i),h.generateMipmap(h.TEXTURE_2D),h.texParameteri(h.TEXTURE_2D,h.TEXTURE_MIN_FILTER,h.LINEAR_MIPMAP_LINEAR),h.texParameteri(h.TEXTURE_2D,h.TEXTURE_WRAP_S,h.CLAMP_TO_EDGE),h.texParameteri(h.TEXTURE_2D,h.TEXTURE_WRAP_T,h.CLAMP_TO_EDGE),h.activeTexture(h.TEXTURE0)}face(t,e,o){let a=Math.hypot(...e)||1,r=Math.cos(o),i=[e[1]/a*r,-e[0]/a*r,Math.sin(o)],s=[1-i[0]*i[0],-i[0]*i[1],-i[0]*i[2]],n=Math.hypot(...s);s=s.map(h=>h/n),t.set([...i,...s,i[1]*s[2]-i[2]*s[1],i[2]*s[0]-i[0]*s[2],i[0]*s[1]-i[1]*s[0]])}toss(t){(!this.jump||this.jump.h<t*.5)&&(this.jump={t:0,h:t})}reach(t,e,o){if(this.aside+=b((o-this.aside)*(1-Math.exp(-t*(o?5:9))),-1500*t,1500*t),this.jump){let a=this.jump,r=.34+Math.sqrt(a.h)*.075;a.t+=t/r,a.t>=1&&(a.t=0,a.h*=.36,a.h<7&&(this.jump=null));let i=a.t*2-1;this.climb=this.jump?a.h*(1-i*i):0}return this.tip=Math.max(0,e+this.aside-this.climb)}hang(t,e,o,a,r,i,s){let n=1-Math.exp(-t*7),h=Math.hypot(...a)||1;for(let f=0;f<2;f++)this.dir[f]+=(a[f]/h-this.dir[f])*n;let{lag:c,vlag:d,was:u}=this;if(s)c[0]=c[1]=d[0]=d[1]=0;else if(u)for(let f=0;f<2;f++)c[f]=b(c[f]-(o[f]-u[f])*.3,-46,46),i&&(d[f]+=(f?i.vy:i.vx)*9*t*P(this.size*2.2,this.size*.6,Math.hypot(o[0]-i.x,o[1]-i.y))),d[f]=b(d[f]+(-c[f]*46-d[f]*4.4)*t,-900,900),c[f]=b(c[f]+d[f]*t,-60,60);this.was=o.slice(),this.roll(t,r);let p=Math.max(o[2],this.size*1.1+4);this.at=[o[0]+c[0],o[1]+c[1],p],this.off=[c[0],c[1],p-o[2]],this.face(this.turn,this.dir,.92+Math.sin(e*.47)*.13+b(c[0]*.006,-.2,.2)),this.apart=0}roll(t,e){let o=b(e/t/(this.size*.42),-46,46);if(this.vspin+=(o-this.vspin)*(Math.abs(o)>Math.abs(this.vspin)?1-Math.exp(-t*16):1-Math.exp(-t*1.7)),Math.abs(this.vspin)<2.2&&!this.jump){let a=Math.round(this.spin/V)*V;this.vspin+=((a-this.spin)*9-this.vspin*3.2)*t}this.spin+=this.vspin*t,this.blur=this.vspin*Math.min(t,1/60)}round(t,e,o,a,r){let i=this.apart=P(0,.075,a)*P(1,.925,a),s=.92+Math.sin(e*.47)*.13;this.roll(t,r),this.was=null,this.dir=[0,1],this.lag=[0,0],this.vlag=[0,0],this.halves.forEach((n,h)=>{let c=h?1:-1,d=a*Math.PI*c,u=o[2]-this.size*.94*i;n.at=[o[0]+Math.sin(d)*u,o[1]-Math.cos(d)*u,this.size*1.1+4],this.face(n.turn,[Math.cos(d)*c*i,E(1,Math.sin(d)*c,i)],c>0?s:E(s,-s,i))})}get restless(){return!!this.jump||Math.abs(this.vspin)>.02||Math.abs(this.vlag[0])+Math.abs(this.vlag[1])>.6}hold(t,e,o,a){let{off:r,tip:i}=this,s=t.at;for(let n=Math.max(o,Math.floor((i-fe)/e.step));n<=Math.min(a,Math.ceil(i/e.step)+2);n++){let h=n*e.step,c=P(i-fe,i,h),d=t.o(n);s[d]+=r[0]*c,s[d+1]+=r[1]*c,s[d+2]+=r[2]*P(i-fe*.6,i,h)*(1-e.near[n])}}draw(t,e){if(!this.on)return;let{gl:o}=this;o.activeTexture(o.TEXTURE1),o.bindTexture(o.TEXTURE_2D,this.mark),o.activeTexture(o.TEXTURE0),this.program.use(e).set({uPass:t,uMark:1,uAt:this.at,uTurn:this.turn,uSize:this.size*this.grown,uSpin:this.spin,uBlur:this.blur,uWound:this.wound,uHalf:0,uMarkTo:0,uPaper:this.paper,uFine:e.uView[3]<1.6?4:2}),o.bindVertexArray(this.vao),t===2&&(o.disable(o.DEPTH_TEST),o.depthMask(!1)),this.apart>0?this.halves.forEach((a,r)=>{this.program.set({uHalf:r?1:-1,uAt:a.at,uTurn:a.turn,uSpin:r?this.spin:-this.spin,uMarkTo:this.apart}),o.drawArrays(o.TRIANGLE_STRIP,0,4)}):o.drawArrays(o.TRIANGLE_STRIP,0,4),o.enable(o.DEPTH_TEST),o.depthMask(!0)}};var Ot=class{constructor(t){this.gl=t,this.canvas=document.createElement("canvas"),this.pen=this.canvas.getContext("2d",{willReadFrequently:!0}),this.tex=t.createTexture(),this.box=[0,0,1,1],this.letters=[],this.lines=[]}draw(t,e,o,a){let r=this.letters=t.flatMap(m=>ei(m,e,o(m)));if(!r.length)return;this.lines=t.map(m=>{let x=r.filter(y=>y.el===m);return[x[0].x,x[0].y-x[0].size*.72,x[x.length-1].x+x[x.length-1].w,x[0].y]});let i=40,s=Math.floor(Math.min(...r.map(m=>m.x))-i),n=Math.floor(Math.min(...r.map(m=>m.y-m.size))-i),h=Math.ceil(Math.max(...r.map(m=>m.x+m.w))+i),c=Math.ceil(Math.max(...r.map(m=>m.y))+ti(r)+i),{canvas:d,pen:u,gl:p}=this,f=h-s,v=c-n;d.width=Math.round(f*a),d.height=Math.round(v*a),this.box=[s,n,f,v],this.dpr=a,u.fillStyle="#000",u.fillRect(0,0,d.width,d.height),u.setTransform(a,0,0,a,-s*a,-n*a),u.fillStyle="#fff",u.textBaseline="alphabetic",r.forEach(m=>{u.font=m.font,u.fillText(m.ch,m.x,m.y)}),u.setTransform(1,0,0,1,0,0),p.activeTexture(p.TEXTURE0),p.bindTexture(p.TEXTURE_2D,this.tex),p.pixelStorei(p.UNPACK_ALIGNMENT,1),p.texImage2D(p.TEXTURE_2D,0,p.R8,p.RED,p.UNSIGNED_BYTE,d),p.generateMipmap(p.TEXTURE_2D),p.texParameteri(p.TEXTURE_2D,p.TEXTURE_MIN_FILTER,p.LINEAR_MIPMAP_LINEAR),p.texParameteri(p.TEXTURE_2D,p.TEXTURE_WRAP_S,p.CLAMP_TO_EDGE),p.texParameteri(p.TEXTURE_2D,p.TEXTURE_WRAP_T,p.CLAMP_TO_EDGE),this.top=Math.min(...r.map(m=>m.y-m.size*.72)),this.bottom=Math.max(...r.map(m=>m.y))}bind(){let{gl:t}=this;t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,this.tex)}},ti=l=>Math.max(...l.map(t=>t.size))*.25;function ei(l,t,e){let o=getComputedStyle(l),a=parseFloat(o.fontSize),r=document.createRange(),i=[],s=0,n=0,h=l;for(;h;)s+=h.offsetLeft,n+=h.offsetTop,h=h.offsetParent;let c=l.getBoundingClientRect(),d=c.left+window.scrollX-s,u=c.top+window.scrollY-n,p=l.firstChild,f=o.textTransform==="uppercase";for(let v=0;v<p.data.length;v++){if(!p.data[v].trim())continue;r.setStart(p,v),r.setEnd(p,v+1);let m=r.getBoundingClientRect();i.push({el:l,ch:f?p.data[v].toUpperCase():p.data[v],font:`${o.fontWeight} ${a}px ${o.fontFamily}`,size:a,x:m.left-d-t.left,y:m.top-u+e*a-t.top,w:m.width})}return i}var Yt=.84,_e=96,de=150,ii=22,oi=W+`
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
    vec3 wave = sin(vec3(16.0, 19.0, 15.0) * t * (0.72 + 0.7 * q.xyz) * (uPass == ${2} ? 0.45 : 1.0) + s.zwx * 40.0 + vec3(0.21, -0.17, 0.24) * uTime);
    p += wave * uWide * vec3(0.42, 0.44, 0.38) * open * loose * mix(0.45, 1.15, q.w);
    vec2 away = p.xy - uHand.xy; float d = length(away);
    p.xy += away / (d + 8.0) * uHand.z * 42.0 * exp(-d * d / 6000.0) * open;
    return vec3(uFacing + (p.xy - uFacing) * (uEye.z - p.z) / uEye.z, p.z);
  }

  void main() {
    float t = float(gl_VertexID >> 1) / float(${de}), side = float(gl_VertexID & 1) * 2.0 - 1.0, e = 0.5 / float(${de});
    strip(fibre(max(t - e, 0.0)), fibre(t), fibre(t + e), side, uRadius * mix(0.26, 0.42, aSeed.z) * (uPass == ${2} ? 1.6 : 1.0));
    vAt = t; vT = t - (uGrown * 1.12 - 0.12 * aSeed.x);
    vTint = aSeed.w;
  }
`,si=at+`
  uniform vec3 uInk;
  uniform float uShade;
  in float vT;
  in float vAt;
  in float vTint;
  void main() {
    float a = cover() * smoothstep(0.0, -0.02, vT) * (1.0 - smoothstep(${Yt}, ${Yt} + 0.06, vAt));
    if (a < 0.004) discard;
    if (uPass == ${2}) { colour = ink(vec3(0.085, 0.04, 0.02), a * uShade * 0.42 * smoothstep(0.0, 6.0, vHigh) * smoothstep(0.42, 0.6, vAt)); return; }
    vec3 h = normalize(light() + vec3(0.0, 0.0, 1.0));
    float along = dot(vRun, h), sheen = pow(max(0.0, 1.0 - along * along), 10.0);
    vec3 rgb = uInk * mix(0.8, 1.0, vTint) * mix(0.9, 1.05, smoothstep(0.0, 260.0, vHigh)) + (uInk * 0.4 + vec3(0.25, 0.2, 0.16)) * sheen * 0.45;
    colour = ink(min(rgb, vec3(1.0)), a * mix(0.66, 0.95, vTint));
  }
`,ai=W+`
  uniform vec4 uPatch;                         // middle, and half its width and height
  void main() {
    vLine = vec3(float(gl_VertexID & 1) * 2.0 - 1.0, float(gl_VertexID >> 1) * 2.0 - 1.0, 0.0);
    gl_Position = onCanvas(vec3(uPatch.xy + vLine.xy * uPatch.zw, 1.0));
  }
`,ni=`
  uniform float uShade;
  in vec3 vLine;
  out vec4 colour;
  void main() { float d = max(0.0, 1.0 - dot(vLine.xy, vLine.xy)), a = uShade * d * d; colour = vec4(vec3(0.085, 0.04, 0.02) * a, a); }
`,Xt=class{constructor(t){this.gl=t,this.program=new C(t,oi,si),this.patch=new C(t,ai,ni),this.vao=t.createVertexArray(),t.bindVertexArray(this.vao);let e=7,o=new Float32Array(_e*4).map(()=>(e=e*16807%2147483647,e/2147483647));G(t,o),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,4,t.FLOAT,!1,0,0),t.vertexAttribDivisor(0,1),t.bindVertexArray(null),this.hand=[0,0,0]}place(t,e,o){this.from=t.pts[0],this.to=t.pts[t.pts.length-1],this.wide=e,this.top=this.from[1]-e*.5,this.bottom=this.to[1]+e*.6,this.facing=[o/2,(this.from[1]+this.to[1])/2]}middle(t,e,o){let{from:a,to:r,wide:i,facing:s}=this,n=P(0,.22,t)*Math.pow(1-P(.34,.86,t),1.5),h=5+i*1.25*n,c=(o.D-h)/o.D;t<1&&(e[0]=s[0]+(E(a[0],r[0],t)-s[0])*c,e[1]=s[1]+(E(a[1],r[1],t)-s[1])*c,e[2]=h)}draw(t,e,o,a,r){if(o<=0)return;let{gl:i,hand:s}=this;if(s[2]+=((r?1:0)-s[2])*.08,r&&(s[0]=r.x,s[1]=r.y),this.program.use(e).set({uPass:t,uFrom:this.from,uTo:this.to,uFacing:this.facing,uTime:a,uGrown:o,uWide:this.wide,uHand:s,uFocal:this.wide*1.2}),i.bindVertexArray(this.vao),t===2&&i.disable(i.DEPTH_TEST),i.depthMask(!1),i.drawArraysInstanced(i.TRIANGLE_STRIP,0,(de+1)*2,t===2?ii:_e),t===2){let{from:n,to:h,wide:c}=this,[d,u]=e.uFall,p=n[1]+(h[1]-n[1])*.27;this.patch.use(e).set({uPatch:[n[0]+d*c*1.1,p+u*c*1.1,c*1.5,c*1.25],uShade:.15*Math.min(1,o*2.5)}),i.drawArrays(i.TRIANGLE_STRIP,0,4)}i.enable(i.DEPTH_TEST),i.depthMask(!0)}};var vt=144,ze=24,Tt=260,ri=W+`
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
    float t = float(gl_VertexID >> 1) / float(${ze}), side = float(gl_VertexID & 1) * 2.0 - 1.0;
    strip(at(t - 0.02), at(t), at(t + 0.02), side, 0.5);
    float gone = abs(aString.x) / 3.1416;      // how far round from the top it starts, 0 to 1
    vGrown = t - clamp((uHalf - gone) * 7.0, 0.0, 1.0) * 1.05;
    vFrom = aString.x; vLoud = aLoud;
  }
`,hi=at+`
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
`,$t=class{constructor(t,e){this.gl=t,this.program=new C(t,ri,hi),this.vao=t.createVertexArray(),t.bindVertexArray(this.vao);let o=11,a=this.list=new Float32Array(vt*2);for(let r=0;r<vt;r++)o=o*16807%2147483647,a[r*2]=((r+.5)/vt-.5)*V,a[r*2+1]=o/2147483647;G(t,a),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0),t.vertexAttribDivisor(0,1),this.loud=new Float32Array(vt),this.loudBuf=G(t,this.loud,t.DYNAMIC_DRAW),t.enableVertexAttribArray(1),t.vertexAttribPointer(1,1,t.FLOAT,!1,0,0),t.vertexAttribDivisor(1,1),t.bindVertexArray(null),this.sides=[-1,1].map(()=>new ot(t,Tt,e)),this.turn=2.25,this.on=!1}place(t,e){if(this.on=!!t&&window.innerWidth>1100&&t.getClientRects().length>0,!this.on)return;let o=t.getScreenCTM(),a=e.main.getBoundingClientRect(),r=330*o.d;this.ring=[500*o.a+o.e-a.left,350*o.d+o.f-a.top,r],this.top=this.ring[1]-r,this.bottom=this.ring[1]+r,this.sides.forEach((i,s)=>{i.fill(Tt,0);for(let n=0;n<Tt;n++){let h=n/(Tt-1),c=h*Math.PI*(s?1:-1),d=i.o(n),u=i.at;u[d]=this.ring[0]+Math.sin(c)*r,u[d+1]=this.ring[1]-Math.cos(c)*r,u[d+2]=0,u[d+3]=h*1e3}i.moved(0,Tt-1)})}pluck(t,e){let o=Math.atan2(t-this.ring[0],this.ring[1]-e);for(let a=0;a<vt;a++){let r=Math.sin((this.list[a*2]-o)/2);this.loud[a]=Math.max(this.loud[a],.9*Math.exp(-r*r*420))}}brush(t,e,o,a,r){let{ring:i,turn:s,list:n,loud:h}=this,c=Math.min(1,Math.hypot(o-t,a-e)/24);for(let d=0;d<vt;d++){let u=n[d*2],p=u+s,f=r.seen(i[0]+i[2]*Math.sin(u),i[1]-i[2]*Math.cos(u),0),v=r.seen(i[0]+i[2]*Math.sin(p),i[1]-i[2]*Math.cos(p),-i[2]*ke),m=(y,g)=>(v[0]-f[0])*(g-f[1])-(v[1]-f[1])*(y-f[0]),x=(y,g)=>(o-t)*(g-e)-(a-e)*(y-t);m(t,e)*m(o,a)<0&&x(f[0],f[1])*x(v[0],v[1])<0&&(h[d]=Math.max(h[d],.35+.65*c))}}draw(t,e,o,a){if(e<=.002)return;let{gl:r,ring:i,loud:s}=this,n=Math.exp(-o*2.4);for(let h=0;h<vt;h++)s[h]=s[h]<.01?0:s[h]*n;this.turn=2.25+Math.sin(a*.16)*.4,this.program.use(t).set({uPass:0,uRing:i,uTime:a,uDeep:i[2]*ke,uHalf:e*1.16,uTurn:this.turn,uPale:[.945,.933,.902]}),r.bindVertexArray(this.vao),r.bindBuffer(r.ARRAY_BUFFER,this.loudBuf),r.bufferSubData(r.ARRAY_BUFFER,0,s),r.depthMask(!1),r.drawArraysInstanced(r.TRIANGLE_STRIP,0,(ze+1)*2,vt),r.depthMask(!0);for(let h of this.sides)for(let c of[1,0])h.draw(0,Tt-1,c,t,e>.998?1e9:e*1e3)}},ke=1.5;var jt=0,me=1,pe=2,Zt=3,Dt=4,li=W+`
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
    gl_Position.z += vKind == ${pe} ? 0.0022 : -0.002;                       // lines sit on top of what they are drawn on
    if (min(b1.w, b2.w) < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`,ci=at+`
  uniform vec3 uInk, uPale, uGround;
  uniform float uLine;
  in float vAlong;
  in float vStrong;
  flat in int vKind;
  void main() {
    float far = smoothstep(60.0, -190.0, vHigh), a = cover();
    vec3 rgb = mix(uPale, uGround, far * 0.55);
    if (vKind == ${me}) rgb = uInk;
    if (vKind == ${Dt}) { rgb = uInk; a = smoothstep(0.7, -0.7, (length(vec2(vAlong, vLine.x)) - vLine.y) * uView.w); }
    if (vKind == ${Zt}) a *= smoothstep(0.35, 0.65, abs(fract(vAlong / 8.0) - 0.5) * 2.0) * 0.75;
    if (vKind == ${pe}) {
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
`,ui=W+`
  layout(location = 0) in vec4 aPoint;         // x, y, z and how light the face is
  out float vLight;
  void main() { vLight = aPoint.w; vLine = vec3(0.0); vPage = vec2(0.0); vRun = vec3(0.0); vSide = vec2(0.0); vHigh = aPoint.z; gl_Position = onCanvas(seen(aPoint.xyz)); }
`,fi=`
  uniform vec3 uGround;
  in float vLight;
  out vec4 colour;
  void main() { colour = vec4(uGround + vLight, 1.0); }
`,di=9e3,mi=1400,Ie=4e3,Kt=class{constructor(t,e){this.gl=t,this.max=e,this.n=0,this.at=new Float32Array(e*4),this.how=new Float32Array(e*4),this.vao=t.createVertexArray(),t.bindVertexArray(this.vao),G(t,Vt),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0),this.atBuf=G(t,this.at,t.DYNAMIC_DRAW);for(let o=0;o<4;o++)t.enableVertexAttribArray(1+o),t.vertexAttribPointer(1+o,4,t.FLOAT,!1,16,o*16),t.vertexAttribDivisor(1+o,1);this.howBuf=G(t,this.how,t.DYNAMIC_DRAW);for(let o=0;o<2;o++)t.enableVertexAttribArray(5+o),t.vertexAttribPointer(5+o,4,t.FLOAT,!1,16,16+o*16),t.vertexAttribDivisor(5+o,1);t.bindVertexArray(null)}push(t,e,o,a,r,i,s,n){if(this.n>=this.max)return;let h=this.n++*4,c=this.at,d=this.how;c[h]=t,c[h+1]=e,c[h+2]=o,c[h+3]=a,d[h]=r,d[h+1]=i,d[h+2]=s,d[h+3]=n}again(){let t=(this.n-1)*4,e=this.at;this.push(e[t],e[t+1],e[t+2],e[t+3],0,0,0,0)}draw(){let{gl:t,n:e}=this;e<4||(t.bindBuffer(t.ARRAY_BUFFER,this.atBuf),t.bufferSubData(t.ARRAY_BUFFER,0,this.at,0,e*4),t.bindBuffer(t.ARRAY_BUFFER,this.howBuf),t.bufferSubData(t.ARRAY_BUFFER,0,this.how,0,e*4),t.bindVertexArray(this.vao),t.drawArraysInstanced(t.TRIANGLE_STRIP,0,4,e-3))}},Qt=class{constructor(t){this.gl=t,this.program=new C(t,li,ci),this.filler=new C(t,ui,fi),this.lines=new Kt(t,di),this.tubes=new Kt(t,mi),this.faces=new Float32Array(Ie*4),this.vao=t.createVertexArray(),t.bindVertexArray(this.vao),this.faceBuf=G(t,this.faces,t.DYNAMIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,4,t.FLOAT,!1,0,0),t.bindVertexArray(null),this.m=[1,0,0,0,0,1,0,0,0,0,1,0],this.p=[0,0,0],this.width=.75,this.strong=1}start(t){this.lines.n=this.tubes.n=this.nf=0,this.eye=t,this.strong=1}move(t){this.m=t,this.scale=Math.hypot(t[0],t[4],t[8])}put(t,e,o){let a=this.m,r=this.p;return r[0]=a[0]*t+a[1]*e+a[2]*o+a[3],r[1]=a[4]*t+a[5]*e+a[6]*o+a[7],r[2]=a[8]*t+a[9]*e+a[10]*o+a[11],r}face(t,e){let o=this.faces,a=[],r=t.length/3;if(!(this.nf+(r-2)*3>Ie)){for(let i=0;i<r;i++)a.push(this.put(t[i*3],t[i*3+1],t[i*3+2]).slice());if(e===void 0){let i=a[1].map((u,p)=>u-a[0][p]),s=a[r-1].map((u,p)=>u-a[0][p]),n=i[1]*s[2]-i[2]*s[1],h=i[2]*s[0]-i[0]*s[2],c=i[0]*s[1]-i[1]*s[0],d=(Math.hypot(n,h,c)||1)*(c<0?-1:1);e=.075*Math.max(0,(-.42*n-.62*h+.5*c)/d)}for(let i=1;i<r-1;i++)for(let s of[a[0],a[i],a[i+1]]){let n=this.nf++*4;o[n]=s[0],o[n+1]=s[1],o[n+2]=s[2],o[n+3]=e}}}edge(t,e,o,a,r,i,s=jt){let n=this.lines,h=this.width,c=this.strong,d=this.put(t,e,o).slice(),u=this.put(a,r,i),p=Math.hypot(u[0]-d[0],u[1]-d[1],u[2]-d[2]);n.push(d[0],d[1],d[2],0,h,s,c,0),n.push(d[0],d[1],d[2],0,h,s,c,1),n.push(u[0],u[1],u[2],p,h,s,c,1),n.push(u[0],u[1],u[2],p,h,s,c,0)}outline(t){let e=t.length;for(let o=0;o<e;o+=3){let a=(o+3)%e;this.edge(t[o],t[o+1],t[o+2],t[a],t[a+1],t[a+2])}}curve(t,e=0,o=jt){let a=e?this.tubes:this.lines,r=e?e*this.scale:this.width,i=e?pe:o,s=0,n=null;for(let h=0;h<t.length;h+=3){let c=this.put(t[h],t[h+1],t[h+2]);n&&(s+=Math.hypot(c[0]-n[0],c[1]-n[1],c[2]-n[2])),h||a.push(c[0],c[1],c[2],0,r,i,this.strong,0),a.push(c[0],c[1],c[2],s,r,i,this.strong,1),n=c.slice()}a.again()}circle(t,e,o,a,r,i,{fill:s=!1,line:n=!0,light:h,kind:c=jt,n:d=40}={}){if(n&&this.bow([t,e,o],a,r,i,0,Math.PI,d,c),!s)return;let u=[];for(let p=0;p<24;p++){let f=p/24*V,v=Math.cos(f)*a,m=Math.sin(f)*a;u.push(t+r[0]*v+i[0]*m,e+r[1]*v+i[1]*m,o+r[2]*v+i[2]*m)}this.face(u,h)}bow(t,e,o,a,r,i,s=40,n=jt){let h=this.lines,c=this.strong;s=Math.max(6,Math.ceil(s*i/Math.PI));let d=0,u,p,f;for(let v=-1;v<=s+1;v++){let m=r-i+2*i*v/s,x=Math.cos(m)*e,y=Math.sin(m)*e,g=this.put(t[0]+o[0]*x+a[0]*y,t[1]+o[1]*x+a[1]*y,t[2]+o[2]*x+a[2]*y);v>-1&&(d+=Math.hypot(g[0]-u,g[1]-p,g[2]-f)),u=g[0],p=g[1],f=g[2],h.push(g[0],g[1],g[2],d,this.width,n,c,v>=0&&v<=s?1:0)}}shows(t,e){let o=this.put(...t),a=this.eye,r=this.m,i=0;for(let s=0;s<3;s++)i+=(r[s*4]*e[0]+r[s*4+1]*e[1]+r[s*4+2]*e[2])*(a[s]-o[s]);return i>0}facing(t,e,o,a){let r=this.eye,i=this.m,s=this.put(...t),n=0,h=0;for(let d=0;d<3;d++){let u=r[d]-s[d];n+=(i[d*4]*o[0]+i[d*4+1]*o[1]+i[d*4+2]*o[2])*u,h+=(i[d*4]*a[0]+i[d*4+1]*a[1]+i[d*4+2]*a[2])*u}let c=Math.hypot(n,h)/this.scale/this.scale;return[Math.atan2(h,n),c>e?Math.acos(e/c):0]}bar(t,e,o,a,r,{slant:i=0,rings:s=[],light:n=.02}={}){let[h,c]=this.facing(t,o,a,r),d=Math.hypot(e[0]-t[0],e[1]-t[1],e[2]-t[2]),u=[0,1,2].map(v=>(e[v]-t[v])/d),p=[0,1,2].map(v=>a[v]+u[v]*i);if(i&&this.circle(...t,o,p,r,{fill:!0,light:n,line:!1}),c){let v=(x,y,g)=>[0,1,2].map(w=>x[w]+g[w]*Math.cos(y)*o+r[w]*Math.sin(y)*o),m=[v(t,h-c,p),v(e,h-c,a),v(e,h+c,a),v(t,h+c,p)];this.face(m.flat(),n),this.edge(...m[0],...m[1]),this.edge(...m[2],...m[3]),this.bow(t,o,p,r,h,c),s.forEach(x=>this.bow(x,o,a,r,h,c))}let f=this.shows(e,u);return this.circle(...e,o,a,r,{fill:!0,light:f?void 0:n}),f}dot(t,e,o,a){let r=this.lines,i=this.put(t,e,o),s=a*this.scale,n=this.strong;s<.2||(r.push(i[0]-s,i[1],i[2],-s,s,Dt,n,0),r.push(i[0]-s,i[1],i[2],-s,s,Dt,n,1),r.push(i[0]+s,i[1],i[2],s,s,Dt,n,1),r.push(i[0]+s,i[1],i[2],s,s,Dt,n,0))}draw(t){let{gl:e}=this,o={uPass:0,uPale:[.945,.933,.902],uGround:[.0196,.0196,.0196],uLine:this.width};this.nf&&(this.filler.use(t).set(o),e.bindVertexArray(this.vao),e.bindBuffer(e.ARRAY_BUFFER,this.faceBuf),e.bufferSubData(e.ARRAY_BUFFER,0,this.faces,0,this.nf*4),e.drawArrays(e.TRIANGLES,0,this.nf)),this.program.use(t).set(o),this.tubes.draw(),e.depthMask(!1),this.lines.draw(),e.depthMask(!0)}};function De(l,t,e,o,a,r){let i=Math.max(4,l.total/(e-4)),s=Math.min(e,Math.ceil(l.total/i)+1),n={n:s,step:i,x:new Float32Array(s),y:new Float32Array(s),z:new Float32Array(s),px:new Float32Array(s),py:new Float32Array(s),shown:new Uint8Array(s).fill(1),under:new Uint8Array(s),paper:new Uint8Array(s),free:new Float32Array(s),deep:new Float32Array(s),busy:new Uint8Array(s)},h=Math.min(s,Math.ceil(l.heroEnd/i)),c=t.top,d=l.bands.map((f,v)=>{let m=f.getBoundingClientRect();return{end:l.bandEnd[v],top:m.top+window.scrollY-c,bottom:m.bottom+window.scrollY-c,pale:vi(f),sway:pi[f.id]}});for(let f=0,v=0,m=0;f<s;f++){let x=Math.min(f*i,l.total);for(;v<l.lens.length-2&&l.lens[v+1]<x;)v++;for(;m<d.length-1&&x>d[m].end;)m++;let y=b((x-l.lens[v])/Math.max(1e-6,l.lens[v+1]-l.lens[v]),0,1);n.px[f]=E(l.xs[v],l.xs[v+1],y),n.py[f]=E(l.ys[v],l.ys[v+1],y),n.z[f]=E(l.zs[v],l.zs[v+1],y);let g=d[m],w=f<h;n.under[f]=w?0:1,n.deep[f]=P(0,240,l.heroEnd-x),n.paper[f]=g.pale?1:0;let S=Math.min(n.px[f],t.W-n.px[f])/Math.min(150,t.W*.2);n.free[f]=w?E(.3,1,P(0,1,S)):g.sway===void 0?.55:g.sway}o.forEach(f=>xi(n,f));let u=n.near=yi(n,l,r);if(a){let f=Math.max(0,Math.floor(a.start/i)-wt),v=Math.min(s-1,Math.ceil(a.end/i)+wt);for(let m=f;m<=v;m++)n.under[m]=u[m]=0,m>=f+wt&&m<=v-wt&&(n.free[m]=0)}wi(n);let p=h>0?n.z[h-1]:0;for(let f=0;f<s;f++){let v=f<h?n.z[f]:E(p,3+n.free[f]*(16+9*Math.sin(f*i*.011)),P(0,70,f-h));n.z[f]=u[f]?E(Math.max(2,v),-14,P(0,1,u[f])):v,u[f]&&f<h&&(n.under[f]=1)}ve(n.z,5),ve(n.z,5);for(let f=0;f<s;f++){let v=(t.D-n.z[f])/t.D,m=t.W/2,x=E(t.vh/2,n.py[f]-t.vh*.1,P(0,300,f*i-l.heroEnd));n.x[f]=m+(n.px[f]-m)*v,n.y[f]=x+(n.py[f]-x)*v}return n}var pi={experience:0,projects:.3,capabilities:.14},wt=85;function vi(l){let t=getComputedStyle(l).backgroundColor.match(/[\d.]+/g)||[0,0,0];return t[0]*.3+t[1]*.59+t[2]*.11>128}function xi(l,t){for(let e=Math.max(0,Math.ceil(t.start/l.step));e<=t.end/l.step&&e<l.n;e++)l.shown[e]=0,l.free[e]=0}function yi(l,t,e){let{step:o,n:a}=l,r=200,i={},s=5,n=new Float32Array(a),h=Math.round(28/o),c=e/2;(t.textBoxes||[]).forEach(u=>{for(let p=Math.floor((u[1]-c-4)/r);p<=Math.floor((u[3]+c+4)/r);p++)(i[p]=i[p]||[]).push(u)});let d=(u,p,f)=>Math.hypot(Math.max(u[0]-p,0,p-u[2]),Math.max(u[1]-f,0,f-u[3]))<c;for(let u=0;u<a;u++){let p=i[Math.floor(l.py[u]/r)],f=l.px[u],v=l.py[u];if(p&&p.some(m=>d(m,f,v))&&(l.busy[u]=1),!(!p||!p.some(m=>f>m[0]-s&&f<m[2]+s&&v>m[1]-s&&v<m[3]+s)))for(let m=-h;m<=h;m++)u+m>=0&&u+m<a&&(n[u+m]=Math.max(n[u+m],1-Math.abs(m)/(h+1)))}for(let u=0;u<a;u++)n[u]&&(l.free[u]=0);return n}function wi(l){let{free:t,n:e,step:o}=l,a=170,r=new Float32Array(e),i=0;for(let s=0;s<e;s++)i=t[s]===0||s===0?0:i+o,r[s]=i;i=1e4;for(let s=e-1;s>=0;s--)i=t[s]===0?0:i+o,r[s]=Math.min(r[s],i);ve(t,20);for(let s=0;s<e;s++)t[s]*=P(0,a,r[s])}function ve(l,t){let e=l.length,o=l.slice(),a=0,r=0;for(let i=-t;i<e;i++)i+t<e&&(a+=o[i+t],r++),i-t>0&&(a-=o[i-t-1],r--),i>=0&&(l[i]=a/r)}var Rt=24*Math.PI/180,xe=[.8137,-.5812,216.2],xt=168,Jt={yaw:.36,pitch:-.2},Z=[1,0,0],Y=[0,1,0],He=[0,0,1],J=[-130,-190,103],tt=[130,-190,103],nt=[230,-50,50],rt=[230,190,50],ht=[-230,190,50],lt=[-230,-50,50],Pt=[-80,-50,130],St=[80,-50,130],Ft=[80,190,130],Lt=[-80,190,130],gi=-120,k=l=>[l[0],l[1],gi],st=(...l)=>l.flat(),bi=[st(J,tt,St,Pt),st(lt,J,Pt,Lt,ht),st(Pt,St,Ft,Lt),st(tt,nt,rt,Ft,St),st(J,tt,k(tt),k(J)),st(J,lt,k(lt),k(J)),st(tt,nt,k(nt),k(tt)),st(lt,ht,k(ht),k(lt)),st(nt,rt,k(rt),k(nt)),st(ht,Lt,Ft,rt,k(rt),k(ht)),st(k(J),k(tt),k(nt),k(rt),k(ht),k(lt))],Mi=[[J,tt],[tt,nt],[nt,rt],[rt,Ft],[Ft,Lt],[Lt,ht],[ht,lt],[lt,J],[J,Pt],[tt,St],[Pt,St],[Pt,Lt],[St,Ft],...[J,tt,nt,rt,ht,lt].map(l=>[l,k(l)]),...[J,tt,nt,rt,ht,lt].map((l,t,e)=>[k(l),k(e[(t+1)%6])])].map(l=>l.flat()),Ai=[-196,189,196,189,178,262,112,356,68,356,-178,262],Ne=[{x:0,y:250,r:56,hub:16},{x:-150,y:230,r:34,hub:10},{x:150,y:230,r:34,hub:10},{x:90,y:330,r:22,hub:6}],ye=(l,t,e,o,a=18)=>{let r=[];for(let i=0;i<=a;i++){let s=i/a,n=1-s;for(let h=0;h<3;h++)r.push(n*n*n*l[h]+3*n*n*s*t[h]+3*n*s*s*e[h]+s*s*s*o[h])}return r},Ei=[ye([-226,10,-10],[-290,10,-10],[-300,60,30],[-342,60,50]),ye([-226,50,-40],[-280,50,-40],[-288,90,10],[-342,92,40]),ye([-226,90,-70],[-270,90,-70],[-276,120,-20],[-342,122,24])],te={case:{away:[0,0,0],from:0,to:.01},intake:{away:[0,-170,-20],from:.34,to:.74},fan:{away:[0,-250,120],from:.42,to:.84},hoses:{away:[-190,10,40],from:.36,to:.76},gauge:{away:[190,30,90],from:.5,to:.88}};[-1,1].forEach(l=>[0,1,2,3].forEach(t=>{te["cyl"+l+t]={away:[l*Math.sin(Rt)*230,-Math.cos(Rt)*230,0],from:.1+t*.05+(l>0?.03:0),to:.5+t*.05}}));Ne.forEach((l,t)=>{te["pulley"+t]={away:[l.x*.3,20,230+t*30],from:.2+t*.04,to:.58+t*.04}});var Ti=[["fan",32,-382,30],["hoses",-334,60,50],["cyl10",214,-176,60],["gauge",306,84,62],["pulley3",104,348,xt]],ee=class{constructor(t){this.labels=t,this.yaw=Jt.yaw,this.pitch=Jt.pitch,this.vyaw=this.vpitch=0,this.held=!1,this.idle=0,this.run=0,this.turned=0,this.built=0,this.time=0,this.body=new Array(12).fill(0),this.m=new Array(12).fill(0),this.on=!1}place(t,e){this.box=t,this.k=t.w/760,this.cx=t.x+t.w/2,this.cy=t.y+t.h/2,this.top=t.y-200,this.bottom=t.y+t.h+120,this.ends=this.labels.map(o=>{if(!o.getClientRects().length)return null;let a=o.getBoundingClientRect();return{l:a.left-e.left,r:a.right-e.left,t:a.top-e.top,b:a.bottom-e.top}})}grab(t,e){this.vyaw=t,this.vpitch=e,this.turn(t,e),this.idle=0}turn(t,e){this.yaw=b(this.yaw+t,-1.35,1.35),this.pitch=b(this.pitch+e,-.85,.5)}update(t,e,o,a,r){if(!this.held){this.turn(this.vyaw,this.vpitch),this.vyaw*=Math.exp(-t*4),this.vpitch*=Math.exp(-t*4),this.idle+=t;let y=P(1.6,4,this.idle)*(1-Math.exp(-t*1.4));this.yaw+=(Jt.yaw-this.yaw)*y,this.pitch+=(Jt.pitch-this.pitch)*y}let i=a>.995?1:0;this.run+=(i-this.run)*(1-Math.exp(-t*(i?1.3:5))),this.turned+=t*this.run,this.built=o,this.time=e;let{run:s,k:n,body:h}=this,c=1-o,d=this.yaw-r.x*.12+Math.sin(e*.35)*.045+c*.7,u=this.pitch+r.y*.08-c*.14,p=Math.cos(d),f=Math.sin(d),v=Math.cos(u),m=Math.sin(u),x=[p,0,f,m*f,v,-m*p,-v*f,m,v*p];for(let y=0;y<3;y++)for(let g=0;g<3;g++)h[y*4+g]=x[y*3+g]*n;h[3]=this.cx+Math.sin(e*61)*.45*s,h[7]=this.cy+Math.sin(e*47)*.7*s,h[11]=0}part(t,e){let o=te[e],a=1-Se((this.built-o.from)/Math.max(.001,o.to-o.from)),{body:r,m:i}=this;for(let s=0;s<12;s++)i[s]=r[s];for(let s=0;s<3;s++)i[s*4+3]+=(r[s*4]*o.away[0]+r[s*4+1]*o.away[1]+r[s*4+2]*o.away[2])*a;return t.move(i),t.strong=1,a}guide(t,e,o,a,r,i){if(o<.03)return;let s=te[e].away;t.strong=Math.min(1,o*3)*.6,t.edge(a,r,i,a-s[0]*o,r-s[1]*o,i-s[2]*o,Zt),t.strong=1}draw(t){let e=this.turned,o;this.part(t,"case"),bi.forEach(i=>t.face(i)),Mi.forEach(i=>t.edge(...i)),Pi(t,Ai,58,74);for(let i of[-1,1]){let s=[.8825,0,-.4706*i];for(let n of[-30,170])t.circle(i*210,n,61.5,5,s,Y,{n:14});for(let n=-90;n<=20;n+=22)t.edge(i*230.5,-20,n,i*230.5,160,n)}t.circle(0,70,130.5,44,Z,Y,{n:48}),t.circle(0,70,130.5,37,Z,Y,{n:44});for(let i of[-1,1])for(let s=0;s<4;s++){let n="cyl"+i+s,h=[i*Math.sin(Rt),-Math.cos(Rt),0],c=[Math.cos(Rt),i*Math.sin(Rt),0],d=(s%2?33:-39)*-i,u=s<2?40:-50,p=(S,T=0)=>[i*150+c[0]*(d+T)+h[0]*S,-120+c[1]*(d+T)+h[1]*S];o=this.part(t,n);let f=p(0),v=[xe[0]*i,xe[1]],m=v[0]*h[0]+v[1]*h[1],x=(xe[2]-v[0]*f[0]-v[1]*f[1])/m+1.5,y=-(v[0]*c[0]+v[1]*c[1])/m,g=p(x),w=p(140);if(t.bar([...g,u],[...w,u],31,c,He,{slant:y,rings:[128,100,92,84].map(S=>[...p(S),u])})&&t.circle(...p(140.5),u,11,c,He,{n:18}),s<2){let S=p(x+27);t.circle(...S,u+32,12,c,h,{fill:!0,light:.02,n:24}),t.circle(...S,u+32.5,6.5,c,h,{n:18})}this.guide(t,n,o,...g,u)}o=this.part(t,"intake"),qe(t,-22,-212,-40,22,-190,40),qe(t,-50,-290,-75,50,-210,75);for(let i of[-270,-250,-230]){t.edge(-35,i,75.5,35,i,75.5);for(let s of[-1,1])t.edge(s*50.5,i,-60,s*50.5,i,60)}this.guide(t,"intake",o,0,-190,0),o=this.part(t,"fan"),t.curve([0,-350,0,0,-290,0],7),Si(t,0,-350,-24,30,27,44),t.circle(0,-350,8,27,Z,Y,{fill:!0});for(let i=0;i<8;i++){let s=i/8*V+e*11,n=Math.cos(s),h=Math.sin(s);t.edge(n*5,-350+h*5,14,n*25,-350+h*25,14)}t.dot(0,-350,16,5),this.guide(t,"fan",o,0,-306,0),this.part(t,"hoses"),Ei.forEach((i,s)=>{t.curve(i,9);let n=i.length/3-1,[h,c,d]=[i[n*3],i[n*3+1],i[n*3+2]];t.circle(h,c,d,9,[.25,0,.97],Y,{fill:!0,n:20});for(let u=0;u<3;u++){let p=(1-(u/3+s*.13+e*.34+this.time*.04)%1)*n,f=Math.min(n-1,p|0),v=p-f,m=x=>E(i[f*3+x],i[f*3+3+x],v);t.dot(m(0),m(1),m(2)+9.5,4.2*P(0,.8,p)*P(n,n-.8,p))}}),o=this.part(t,"gauge"),t.curve([228,60,10,280,60,36],7),t.bar([280,60,40],[280,60,62],40,Z,Y),t.circle(280,60,62.5,34,Z,Y,{n:44});for(let i=0;i<=8;i++){let s=Math.PI*(.8+i/8*1.4),n=Math.cos(s),h=Math.sin(s),c=i%4?28:24;t.edge(280+n*c,60+h*c,63,280+n*32,60+h*32,63)}let a=Math.PI*(.8+1.4*(.12+this.run*(.52+.04*Math.sin(this.time*7.3)+.02*Math.sin(this.time*17))));t.width*=1.5,t.edge(280-Math.cos(a)*6,60-Math.sin(a)*6,66,280+Math.cos(a)*27,60+Math.sin(a)*27,66,me),t.width/=1.5,this.guide(t,"gauge",o,240,60,30),Ne.forEach((i,s)=>{o=this.part(t,"pulley"+s);let n=i.r-2.6,h=e*340/i.r;t.curve([i.x,i.y,74,i.x,i.y,xt-11],5),t.bar([i.x,i.y,xt-11],[i.x,i.y,xt+11],n,Z,Y),t.circle(i.x,i.y,xt+11.5,i.hub,Z,Y,{n:24});let c=i.r>40?5:3,d=(n+i.hub)/2;for(let u=0;u<c;u++){let p=h+u/c*V;t.circle(i.x+Math.cos(p)*d,i.y+Math.sin(p)*d,xt+11.5,(n-i.hub)*.2,Z,Y,{n:14})}this.guide(t,"pulley"+s,o,i.x,i.y,xt-11)});let r=P(.94,1,this.built);r>0&&Ti.forEach(([i,s,n,h],c)=>{let d=this.ends[c];if(!d)return;this.part(t,i);let u=t.put(s,n,h).slice();t.strong=r,t.move(Ri),t.dot(u[0],u[1],u[2],2.6),t.edge(b(u[0],d.l+8,d.r-8),b(u[1],d.t,d.b),0,u[0],u[1],u[2],Zt)})}belt(t,e,o,a){let{body:r,box:i,k:s,i0:n,i1:h}=this,c=t.at,d=(u,p)=>{let f=(e.px[u]-i.x)/s-380,v=(e.py[u]-i.y)/s-410;for(let m=0;m<3;m++)p[m]=r[m*4]*f+r[m*4+1]*v+r[m*4+2]*xt+r[m*4+3];return p};for(let u=Math.max(o,n);u<=Math.min(a,h);u++){let p=t.o(u),f=d(u,Be);c[p]=f[0],c[p+1]=f[1],c[p+2]=f[2]}for(let[u,p]of[[n,-1],[h,1]]){let f=d(u,Be),v=[f[0]-e.x[u],f[1]-e.y[u],f[2]-e.z[u]];for(let m=1;m<wt;m++){let x=u+p*m,y=1-P(0,wt,m);if(x<o||x>a)continue;let g=t.o(x);for(let w=0;w<3;w++)c[g+w]+=v[w]*y}}}},Ri=[1,0,0,0,0,1,0,0,0,0,1,0],Be=[0,0,0];function qe(l,t,e,o,a,r,i){let s=n=>[n&1?a:t,n&2?r:e,n&4?i:o];[[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]].forEach(n=>l.face(n.flatMap(s))),[[0,1],[1,3],[3,2],[2,0],[4,5],[5,7],[7,6],[6,4],[0,4],[1,5],[2,6],[3,7]].forEach(([n,h])=>l.edge(...s(n),...s(h)))}function Pi(l,t,e,o){let a=t.length/2,r=n=>Array.from({length:a},(h,c)=>[t[c*2],t[c*2+1],n]),i=r(e),s=r(o);l.face(s.flat()),l.outline(s.flat()),l.outline(i.flat());for(let n=0;n<a;n++){let h=(n+1)%a;l.face([...i[n],...i[h],...s[h],...s[n]]),l.edge(...i[n],...s[n])}}function Si(l,t,e,o,a,r,i){let s=(c,d,u)=>[t+Math.cos(d)*c,e+Math.sin(d)*c,u],[n,h]=l.facing([t,e,a],i,Z,Y);for(let c=0;c<20;c++){let d=c/20*V,u=(c+1)/20*V;l.face([...s(r,d,a),...s(i,d,a),...s(i,u,a),...s(r,u,a)]),l.face([...s(i,d,o),...s(i,d,a),...s(i,u,a),...s(i,u,o)],.02)}if(l.circle(t,e,a,r,Z,Y),l.circle(t,e,a,i,Z,Y,{n:48}),h){l.bow([t,e,o],i,Z,Y,n,h,48);for(let c of[n-h,n+h])l.edge(...s(i,c,o),...s(i,c,a))}}var Fi=11,gt=1500,Li=.4,ie=class{constructor(t,e){this.line=new ot(t,gt,e),this.a=[0,0],this.b=[0,0],this.ox=this.oy=this.k=0,this.mx=this.my=this.vx=this.vy=0,this.on=!1}place(t,e){let o=t.pts[0],a=t.pts[t.pts.length-1];this.a=o,this.b=a,this.ex=e.W/2,this.ey=e.H-e.vh/2,this.D=e.D,this.R=Math.abs(a[1]-o[1])*.1,this.top=o[1]-40,this.bottom=a[1]+260,this.line.fill(gt,1)}pull(t,e,o){this.ox=t,this.oy=e,this.k=o}update(t,e){let{a:o,b:a,R:r,ox:i,oy:s,k:n}=this,h=a[0]+i,c=a[1]+s,d=this.line.at,u=Math.max(1,Math.ceil(t/.008)),p=t/u;for(let y=0;y<u;y++)this.vx+=((i*.5-this.mx)*150-this.vx*4.2)*p,this.vy+=((s*.5-this.my)*190-this.vy*4.6)*p,this.mx+=this.vx*p,this.my+=this.vy*p;let f=(this.mx-i*.5)*(1-n*.6)+Math.sin(e*.8)*2.2*(1-n),v=(this.my-s*.5)*(1-n*.6),m=r*Math.pow(1-n,.75)+.4,x=3;for(let y=0;y<gt;y++){let g=y/(gt-1),w=b((g-.07)/.86,0,1),S=4*g*(1-g),T=m*P(0,.09,w)*P(1,.91,w),A=w*Fi*V+Math.PI/2,B=this.line.o(y),Q=E(o[0],h,g)+f*S,ut=E(o[1],c,g)+v*S,ft=(x+T)/this.D;d[B]=Q-(Q-this.ex)*ft+Math.cos(A)*T,d[B+1]=ut-(ut-this.ey)*ft+Math.sin(A)*T*Li*(1-n),d[B+2]=x+T+Math.sin(A)*T,d[B+3]=g*1e3}this.line.moved(0,gt-1)}end(t){return this.line.point(t*1e3,1e3/(gt-1),[0,0,0])}draw(t,e,o){o>.001&&this.line.draw(0,gt-1,t,e,o>.998?1e9:o*1e3)}};var dt=3,oe=class{build(t){this.g=t;let e=this.m=Math.ceil(t.n/dt)+1,o=this.born;["ox","oy","oz","vx","vy","vz"].forEach(a=>{this[a]=new Float32Array(e)}),this.free=new Float32Array(e).map((a,r)=>t.free[Math.min(t.n-1,r*dt)]),this.born=new Float32Array(e).fill(-1),o&&this.born.set(o.subarray(0,e)),this.live=0,this.tip=0,this.from=0}passed(t,e,o){let{born:a,g:r,m:i}=this,s=Math.min(i,Math.floor(t/(r.step*dt)));if(this.from=o,o>0){let n=Math.ceil(o/(r.step*dt));for(let h=0;h<i;h++)h<n||h>=s?a[h]=-1:a[h]<0&&(a[h]=e);this.tip=t,this.old=!0;return}for(let n=s-1;n>=0&&a[n]<0;n--)a[n]=this.old?e:e-99;for(let n=s;n<i&&a[n]>=0;n++)a[n]=-1;this.tip=t,this.old=!0}step(t,e,o,a,r){let{ox:i,oy:s,oz:n,vx:h,vy:c,vz:d,free:u,g:p}=this,f=dt*p.step,v=760*760/(f*f),m=Math.max(1,Math.ceil(t/.008)),x=t/m,y=70;e=Math.max(1,Math.floor(e/dt)),o=Math.min(this.m-2,Math.ceil(o/dt)),this.live=0;for(let g=0;g<m;g++){for(let w=e;w<=o;w++){if(u[w]<.01){i[w]=s[w]=n[w]=h[w]=c[w]=d[w]=0;continue}let S=v*(i[w-1]-2*i[w]+i[w+1])-30*i[w]-2.2*h[w],T=v*(s[w-1]-2*s[w]+s[w+1])-30*s[w]-2.2*c[w],A=v*(n[w-1]-2*n[w]+n[w+1])-30*n[w]-2.2*d[w];if(a){let B=Math.min(p.n-1,w*dt),Q=r.seen(p.x[B]+i[w],p.y[B]+s[w],p.z[B]),ut=Q[0]-a.x,ft=Q[1]-a.y,Ct=Math.hypot(ut,ft);if(Ct<y){let he=(1-Ct/y)*u[w];S+=(a.vx*15+ut/(Ct+6)*2600)*he,T+=(a.vy*15+ft/(Ct+6)*2600)*he,A-=Math.hypot(a.vx,a.vy)*9*he}}h[w]=b(h[w]+S*x,-1600,1600),c[w]=b(c[w]+T*x,-1600,1600),d[w]=b(d[w]+A*x,-1600,1600)}for(let w=e;w<=o;w++)i[w]=b(i[w]+h[w]*x,-80,80),s[w]=b(s[w]+c[w]*x,-80,80),n[w]=b(n[w]+d[w]*x,-90,90)}for(let g=e;g<=o;g++)this.live=Math.max(this.live,Math.abs(h[g])+Math.abs(c[g])+Math.abs(d[g]))}write(t,e,o,a){let{ox:r,oy:i,oz:s,free:n,born:h,g:c}=this,d=t.at,u=m=>{let x=(a-h[m])/.26;return h[m]<0||x>14?0:x*Math.exp(1-x)*n[m]},p=-1,f=0,v=0;for(let m=e;m<=o;m++){let x=m/dt,y=Math.min(this.m-2,x|0),g=x-y,w=t.o(m),S=m*c.step,T=E(n[y],n[y+1],g),A=E(r[y],r[y+1],g),B=E(i[y],i[y+1],g),Q=E(s[y],s[y+1],g);if(T>.01){y!==p&&(p=y,f=u(y),v=u(y+1));let ut=E(f,v,g)*P(0,150,this.tip-S)*P(0,220,S-this.from),ft=T*3.2;A+=Math.sin(S*.017+1.3)*16*ut+Math.sin(a*.62+S*.006)*ft,B+=(Math.sin(S*.0135)+.35*Math.sin(S*.029+4))*20*ut+Math.sin(a*.5+S*.0085+1.3)*ft,Q+=Math.sin(S*.012+2.1)*70*ut+Math.sin(a*.44+S*.0075)*ft*3.4}Q<0&&c.z[m]>1.5&&(Q=E(Math.max(1.5-c.z[m],Q),Q,c.deep[m])),d[w]=c.x[m]+A,d[w+1]=c.y[m]+B,d[w+2]=c.z[m]+Q}}};var Ge=document.documentElement,yt=document.querySelector("main"),bt=window.portfolioThread,Te=window.matchMedia("(hover: none)").matches,_i=window.matchMedia("(prefers-reduced-motion: reduce)").matches,Ht=l=>document.getElementById(l),M,q,D,R,zt,mt,ct,Bt,z,X,_=null,F=null,kt=new oe,pt=0,Re=0,j=0,be=0,Me=0,et=!1,K=0,se=0,ne=null,Ae="";function ki(l){let t=Math.round;return[l.total,l.heroEnd,yt.clientWidth,yt.scrollHeight,window.innerHeight].map(t).join()+l.figs.map(e=>e.id+[e.start,e.end,e.pts[0][0],e.pts[0][1]].map(t)).join(";")+(l.textBoxes||[]).map(e=>e.map(t).join()).join(";")}function zi(l){let t=ki(l);if(_=l,t===Ae)return;Ae=t,M.layout();let{figSpin:e,engine:o,coil:a}=_.figById,r=(_.gaps||[]).slice(),i=yt.getBoundingClientRect();if(zt.draw(["heroL1","heroL2"].map(Ht),i,bt.ascentOf,M.dpr),mt.on=!!e,e&&(mt.place(e,b(M.W*.104,90,190),M.W),r.push({start:e.start+7,end:E(e.start,e.end,Yt)})),ct.place(document.querySelector(".skillmap__lines"),M),X.on=!!a,z.on=!!o,a&&(X.place(a,M),r.push({start:a.start+7,end:_.total+99})),F=De(_,M,q.max,r,o,I.slim*1.8),o){let s=Ht("engine").getBoundingClientRect();z.place({x:s.left-i.left,y:s.top-i.top,w:s.width,h:s.height},i),z.i0=Math.ceil(o.start/F.step),z.i1=Math.floor(o.end/F.step)}q.plan(F),kt.build(F),D.place([F.x[0],F.y[0],F.z[0]],I.kite,I.radius),R.place(I.yoyo,Ht("heroL1")),N()}var H={x:0,y:0,vx:0,vy:0,seen:-1e9};function Ii(){Te||window.addEventListener("pointermove",l=>{let t=performance.now(),e=Math.max(8,t-H.seen)/1e3;e<.2&&(H.vx=E(H.vx,(l.clientX-H.x)/e,.5),H.vy=E(H.vy,(l.clientY-H.y)/e,.5)),H.x=l.clientX,H.y=l.clientY,H.seen=t,M.look.tx=(l.clientX/window.innerWidth-.5)*2,M.look.ty=(l.clientY/window.innerHeight-.5)*2,N()},{passive:!0})}function Di(l){let t=0,e=0;l.setAttribute("data-cursor","Drag"),l.addEventListener("pointerdown",a=>{a.button||(z.held=!0,z.vyaw=z.vpitch=0,t=a.clientX,e=a.clientY,l.setPointerCapture(a.pointerId),l.classList.add("is-held"))}),l.addEventListener("pointermove",a=>{z.held&&(z.grab((a.clientX-t)*.008,a.pointerType==="touch"?0:(a.clientY-e)*.006),t=a.clientX,e=a.clientY)});let o=()=>{z.held=!1,l.classList.remove("is-held")};l.addEventListener("pointerup",o),l.addEventListener("pointercancel",o)}var qt={};function Hi(){let l=s=>{let n=document.createElement("div");return n.className="toy",n.setAttribute("aria-hidden","true"),n.setAttribute("data-cursor",s),yt.append(n),n},t=qt.kite=l("Pull"),e=qt.yoyo=l("Toss"),o=0,a=0,r=s=>[s.clientX-M.left,s.clientY+window.scrollY-M.top];t.addEventListener("pointerdown",s=>{if(s.button||!et)return;let n=r(s),h=M.seen(...D.at);o=h[0]-n[0],a=h[1]-n[1],D.held=[n[0]+o,n[1]+a],t.setPointerCapture(s.pointerId),t.classList.add("is-held"),N()}),t.addEventListener("pointermove",s=>{if(!D.held)return;let n=r(s);D.held=[n[0]+o,n[1]+a],N()});let i=()=>{D.held=null,t.classList.remove("is-held"),N()};t.addEventListener("pointerup",i),t.addEventListener("pointercancel",i),e.addEventListener("pointerenter",s=>{s.pointerType!=="touch"&&et&&(R.toss(44),N())}),e.addEventListener("click",()=>{et&&(R.toss(I.toss),N())})}function Bi(){let l=(t,e,o,a)=>{let r=M.seen(...e),i=Math.max(0,r[0]-o),s=Math.floor(Math.min(M.W,r[0]+o)-i),n=a&&s>0;t.style.display=n?"":"none",n&&(t.style.width=s+"px",t.style.height=Math.round(o*2)+"px",t.style.transform=`translate(${i.toFixed(1)}px,${(r[1]-o).toFixed(1)}px)`)};l(qt.kite,D.at,I.kite*.74,et),l(qt.yoyo,R.at,I.yoyo*1.3,et&&pt<=_.heroEnd+1)}function qi(){document.querySelectorAll(".skill").forEach(l=>l.addEventListener("pointerenter",()=>{if(!ct.on)return;let t=(l.querySelector(".skill__dot")||l).getBoundingClientRect(),e=yt.getBoundingClientRect();ct.pluck(t.left+t.width/2-e.left,t.top+t.height/2-e.top),N()}))}var N=()=>{Me=12},Ce=-1,we=0,_t={x:0,y:0,on:!1},U={uFocus:[.006,.006],uInk:[1,.231,.071],uName:0},re=l=>b((pt-l.start)/Math.max(1,l.end-l.start),0,1);function We(l){let t=b((l-be)/1e3,.001,.05);if(be=l,j+=t,ne&&(zi(ne),ne=null),!_||!F)return!1;let e=window.scrollY,o=M.look,a=1-Math.exp(-t*5);e!==Ce&&(Ce=e,N()),o.x+=(o.tx-o.x)*a,o.y+=(o.ty-o.y)*a,(Math.abs(o.tx-o.x)+Math.abs(o.ty-o.y)>.002||kt.live>.6)&&N();let r=e-M.top-80,i=r+M.vh+160,s=Math.min(F.n-1,Math.ceil(((et?pt:_.heroEnd)+Math.max(0,R.aside))/F.step)+1),n=-1,h=-1,c=!1;for(let A=0;A<=s;A+=8)F.py[A]>r&&F.py[A]<i&&(n<0&&(n=A),h=A,c=c||F.free[A]>.05);let d=A=>A.on&&A.top<i&&A.bottom>r,u=d(mt),p=d(ct),f=d(z),v=d(X);if((c||u||p||f||v)&&N(),Me<=0)return!1;Me--,M.aim(e);let m=Ni(t),x=et?pt:_.heroEnd,y=!Te&&performance.now()-H.seen<400,g={x:H.x-M.left,y:H.y+e-M.top,vx:H.vx,vy:H.vy};if(v&&X.update(t,j),n>=0&&(n=Math.max(0,n-8),h=Math.min(s,h+8),kt.passed(x,j,K),kt.step(t,n,h,y?g:null,M),H.vx*=Math.exp(-t*9),H.vy*=Math.exp(-t*9),kt.write(q,n,h,j),et?e<M.vh*1.3&&D.update(t,j,y?g:null,M):Ci(t),D.hold(q,F,n,h,K),Ui(t,x,m,n,h,y?g:null),e<M.vh*1.3&&Bi()),f){let A=z.box.y+M.top-M.vh*.92,B=b((e-A)/(M.vh*.66),0,1);z.update(t,j,B,re(_.figById.engine),o),n>=0&&z.belt(q,F,n,h),z.wrap.classList.toggle("is-built",B>.97)}n>=0&&q.moved(n,h),p&&y&&_t.on&&ct.brush(_t.x,_t.y,g.x,g.y,M),_t.x=g.x,_t.y=g.y,_t.on=y,we+=((f?120*z.k:0)-we)*a,M.clear(),zt.bind(),Object.assign(U,{uEye:M.eye,uView:M.view,uFall:[.26-o.x*.2,.44-o.y*.18],uRadius:I.radius,uDrawn:R.tip,uShade:.62,uNameBox:zt.box,uFocal:we});let w=u?Math.min(1,re(_.figById.figSpin)*1.06):0,S=v?re(_.figById.coil):0,{gl:T}=M;return T.blendEquation(T.MAX),u&&mt.draw(2,U,w,j,g),v&&X.draw(2,U,S),n>=0&&(q.draw(n,h,2,U,R.tip,K),D.draw(2,U),R.draw(2,U)),T.blendEquation(T.FUNC_ADD),f&&(Bt.start(M.eye),z.draw(Bt),Bt.draw(U)),n>=0&&(D.draw(0,U),R.draw(0,U),q.draw(n,h,1,U,R.tip,K),q.draw(n,h,0,U,R.tip,K)),v&&(X.draw(1,U,S),X.draw(0,U,S)),u&&mt.draw(0,U,w,j,g),p&&ct.draw(U,Re,t,j),!0}function Ni(l){if(et)return se+=l,se-l<.35&&se>=.35&&R.toss(62),0;let t=b(pt/Math.max(1,_.heroEnd),0,1),e=K||_.heroEnd;return pt>=_.heroEnd-1?(et=!0,K=se=0,D.v=D.v.map(o=>o*.5),R.grown=1,e):(K=_.heroEnd*(1-E(t,P(0,1,t),.8)),R.grown=b(t/.1,0,1),R.grown=1+2.2*Math.pow(R.grown-1,3)+1.2*Math.pow(R.grown-1,2),e-K)}function Ci(l){let t=I.kite*Le,e=(M.D-D.home[2])/M.D,o=[M.W/2+(D.home[0]-M.W/2)/e,M.vh/2+(D.home[1]-M.vh/2)/e],a=p=>{let f=b(Math.round(p/F.step),0,F.n-1),v=b(-p/t,0,1);return[E(F.px[f],o[0],v),E(F.py[f],o[1],v)]},r=a(K),[i,s]=a(K-t),n=i-r[0],h=s-r[1],c=Math.hypot(n,h)||1,d=zt.lines[0],u=K<t*1.6?null:!!d&&s>d[1]-30&&s<d[3]+10&&i>d[0]-10&&i<d[2]+90;D.fly(l,j,i,s,[n/c,h/c],u,P(.02,.2,pt/_.heroEnd),M)}var Ue=0,ae=0;function Ui(l,t,e,o,a,r){let{figSpin:i,coil:s}=_.figById,n=(_.gaps||[])[0],h=t-Ue;Ue=t,ae=Math.abs(h)>.4?0:ae+l;let c=y=>y&&t>y.start-40&&t<y.end+40,d=t<_.heroEnd+60||c(i)||c(s);R.size+=((d?I.yoyo:I.slim)-R.size)*(1-Math.exp(-l*7));let u=ae>.35&&et?Vi(t):0,p=R.climb-R.aside,f=R.reach(l,t,u),v=b(h,-400,400)+Math.abs(R.climb-R.aside-p)+e;if(R.paper=F.paper[Math.min(F.n-1,Math.round(f/F.step))],R.wound=.72-.42*f/_.total,(ae<.5||R.restless||Math.abs(R.aside-u)>.4)&&N(),n&&ct.on&&t>n.start&&t<n.end){R.round(l,j,ct.ring,Re,v);return}if(s&&X.on&&t>s.start+7){let y=X.end(re(s));R.hang(l,j,y,[y[0]-X.a[0],y[1]-X.a[1]+200],v,null,!0);return}let m=[0,0,0],x=[0,0,0];q.point(f,F.step,m),q.point(Math.max(0,f-34),F.step,x),i&&mt.on&&f>i.start&&mt.middle(b((f-i.start)/(i.end-i.start),0,1),m,M),R.hang(l,j,m,[m[0]-x[0],m[1]-x[1]],v,r,!1),R.hold(q,F,o,a)}function Vi(l){let{busy:t,shown:e,py:o,n:a,step:r}=F,i=Math.round(l/r),s=window.scrollY-M.top+110,n=s+M.vh-190;if(i>=a||!t[i]||!e[i])return 0;let h=c=>c>_.heroEnd/r&&c<a&&!t[c]&&e[c]&&o[c]>s&&o[c]<n;for(let c=1;c*r<520;c++){if(h(i-c))return-c*r;if(h(i+c))return c*r}return 0}var $={n:0,sum:0,level:0},Ee=/[?&]3d\b/.test(location.search);function Gi(l){if(l>250)return;if($.n++,$.sum+=l,$.n>20&&$.sum/$.n>90&&!Ee){Nt();return}if($.n<70)return;let t=$.sum/$.n;if($.n=$.sum=0,!(t<27)){if($.level++,$.level===1)M.sharp=1.25;else if($.level===2)M.sharp=1;else if(t>50&&!Ee){Nt();return}M.layout()}}var Pe=!1,ge=0;function Oe(l){if(!Pe)return;let t;try{t=We(l)}catch(e){console.error(e),Nt();return}t&&ge&&Gi(l-ge),ge=l,requestAnimationFrame(Oe)}function Nt(){Pe=!1,Ge.classList.remove("has-stage"),M.canvas.remove(),Object.values(qt).forEach(l=>l.remove()),bt.detach()}var I={};function Ve(){let l=yt.clientWidth;I.radius=b(l*78e-5,.95,1.35);let t=l>1080;I.kite=t?b(l*.102,110,165):b(l*.13,62,112),I.yoyo=t?b(l*.0264,28,42):b(l*.036,21,34),I.toss=I.yoyo*2.6,I.slim=l>740?I.yoyo:12}function Wi(){if(!bt||!yt||!Ht("heroL1")||_i){bt&&bt.skip();return}let l=/[?&]still\b/.test(location.search);try{M=new Ut(yt,{touch:Te,anyway:Ee||l});let e=M.gl;q=new ot(e,9e3),D=new Gt(e,q),R=new Wt(e),zt=new Ot(e),mt=new Xt(e),ct=new $t(e,q),X=new ie(e,q),Bt=new Qt(e)}catch{bt.skip();return}let t=document.querySelector(".engine-wrap");if(z=new ee(Array.from(t.querySelectorAll(".ecall"))),z.wrap=t,Ve(),Ht("thread").after(M.canvas),Ge.classList.add("has-stage"),Ii(),Di(t),qi(),Hi(),window.addEventListener("resize",()=>{Ve(),Ae=""}),M.canvas.addEventListener("webglcontextlost",Nt),bt.attach({plan(e){ne=e,N()},drawn(e){pt=e,N()},half(e){Re=e,N()},pull(e,o,a){X.pull(e,o,a),N()}}),l){window.stage3d={stage:M,thread:q,kite:D,yoyo:R,fibres:mt,strings:ct,pen:Bt,engine:z,coil:X,name:zt,motion:kt,ptr:H,frame:We,wake:N,stop:Nt,shared:U,size:I,get geo(){return F},get T(){return _},setDrawn(e){pt=e},reopen(){et=!1,K=0}};return}Pe=!0,requestAnimationFrame(e=>{be=e,Oe(e)})}Wi();
