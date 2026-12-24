var W=Math.PI*2,M=(h,t,e)=>Math.min(e,Math.max(t,h)),E=(h,t,e)=>h+(t-h)*e,S=(h,t,e)=>{let o=M((e-h)/(t-h),0,1);return o*o*(3-2*o)},fe=h=>(h=M(h,0,1),h<.5?4*h*h*h:1-Math.pow(-2*h+2,3)/2);var It=class{constructor(t,{touch:e,anyway:o}){this.main=t,this.touch=e;let s=this.canvas=document.createElement("canvas");s.className="stage3d",s.setAttribute("aria-hidden","true");let n=this.gl=s.getContext("webgl2",{alpha:!0,antialias:!1,depth:!0,stencil:!1,premultipliedAlpha:!0,powerPreference:"high-performance",failIfMajorPerformanceCaveat:!o});if(!n)throw new Error("no WebGL 2 here");n.enable(n.BLEND),n.blendFunc(n.ONE,n.ONE_MINUS_SRC_ALPHA),n.enable(n.DEPTH_TEST),n.depthFunc(n.LEQUAL),n.clearColor(0,0,0,0),this.look={x:0,y:0,tx:0,ty:0},this.eye=[0,0,1e3],this.view=[1,1,0,1],this.sharp=2}layout(){let t=this.main.getBoundingClientRect();this.top=t.top+window.scrollY,this.left=t.left+window.scrollX,this.W=this.main.clientWidth,this.H=this.main.scrollHeight,this.vh=this.touch&&this.lastW===this.W?Math.max(this.vh,window.innerHeight):window.innerHeight,this.lastW=this.W,this.D=Math.max(1e3,this.vh*1.3);let e=this.over=Math.round(this.vh*(this.touch?.3:.08));this.CH=Math.min(this.H,this.vh+e*2);let o=this.dpr=Math.min(window.devicePixelRatio||1,this.sharp),s=Math.round(this.W*o),n=Math.round(this.CH*o),i=this.canvas;(i.width!==s||i.height!==n)&&(i.width=s,i.height=n,i.style.width=this.W+"px",i.style.height=this.CH+"px")}aim(t){let{W:e,vh:o,look:s}=this,n=this.y0=M(t-this.top-this.over,0,this.H-this.CH);this.canvas.style.transform=`translate3d(0,${n}px,0)`,this.eye[0]=e/2+s.x*e*.13,this.eye[1]=t-this.top+o/2+s.y*o*.15,this.eye[2]=this.D,this.view[0]=e,this.view[1]=this.CH,this.view[2]=n,this.view[3]=this.dpr}clear(){let{gl:t,canvas:e}=this;t.viewport(0,0,e.width,e.height),t.depthMask(!0),t.colorMask(!0,!0,!0,!0),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT)}seen(t,e,o){let[s,n,i]=this.eye,a=i/(i-o);return[s+(t-s)*a,n+(e-n)*a,a]}};var _=class{constructor(t,e,o){this.gl=t,this.id=t.createProgram(),this.parts=[[t.VERTEX_SHADER,e],[t.FRAGMENT_SHADER,o]].map(([s,n])=>{let i=t.createShader(s);return t.shaderSource(i,`#version 300 es
precision highp float;
precision highp int;
`+n),t.compileShader(i),t.attachShader(this.id,i),i}),t.linkProgram(this.id)}use(t){let{gl:e}=this;return this.uniforms||this.ready(),e.useProgram(this.id),t&&this.set(t),this}ready(){let{gl:t}=this;if(!t.getProgramParameter(this.id,t.LINK_STATUS))throw new Error("3D layer: "+(this.parts.map(e=>t.getShaderInfoLog(e)).join(`
`)||t.getProgramInfoLog(this.id)));this.uniforms={};for(let e=t.getProgramParameter(this.id,t.ACTIVE_UNIFORMS)-1;e>=0;e--){let o=t.getActiveUniform(this.id,e);this.uniforms[o.name.replace("[0]","")]={at:t.getUniformLocation(this.id,o.name),type:o.type}}}set(t){let{gl:e}=this;for(let o in t){let s=this.uniforms[o],n=t[o];!s||n===void 0||(s.type===e.FLOAT?e.uniform1f(s.at,n):s.type===e.INT||s.type===e.SAMPLER_2D||s.type===e.BOOL?e.uniform1i(s.at,n):s.type===e.FLOAT_VEC2?e.uniform2fv(s.at,n):s.type===e.FLOAT_VEC3?e.uniform3fv(s.at,n):s.type===e.FLOAT_VEC4?e.uniform4fv(s.at,n):s.type===e.FLOAT_MAT3&&e.uniformMatrix3fv(s.at,!1,n))}}};function I(h,t,e){let o=h.createBuffer();return h.bindBuffer(h.ARRAY_BUFFER,o),h.bufferData(h.ARRAY_BUFFER,t,e||h.STATIC_DRAW),o}var Dt=new Float32Array([0,-1,1,-1,0,1,1,1]);var V=`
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
`,j=`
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
`;var Le=V+`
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
`,Fe=j+`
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
`,Se=1,at=class{constructor(t,e,o){this.gl=t,this.max=e,this.count=0,this.at=new Float32Array((e+3)*4),this.how=new Float32Array((e+3)*4),this.program=o?o.program:new _(t,Le,Fe),this.vao=t.createVertexArray(),t.bindVertexArray(this.vao),I(t,Dt),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0),this.atBuf=I(t,this.at,t.DYNAMIC_DRAW),this.howBuf=I(t,this.how,t.STATIC_DRAW);for(let s=1;s<=6;s++)t.enableVertexAttribArray(s),t.vertexAttribDivisor(s,1);t.bindVertexArray(null)}o(t){return(t+Se)*4}plan(t){let{gl:e,how:o,at:s}=this;this.count=t.n;for(let n=0;n<t.n;n++){let i=this.o(n);s[i]=t.x[n],s[i+1]=t.y[n],s[i+2]=t.z[n],s[i+3]=n*t.step,o[i]=t.shown[n],o[i+1]=t.under[n],o[i+2]=t.paper[n]}this.moved(0,t.n-1),e.bindBuffer(e.ARRAY_BUFFER,this.howBuf),e.bufferSubData(e.ARRAY_BUFFER,0,o)}fill(t,e){let{gl:o,how:s}=this;this.count=t;for(let n=0;n<t+3;n++)s[n*4]=1,s[n*4+1]=0,s[n*4+2]=e;o.bindBuffer(o.ARRAY_BUFFER,this.howBuf),o.bufferSubData(o.ARRAY_BUFFER,0,s)}moved(t,e){let{gl:o,at:s}=this,n=Math.max(0,t),i=Math.min(this.count-1,e);if(o.bindBuffer(o.ARRAY_BUFFER,this.atBuf),n===0&&i===this.count-1){let a=this.o(i);for(let r=0;r<4;r++)s[r]=s[4+r],s[a+4+r]=s[a+8+r]=s[a+r];o.bufferSubData(o.ARRAY_BUFFER,0,s,0,a+12);return}o.bufferSubData(o.ARRAY_BUFFER,this.o(n)*4,s,this.o(n),(i-n+1)*4)}point(t,e,o){let s=Math.min(this.count-1.001,Math.max(0,t/e)),n=s|0,i=s-n,a=this.o(n),r=this.at;for(let l=0;l<3;l++)o[l]=r[a+l]+(r[a+4+l]-r[a+l])*i;return o}draw(t,e,o,s,n){if(e<=t)return;let{gl:i}=this;this.program.use(s).set({uPass:o,uDrawn:n}),i.bindVertexArray(this.vao),i.bindBuffer(i.ARRAY_BUFFER,this.atBuf);for(let a=0;a<4;a++)i.vertexAttribPointer(1+a,4,i.FLOAT,!1,16,(this.o(t)-4+a*4)*4);i.bindBuffer(i.ARRAY_BUFFER,this.howBuf);for(let a=0;a<2;a++)i.vertexAttribPointer(5+a,4,i.FLOAT,!1,16,(this.o(t)+a*4)*4);i.depthMask(o===1),i.colorMask(o!==1,o!==1,o!==1,o!==1),o===2?i.disable(i.DEPTH_TEST):i.enable(i.DEPTH_TEST),i.drawArraysInstanced(i.TRIANGLE_STRIP,0,4,e-t),i.colorMask(!0,!0,!0,!0),i.depthMask(!0),i.enable(i.DEPTH_TEST)}};var _e=V+`
  uniform vec3 uEyeEnd, uTip;
  uniform float uWide;
  out float vAt;
  void main() {
    vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1) * 2.0 - 1.0);
    vec3 run = uTip - uEyeEnd, p = mix(uEyeEnd, uTip, c.x);
    strip(p - run * 0.1, p, p + run * 0.1, c.y, uWide);
    vAt = c.x;
  }
`,Ie=j+`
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
    else if (vHigh < 0.0 && uPass != ${2}) a *= 1.0 - letter(vPage);
    if (uPass == ${2}) { a *= uShade * max(uPale, letter(vPage)) * smoothstep(0.0, 3.0, vHigh) * (1.0 - smoothstep(70.0, 130.0, vHigh)); colour = ink(vec3(0.085, 0.04, 0.02), a); return; }
    // polished steel: a bright band along it, dark edges, and the light running down it as it turns
    float u = clamp(vLine.x / max(w, 0.2), -1.0, 1.0), run = dot(vRun, normalize(light() + vec3(0.0, 0.0, 1.0)));
    float m = 0.34 + 0.62 * exp(-pow((u + 0.28) / 0.34, 2.0)) + 0.22 * exp(-pow((u - 0.62) / 0.2, 2.0));
    m *= mix(1.0, 0.5, smoothstep(0.72, 1.0, abs(u)));
    m += 0.75 * exp(-pow((vAt - 0.5 - run * 0.9) / 0.13, 2.0)) * (1.0 - u * u);
    colour = ink(min(vec3(0.90, 0.92, 0.95) * m, vec3(1.0)), a);
  }
`,kt=class{constructor(t){this.gl=t,this.program=new _(t,_e,Ie),this.vao=t.createVertexArray(),this.a=[0,0,0],this.b=[0,0,0]}follow(t,e,o,s,n){let i=s+n.long,a=e.handed.some(c=>s>c.start-3&&s<c.end+3);if(this.on=s>6&&s<o.total-n.long*.4&&!a,!this.on)return!1;t.point(s,e.step,this.a),t.point(Math.min(o.total,i),e.step,this.b);let r=this.b.map((c,u)=>c-this.a[u]),l=Math.hypot(...r)||1,f=n.long*.082;for(let c=0;c<3;c++){let u=r[c]/l;this.b[c]=this.a[c]+u*(n.long-f),this.a[c]-=u*f}let d=Math.min(e.n-1,Math.round((s+n.long*.4)/e.step));return this.clip=e.under[d],this.pale=e.paper[d],this.long=n.long,this.wide=n.wide,!0}draw(t,e){if(!this.on)return;let{gl:o}=this;this.program.use(e).set({uPass:t,uEyeEnd:this.a,uTip:this.b,uWide:this.wide,uLong:this.long,uClip:this.clip,uPale:this.pale}),o.bindVertexArray(this.vao),t===2&&o.disable(o.DEPTH_TEST),o.depthMask(!1),o.drawArrays(o.TRIANGLE_STRIP,0,4),o.depthMask(!0),o.enable(o.DEPTH_TEST)}};var Bt=class{constructor(t){this.gl=t,this.canvas=document.createElement("canvas"),this.pen=this.canvas.getContext("2d",{willReadFrequently:!0}),this.tex=t.createTexture(),this.box=[0,0,1,1],this.letters=[]}draw(t,e,o,s){let n=this.letters=t.flatMap(m=>ke(m,e,o(m)));if(!n.length)return;let i=40,a=Math.floor(Math.min(...n.map(m=>m.x))-i),r=Math.floor(Math.min(...n.map(m=>m.y-m.size))-i),l=Math.ceil(Math.max(...n.map(m=>m.x+m.w))+i),f=Math.ceil(Math.max(...n.map(m=>m.y))+De(n)+i),{canvas:d,pen:c,gl:u}=this,v=l-a,p=f-r;d.width=Math.round(v*s),d.height=Math.round(p*s),this.box=[a,r,v,p],this.dpr=s,c.fillStyle="#000",c.fillRect(0,0,d.width,d.height),c.setTransform(s,0,0,s,-a*s,-r*s),c.fillStyle="#fff",c.textBaseline="alphabetic",n.forEach(m=>{c.font=m.font,c.fillText(m.ch,m.x,m.y)}),c.setTransform(1,0,0,1,0,0),u.activeTexture(u.TEXTURE0),u.bindTexture(u.TEXTURE_2D,this.tex),u.pixelStorei(u.UNPACK_ALIGNMENT,1),u.texImage2D(u.TEXTURE_2D,0,u.R8,u.RED,u.UNSIGNED_BYTE,d),u.generateMipmap(u.TEXTURE_2D),u.texParameteri(u.TEXTURE_2D,u.TEXTURE_MIN_FILTER,u.LINEAR_MIPMAP_LINEAR),u.texParameteri(u.TEXTURE_2D,u.TEXTURE_WRAP_S,u.CLAMP_TO_EDGE),u.texParameteri(u.TEXTURE_2D,u.TEXTURE_WRAP_T,u.CLAMP_TO_EDGE),this.top=Math.min(...n.map(m=>m.y-m.size*.72)),this.bottom=Math.max(...n.map(m=>m.y))}bind(){let{gl:t}=this;t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,this.tex)}},De=h=>Math.max(...h.map(t=>t.size))*.25;function ke(h,t,e){let o=getComputedStyle(h),s=parseFloat(o.fontSize),n=document.createRange(),i=[],a=0,r=0,l=h;for(;l;)a+=l.offsetLeft,r+=l.offsetTop,l=l.offsetParent;let f=h.getBoundingClientRect(),d=f.left+window.scrollX-a,c=f.top+window.scrollY-r,u=h.firstChild,v=o.textTransform==="uppercase";for(let p=0;p<u.data.length;p++){if(!u.data[p].trim())continue;n.setStart(u,p),n.setEnd(u,p+1);let m=n.getBoundingClientRect();i.push({ch:v?u.data[p].toUpperCase():u.data[p],font:`${o.fontWeight} ${s}px ${o.fontFamily}`,size:s,x:m.left-d-t.left,y:m.top-c+e*s-t.top,w:m.width})}return i}var Ht=.84,de=96,Qt=150,Be=22,He=V+`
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
    float t = float(gl_VertexID >> 1) / float(${Qt}), side = float(gl_VertexID & 1) * 2.0 - 1.0, e = 0.5 / float(${Qt});
    strip(fibre(max(t - e, 0.0)), fibre(t), fibre(t + e), side, uRadius * mix(0.26, 0.42, aSeed.z) * (uPass == ${2} ? 1.6 : 1.0));
    vAt = t; vT = t - (uGrown * 1.12 - 0.12 * aSeed.x);
    vTint = aSeed.w;
  }
`,Ce=j+`
  uniform vec3 uInk;
  uniform float uShade;
  in float vT;
  in float vAt;
  in float vTint;
  void main() {
    float a = cover() * smoothstep(0.0, -0.02, vT) * (1.0 - smoothstep(${Ht}, ${Ht} + 0.06, vAt));
    if (a < 0.004) discard;
    if (uPass == ${2}) { colour = ink(vec3(0.085, 0.04, 0.02), a * uShade * 0.42 * smoothstep(0.0, 6.0, vHigh) * smoothstep(0.42, 0.6, vAt)); return; }
    vec3 h = normalize(light() + vec3(0.0, 0.0, 1.0));
    float along = dot(vRun, h), sheen = pow(max(0.0, 1.0 - along * along), 10.0);
    vec3 rgb = uInk * mix(0.8, 1.0, vTint) * mix(0.9, 1.05, smoothstep(0.0, 260.0, vHigh)) + (uInk * 0.4 + vec3(0.25, 0.2, 0.16)) * sheen * 0.45;
    colour = ink(min(rgb, vec3(1.0)), a * mix(0.66, 0.95, vTint));
  }
`,Ne=V+`
  uniform vec4 uPatch;                         // middle, and half its width and height
  void main() {
    vLine = vec3(float(gl_VertexID & 1) * 2.0 - 1.0, float(gl_VertexID >> 1) * 2.0 - 1.0, 0.0);
    gl_Position = onCanvas(vec3(uPatch.xy + vLine.xy * uPatch.zw, 1.0));
  }
`,Ve=`
  uniform float uShade;
  in vec3 vLine;
  out vec4 colour;
  void main() { float d = max(0.0, 1.0 - dot(vLine.xy, vLine.xy)), a = uShade * d * d; colour = vec4(vec3(0.085, 0.04, 0.02) * a, a); }
`,Ct=class{constructor(t){this.gl=t,this.program=new _(t,He,Ce),this.patch=new _(t,Ne,Ve),this.vao=t.createVertexArray(),t.bindVertexArray(this.vao);let e=7,o=new Float32Array(de*4).map(()=>(e=e*16807%2147483647,e/2147483647));I(t,o),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,4,t.FLOAT,!1,0,0),t.vertexAttribDivisor(0,1),t.bindVertexArray(null),this.hand=[0,0,0]}place(t,e,o){this.from=t.pts[0],this.to=t.pts[t.pts.length-1],this.wide=e,this.top=this.from[1]-e*.5,this.bottom=this.to[1]+e*.6,this.facing=[o/2,(this.from[1]+this.to[1])/2]}draw(t,e,o,s,n){if(o<=0)return;let{gl:i,hand:a}=this;if(a[2]+=((n?1:0)-a[2])*.08,n&&(a[0]=n.x,a[1]=n.y),this.program.use(e).set({uPass:t,uFrom:this.from,uTo:this.to,uFacing:this.facing,uTime:s,uGrown:o,uWide:this.wide,uHand:a,uFocal:this.wide*1.2}),i.bindVertexArray(this.vao),i.disable(i.DEPTH_TEST),i.depthMask(!1),i.drawArraysInstanced(i.TRIANGLE_STRIP,0,(Qt+1)*2,t===2?Be:de),t===2){let{from:r,to:l,wide:f}=this,[d,c]=e.uFall,u=r[1]+(l[1]-r[1])*.27;this.patch.use(e).set({uPatch:[r[0]+d*f*1.1,u+c*f*1.1,f*1.5,f*1.25],uShade:.15*Math.min(1,o*2.5)}),i.drawArrays(i.TRIANGLE_STRIP,0,4)}i.enable(i.DEPTH_TEST),i.depthMask(!0)}};var nt=144,pe=24,yt=260,ze=V+`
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
    float t = float(gl_VertexID >> 1) / float(${pe}), side = float(gl_VertexID & 1) * 2.0 - 1.0;
    strip(at(t - 0.02), at(t), at(t + 0.02), side, 0.5);
    float gone = abs(aString.x) / 3.1416;      // how far round from the top it starts, 0 to 1
    vGrown = t - clamp((uHalf - gone) * 7.0, 0.0, 1.0) * 1.05;
    vFrom = aString.x; vLoud = aLoud;
  }
`,Ue=j+`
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
`,Nt=class{constructor(t,e){this.gl=t,this.program=new _(t,ze,Ue),this.vao=t.createVertexArray(),t.bindVertexArray(this.vao);let o=11,s=this.list=new Float32Array(nt*2);for(let n=0;n<nt;n++)o=o*16807%2147483647,s[n*2]=((n+.5)/nt-.5)*W,s[n*2+1]=o/2147483647;I(t,s),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0),t.vertexAttribDivisor(0,1),this.loud=new Float32Array(nt),this.loudBuf=I(t,this.loud,t.DYNAMIC_DRAW),t.enableVertexAttribArray(1),t.vertexAttribPointer(1,1,t.FLOAT,!1,0,0),t.vertexAttribDivisor(1,1),t.bindVertexArray(null),this.sides=[-1,1].map(()=>new at(t,yt,e)),this.turn=2.25,this.on=!1}place(t,e){if(this.on=!!t&&window.innerWidth>1100&&t.getClientRects().length>0,!this.on)return;let o=t.getScreenCTM(),s=e.main.getBoundingClientRect(),n=330*o.d;this.ring=[500*o.a+o.e-s.left,350*o.d+o.f-s.top,n],this.top=this.ring[1]-n,this.bottom=this.ring[1]+n,this.sides.forEach((i,a)=>{i.fill(yt,0);for(let r=0;r<yt;r++){let l=r/(yt-1),f=l*Math.PI*(a?1:-1),d=i.o(r),c=i.at;c[d]=this.ring[0]+Math.sin(f)*n,c[d+1]=this.ring[1]-Math.cos(f)*n,c[d+2]=0,c[d+3]=l*1e3}i.moved(0,yt-1)})}pluck(t,e){let o=Math.atan2(t-this.ring[0],this.ring[1]-e);for(let s=0;s<nt;s++){let n=Math.sin((this.list[s*2]-o)/2);this.loud[s]=Math.max(this.loud[s],.9*Math.exp(-n*n*420))}}brush(t,e,o,s,n){let{ring:i,turn:a,list:r,loud:l}=this,f=Math.min(1,Math.hypot(o-t,s-e)/24);for(let d=0;d<nt;d++){let c=r[d*2],u=c+a,v=n.seen(i[0]+i[2]*Math.sin(c),i[1]-i[2]*Math.cos(c),0),p=n.seen(i[0]+i[2]*Math.sin(u),i[1]-i[2]*Math.cos(u),-i[2]*me),m=(x,g)=>(p[0]-v[0])*(g-v[1])-(p[1]-v[1])*(x-v[0]),w=(x,g)=>(o-t)*(g-e)-(s-e)*(x-t);m(t,e)*m(o,s)<0&&w(v[0],v[1])*w(p[0],p[1])<0&&(l[d]=Math.max(l[d],.35+.65*f))}}draw(t,e,o,s){if(e<=.002)return;let{gl:n,ring:i,loud:a}=this,r=Math.exp(-o*2.4);for(let l=0;l<nt;l++)a[l]=a[l]<.01?0:a[l]*r;this.turn=2.25+Math.sin(s*.16)*.4,this.program.use(t).set({uPass:0,uRing:i,uTime:s,uDeep:i[2]*me,uHalf:e*1.16,uTurn:this.turn,uPale:[.945,.933,.902]}),n.bindVertexArray(this.vao),n.bindBuffer(n.ARRAY_BUFFER,this.loudBuf),n.bufferSubData(n.ARRAY_BUFFER,0,a),n.disable(n.DEPTH_TEST),n.depthMask(!1),n.drawArraysInstanced(n.TRIANGLE_STRIP,0,(pe+1)*2,nt),n.enable(n.DEPTH_TEST),n.depthMask(!0);for(let l of this.sides)for(let f of[1,0])l.draw(0,yt-1,f,t,e>.998?1e9:e*1e3)}},me=1.5;var Vt=0,Zt=1,Jt=2,Ot=3,Tt=4,Oe=V+`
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
    gl_Position.z += vKind == ${Jt} ? 0.0022 : -0.002;                       // lines sit on top of what they are drawn on
    if (min(b1.w, b2.w) < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`,Ge=j+`
  uniform vec3 uInk, uPale, uGround;
  uniform float uLine;
  in float vAlong;
  in float vStrong;
  flat in int vKind;
  void main() {
    float far = smoothstep(60.0, -190.0, vHigh), a = cover();
    vec3 rgb = mix(uPale, uGround, far * 0.55);
    if (vKind == ${Zt}) rgb = uInk;
    if (vKind == ${Tt}) { rgb = uInk; a = smoothstep(0.7, -0.7, (length(vec2(vAlong, vLine.x)) - vLine.y) * uView.w); }
    if (vKind == ${Ot}) a *= smoothstep(0.35, 0.65, abs(fract(vAlong / 8.0) - 0.5) * 2.0) * 0.75;
    if (vKind == ${Jt}) {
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
`,We=V+`
  layout(location = 0) in vec4 aPoint;         // x, y, z and how light the face is
  out float vLight;
  void main() { vLight = aPoint.w; vLine = vec3(0.0); vPage = vec2(0.0); vRun = vec3(0.0); vSide = vec2(0.0); vHigh = aPoint.z; gl_Position = onCanvas(seen(aPoint.xyz)); }
`,Ye=`
  uniform vec3 uGround;
  in float vLight;
  out vec4 colour;
  void main() { colour = vec4(uGround + vLight, 1.0); }
`,qe=9e3,$e=1400,ve=4e3,zt=class{constructor(t,e){this.gl=t,this.max=e,this.n=0,this.at=new Float32Array(e*4),this.how=new Float32Array(e*4),this.vao=t.createVertexArray(),t.bindVertexArray(this.vao),I(t,Dt),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0),this.atBuf=I(t,this.at,t.DYNAMIC_DRAW);for(let o=0;o<4;o++)t.enableVertexAttribArray(1+o),t.vertexAttribPointer(1+o,4,t.FLOAT,!1,16,o*16),t.vertexAttribDivisor(1+o,1);this.howBuf=I(t,this.how,t.DYNAMIC_DRAW);for(let o=0;o<2;o++)t.enableVertexAttribArray(5+o),t.vertexAttribPointer(5+o,4,t.FLOAT,!1,16,16+o*16),t.vertexAttribDivisor(5+o,1);t.bindVertexArray(null)}push(t,e,o,s,n,i,a,r){if(this.n>=this.max)return;let l=this.n++*4,f=this.at,d=this.how;f[l]=t,f[l+1]=e,f[l+2]=o,f[l+3]=s,d[l]=n,d[l+1]=i,d[l+2]=a,d[l+3]=r}again(){let t=(this.n-1)*4,e=this.at;this.push(e[t],e[t+1],e[t+2],e[t+3],0,0,0,0)}draw(){let{gl:t,n:e}=this;e<4||(t.bindBuffer(t.ARRAY_BUFFER,this.atBuf),t.bufferSubData(t.ARRAY_BUFFER,0,this.at,0,e*4),t.bindBuffer(t.ARRAY_BUFFER,this.howBuf),t.bufferSubData(t.ARRAY_BUFFER,0,this.how,0,e*4),t.bindVertexArray(this.vao),t.drawArraysInstanced(t.TRIANGLE_STRIP,0,4,e-3))}},Ut=class{constructor(t){this.gl=t,this.program=new _(t,Oe,Ge),this.filler=new _(t,We,Ye),this.lines=new zt(t,qe),this.tubes=new zt(t,$e),this.faces=new Float32Array(ve*4),this.vao=t.createVertexArray(),t.bindVertexArray(this.vao),this.faceBuf=I(t,this.faces,t.DYNAMIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,4,t.FLOAT,!1,0,0),t.bindVertexArray(null),this.m=[1,0,0,0,0,1,0,0,0,0,1,0],this.p=[0,0,0],this.width=.75,this.strong=1}start(t){this.lines.n=this.tubes.n=this.nf=0,this.eye=t,this.strong=1}move(t){this.m=t,this.scale=Math.hypot(t[0],t[4],t[8])}put(t,e,o){let s=this.m,n=this.p;return n[0]=s[0]*t+s[1]*e+s[2]*o+s[3],n[1]=s[4]*t+s[5]*e+s[6]*o+s[7],n[2]=s[8]*t+s[9]*e+s[10]*o+s[11],n}face(t,e){let o=this.faces,s=[],n=t.length/3;if(!(this.nf+(n-2)*3>ve)){for(let i=0;i<n;i++)s.push(this.put(t[i*3],t[i*3+1],t[i*3+2]).slice());if(e===void 0){let i=s[1].map((c,u)=>c-s[0][u]),a=s[n-1].map((c,u)=>c-s[0][u]),r=i[1]*a[2]-i[2]*a[1],l=i[2]*a[0]-i[0]*a[2],f=i[0]*a[1]-i[1]*a[0],d=(Math.hypot(r,l,f)||1)*(f<0?-1:1);e=.075*Math.max(0,(-.42*r-.62*l+.5*f)/d)}for(let i=1;i<n-1;i++)for(let a of[s[0],s[i],s[i+1]]){let r=this.nf++*4;o[r]=a[0],o[r+1]=a[1],o[r+2]=a[2],o[r+3]=e}}}edge(t,e,o,s,n,i,a=Vt){let r=this.lines,l=this.width,f=this.strong,d=this.put(t,e,o).slice(),c=this.put(s,n,i),u=Math.hypot(c[0]-d[0],c[1]-d[1],c[2]-d[2]);r.push(d[0],d[1],d[2],0,l,a,f,0),r.push(d[0],d[1],d[2],0,l,a,f,1),r.push(c[0],c[1],c[2],u,l,a,f,1),r.push(c[0],c[1],c[2],u,l,a,f,0)}outline(t){let e=t.length;for(let o=0;o<e;o+=3){let s=(o+3)%e;this.edge(t[o],t[o+1],t[o+2],t[s],t[s+1],t[s+2])}}curve(t,e=0,o=Vt){let s=e?this.tubes:this.lines,n=e?e*this.scale:this.width,i=e?Jt:o,a=0,r=null;for(let l=0;l<t.length;l+=3){let f=this.put(t[l],t[l+1],t[l+2]);r&&(a+=Math.hypot(f[0]-r[0],f[1]-r[1],f[2]-r[2])),l||s.push(f[0],f[1],f[2],0,n,i,this.strong,0),s.push(f[0],f[1],f[2],a,n,i,this.strong,1),r=f.slice()}s.again()}circle(t,e,o,s,n,i,{fill:a=!1,line:r=!0,light:l,kind:f=Vt,n:d=40}={}){if(r&&this.bow([t,e,o],s,n,i,0,Math.PI,d,f),!a)return;let c=[];for(let u=0;u<24;u++){let v=u/24*W,p=Math.cos(v)*s,m=Math.sin(v)*s;c.push(t+n[0]*p+i[0]*m,e+n[1]*p+i[1]*m,o+n[2]*p+i[2]*m)}this.face(c,l)}bow(t,e,o,s,n,i,a=40,r=Vt){let l=this.lines,f=this.strong;a=Math.max(6,Math.ceil(a*i/Math.PI));let d=0,c,u,v;for(let p=-1;p<=a+1;p++){let m=n-i+2*i*p/a,w=Math.cos(m)*e,x=Math.sin(m)*e,g=this.put(t[0]+o[0]*w+s[0]*x,t[1]+o[1]*w+s[1]*x,t[2]+o[2]*w+s[2]*x);p>-1&&(d+=Math.hypot(g[0]-c,g[1]-u,g[2]-v)),c=g[0],u=g[1],v=g[2],l.push(g[0],g[1],g[2],d,this.width,r,f,p>=0&&p<=a?1:0)}}shows(t,e){let o=this.put(...t),s=this.eye,n=this.m,i=0;for(let a=0;a<3;a++)i+=(n[a*4]*e[0]+n[a*4+1]*e[1]+n[a*4+2]*e[2])*(s[a]-o[a]);return i>0}facing(t,e,o,s){let n=this.eye,i=this.m,a=this.put(...t),r=0,l=0;for(let d=0;d<3;d++){let c=n[d]-a[d];r+=(i[d*4]*o[0]+i[d*4+1]*o[1]+i[d*4+2]*o[2])*c,l+=(i[d*4]*s[0]+i[d*4+1]*s[1]+i[d*4+2]*s[2])*c}let f=Math.hypot(r,l)/this.scale/this.scale;return[Math.atan2(l,r),f>e?Math.acos(e/f):0]}bar(t,e,o,s,n,{slant:i=0,rings:a=[],light:r=.02}={}){let[l,f]=this.facing(t,o,s,n),d=Math.hypot(e[0]-t[0],e[1]-t[1],e[2]-t[2]),c=[0,1,2].map(p=>(e[p]-t[p])/d),u=[0,1,2].map(p=>s[p]+c[p]*i);if(i&&this.circle(...t,o,u,n,{fill:!0,light:r,line:!1}),f){let p=(w,x,g)=>[0,1,2].map(y=>w[y]+g[y]*Math.cos(x)*o+n[y]*Math.sin(x)*o),m=[p(t,l-f,u),p(e,l-f,s),p(e,l+f,s),p(t,l+f,u)];this.face(m.flat(),r),this.edge(...m[0],...m[1]),this.edge(...m[2],...m[3]),this.bow(t,o,u,n,l,f),a.forEach(w=>this.bow(w,o,s,n,l,f))}let v=this.shows(e,c);return this.circle(...e,o,s,n,{fill:!0,light:v?void 0:r}),v}dot(t,e,o,s){let n=this.lines,i=this.put(t,e,o),a=s*this.scale,r=this.strong;a<.2||(n.push(i[0]-a,i[1],i[2],-a,a,Tt,r,0),n.push(i[0]-a,i[1],i[2],-a,a,Tt,r,1),n.push(i[0]+a,i[1],i[2],a,a,Tt,r,1),n.push(i[0]+a,i[1],i[2],a,a,Tt,r,0))}draw(t){let{gl:e}=this,o={uPass:0,uPale:[.945,.933,.902],uGround:[.0196,.0196,.0196],uLine:this.width};this.nf&&(this.filler.use(t).set(o),e.bindVertexArray(this.vao),e.bindBuffer(e.ARRAY_BUFFER,this.faceBuf),e.bufferSubData(e.ARRAY_BUFFER,0,this.faces,0,this.nf*4),e.drawArrays(e.TRIANGLES,0,this.nf)),this.program.use(t).set(o),this.tubes.draw(),e.depthMask(!1),this.lines.draw(),e.depthMask(!0)}};function ye(h,t,e,o,s){let n=Math.max(4,h.total/(e-4)),i=Math.min(e,Math.ceil(h.total/n)+1),a={n:i,step:n,x:new Float32Array(i),y:new Float32Array(i),z:new Float32Array(i),px:new Float32Array(i),py:new Float32Array(i),shown:new Uint8Array(i).fill(1),under:new Uint8Array(i),paper:new Uint8Array(i),free:new Float32Array(i),deep:new Float32Array(i),handed:[]},r=Math.min(i,Math.ceil(h.heroEnd/n)),l=t.top,f=h.bands.map((c,u)=>{let v=c.getBoundingClientRect();return{end:h.bandEnd[u],top:v.top+window.scrollY-l,bottom:v.bottom+window.scrollY-l,pale:je(c),sway:Xe[c.id]}});for(let c=0,u=0,v=0;c<i;c++){let p=Math.min(c*n,h.total);for(;u<h.lens.length-2&&h.lens[u+1]<p;)u++;for(;v<f.length-1&&p>f[v].end;)v++;let m=M((p-h.lens[u])/Math.max(1e-6,h.lens[u+1]-h.lens[u]),0,1);a.px[c]=E(h.xs[u],h.xs[u+1],m),a.py[c]=E(h.ys[u],h.ys[u+1],m),a.z[c]=E(h.zs[u],h.zs[u+1],m);let w=f[v],x=c<r;a.under[c]=x?0:1,a.deep[c]=S(0,240,h.heroEnd-p),a.paper[c]=w.pale?1:0,a.free[c]=x?1:w.sway===void 0?.55:w.sway}o.forEach(c=>Ke(a,c));let d=Qe(a,h);if(s){let c=Math.max(0,Math.floor(s.start/n)-ut),u=Math.min(i-1,Math.ceil(s.end/n)+ut);for(let v=c;v<=u;v++)a.under[v]=d[v]=0,v>=c+ut&&v<=u-ut&&(a.free[v]=0);a.handed.push(s)}Ze(a);for(let c=0;c<i;c++){let u=c<r?a.z[c]:(3+a.free[c]*(16+9*Math.sin(c*n*.011)))*S(-1,60,c-r);a.z[c]=d[c]?E(Math.max(2,u),-14,S(0,1,d[c])):u,d[c]&&c<r&&(a.under[c]=1)}te(a.z,5),te(a.z,5);for(let c=0;c<i;c++){let u=(t.D-a.z[c])/t.D,v=t.W/2,p=E(t.vh/2,a.py[c]-t.vh*.1,S(0,300,c*n-h.heroEnd));a.x[c]=v+(a.px[c]-v)*u,a.y[c]=p+(a.py[c]-p)*u}return a}var Xe={experience:0,projects:.3,capabilities:.14},ut=85;function je(h){let t=getComputedStyle(h).backgroundColor.match(/[\d.]+/g)||[0,0,0];return t[0]*.3+t[1]*.59+t[2]*.11>128}function Ke(h,t){for(let e=Math.max(0,Math.ceil(t.start/h.step));e<=t.end/h.step&&e<h.n;e++)h.shown[e]=0,h.free[e]=0;h.handed.push(t)}function Qe(h,t){let{step:e,n:o}=h,s=200,n={},i=5,a=new Float32Array(o),r=Math.round(28/e);(t.textBoxes||[]).forEach(l=>{for(let f=Math.floor((l[1]-20)/s);f<=Math.floor((l[3]+20)/s);f++)(n[f]=n[f]||[]).push(l)});for(let l=0;l<o;l++){let f=n[Math.floor(h.py[l]/s)],d=h.px[l],c=h.py[l];if(!(!f||!f.some(u=>d>u[0]-i&&d<u[2]+i&&c>u[1]-i&&c<u[3]+i)))for(let u=-r;u<=r;u++)l+u>=0&&l+u<o&&(a[l+u]=Math.max(a[l+u],1-Math.abs(u)/(r+1)))}for(let l=0;l<o;l++)a[l]&&(h.free[l]=0);return a}function Ze(h){let{free:t,n:e,step:o}=h,s=170,n=new Float32Array(e),i=0;for(let a=0;a<e;a++)i=t[a]===0||a===0?0:i+o,n[a]=i;i=1e4;for(let a=e-1;a>=0;a--)i=t[a]===0?0:i+o,n[a]=Math.min(n[a],i);te(t,20);for(let a=0;a<e;a++)t[a]*=S(0,s,n[a])}function te(h,t){let e=h.length,o=h.slice(),s=0,n=0;for(let i=-t;i<e;i++)i+t<e&&(s+=o[i+t],n++),i-t>0&&(s-=o[i-t-1],n--),i>=0&&(h[i]=s/n)}var xt=24*Math.PI/180,ee=[.8137,-.5812,216.2],rt=168,Gt={yaw:.36,pitch:-.2},z=[1,0,0],D=[0,1,0],xe=[0,0,1],U=[-130,-190,103],O=[130,-190,103],K=[230,-50,50],Q=[230,190,50],Z=[-230,190,50],J=[-230,-50,50],wt=[-80,-50,130],gt=[80,-50,130],At=[80,190,130],bt=[-80,190,130],Je=-120,R=h=>[h[0],h[1],Je],q=(...h)=>h.flat(),ti=[q(U,O,gt,wt),q(J,U,wt,bt,Z),q(wt,gt,At,bt),q(O,K,Q,At,gt),q(U,O,R(O),R(U)),q(U,J,R(J),R(U)),q(O,K,R(K),R(O)),q(J,Z,R(Z),R(J)),q(K,Q,R(Q),R(K)),q(Z,bt,At,Q,R(Q),R(Z)),q(R(U),R(O),R(K),R(Q),R(Z),R(J))],ei=[[U,O],[O,K],[K,Q],[Q,At],[At,bt],[bt,Z],[Z,J],[J,U],[U,wt],[O,gt],[wt,gt],[wt,bt],[gt,At],...[U,O,K,Q,Z,J].map(h=>[h,R(h)]),...[U,O,K,Q,Z,J].map((h,t,e)=>[R(h),R(e[(t+1)%6])])].map(h=>h.flat()),ii=[-196,189,196,189,178,262,112,356,68,356,-178,262],Ae=[{x:0,y:250,r:56,hub:16},{x:-150,y:230,r:34,hub:10},{x:150,y:230,r:34,hub:10},{x:90,y:330,r:22,hub:6}],ie=(h,t,e,o,s=18)=>{let n=[];for(let i=0;i<=s;i++){let a=i/s,r=1-a;for(let l=0;l<3;l++)n.push(r*r*r*h[l]+3*r*r*a*t[l]+3*r*a*a*e[l]+a*a*a*o[l])}return n},oi=[ie([-226,10,-10],[-290,10,-10],[-300,60,30],[-342,60,50]),ie([-226,50,-40],[-280,50,-40],[-288,90,10],[-342,92,40]),ie([-226,90,-70],[-270,90,-70],[-276,120,-20],[-342,122,24])],Wt={case:{away:[0,0,0],from:0,to:.01},intake:{away:[0,-170,-20],from:.34,to:.74},fan:{away:[0,-250,120],from:.42,to:.84},hoses:{away:[-190,10,40],from:.36,to:.76},gauge:{away:[190,30,90],from:.5,to:.88}};[-1,1].forEach(h=>[0,1,2,3].forEach(t=>{Wt["cyl"+h+t]={away:[h*Math.sin(xt)*230,-Math.cos(xt)*230,0],from:.1+t*.05+(h>0?.03:0),to:.5+t*.05}}));Ae.forEach((h,t)=>{Wt["pulley"+t]={away:[h.x*.3,20,230+t*30],from:.2+t*.04,to:.58+t*.04}});var si=[["fan",32,-382,30],["hoses",-334,60,50],["cyl10",214,-176,60],["gauge",306,84,62],["pulley3",104,348,rt]],Yt=class{constructor(t){this.labels=t,this.yaw=Gt.yaw,this.pitch=Gt.pitch,this.vyaw=this.vpitch=0,this.held=!1,this.idle=0,this.run=0,this.turned=0,this.built=0,this.time=0,this.body=new Array(12).fill(0),this.m=new Array(12).fill(0),this.on=!1}place(t,e){this.box=t,this.k=t.w/760,this.cx=t.x+t.w/2,this.cy=t.y+t.h/2,this.top=t.y-200,this.bottom=t.y+t.h+120,this.ends=this.labels.map(o=>{if(!o.getClientRects().length)return null;let s=o.getBoundingClientRect();return{l:s.left-e.left,r:s.right-e.left,t:s.top-e.top,b:s.bottom-e.top}})}grab(t,e){this.vyaw=t,this.vpitch=e,this.turn(t,e),this.idle=0}turn(t,e){this.yaw=M(this.yaw+t,-1.35,1.35),this.pitch=M(this.pitch+e,-.85,.5)}update(t,e,o,s,n){if(!this.held){this.turn(this.vyaw,this.vpitch),this.vyaw*=Math.exp(-t*4),this.vpitch*=Math.exp(-t*4),this.idle+=t;let x=S(1.6,4,this.idle)*(1-Math.exp(-t*1.4));this.yaw+=(Gt.yaw-this.yaw)*x,this.pitch+=(Gt.pitch-this.pitch)*x}let i=s>.995?1:0;this.run+=(i-this.run)*(1-Math.exp(-t*(i?1.3:5))),this.turned+=t*this.run,this.built=o,this.time=e;let{run:a,k:r,body:l}=this,f=1-o,d=this.yaw-n.x*.12+Math.sin(e*.35)*.045+f*.7,c=this.pitch+n.y*.08-f*.14,u=Math.cos(d),v=Math.sin(d),p=Math.cos(c),m=Math.sin(c),w=[u,0,v,m*v,p,-m*u,-p*v,m,p*u];for(let x=0;x<3;x++)for(let g=0;g<3;g++)l[x*4+g]=w[x*3+g]*r;l[3]=this.cx+Math.sin(e*61)*.45*a,l[7]=this.cy+Math.sin(e*47)*.7*a,l[11]=0}part(t,e){let o=Wt[e],s=1-fe((this.built-o.from)/Math.max(.001,o.to-o.from)),{body:n,m:i}=this;for(let a=0;a<12;a++)i[a]=n[a];for(let a=0;a<3;a++)i[a*4+3]+=(n[a*4]*o.away[0]+n[a*4+1]*o.away[1]+n[a*4+2]*o.away[2])*s;return t.move(i),t.strong=1,s}guide(t,e,o,s,n,i){if(o<.03)return;let a=Wt[e].away;t.strong=Math.min(1,o*3)*.6,t.edge(s,n,i,s-a[0]*o,n-a[1]*o,i-a[2]*o,Ot),t.strong=1}draw(t){let e=this.turned,o;this.part(t,"case"),ti.forEach(i=>t.face(i)),ei.forEach(i=>t.edge(...i)),ni(t,ii,58,74);for(let i of[-1,1]){let a=[.8825,0,-.4706*i];for(let r of[-30,170])t.circle(i*210,r,61.5,5,a,D,{n:14});for(let r=-90;r<=20;r+=22)t.edge(i*230.5,-20,r,i*230.5,160,r)}t.circle(0,70,130.5,44,z,D,{n:48}),t.circle(0,70,130.5,37,z,D,{n:44});for(let i of[-1,1])for(let a=0;a<4;a++){let r="cyl"+i+a,l=[i*Math.sin(xt),-Math.cos(xt),0],f=[Math.cos(xt),i*Math.sin(xt),0],d=(a%2?33:-39)*-i,c=a<2?40:-50,u=(A,F=0)=>[i*150+f[0]*(d+F)+l[0]*A,-120+f[1]*(d+F)+l[1]*A];o=this.part(t,r);let v=u(0),p=[ee[0]*i,ee[1]],m=p[0]*l[0]+p[1]*l[1],w=(ee[2]-p[0]*v[0]-p[1]*v[1])/m+1.5,x=-(p[0]*f[0]+p[1]*f[1])/m,g=u(w),y=u(140);if(t.bar([...g,c],[...y,c],31,f,xe,{slant:x,rings:[128,100,92,84].map(A=>[...u(A),c])})&&t.circle(...u(140.5),c,11,f,xe,{n:18}),a<2){let A=u(w+27);t.circle(...A,c+32,12,f,l,{fill:!0,light:.02,n:24}),t.circle(...A,c+32.5,6.5,f,l,{n:18})}this.guide(t,r,o,...g,c)}o=this.part(t,"intake"),ge(t,-22,-212,-40,22,-190,40),ge(t,-50,-290,-75,50,-210,75);for(let i of[-270,-250,-230]){t.edge(-35,i,75.5,35,i,75.5);for(let a of[-1,1])t.edge(a*50.5,i,-60,a*50.5,i,60)}this.guide(t,"intake",o,0,-190,0),o=this.part(t,"fan"),t.curve([0,-350,0,0,-290,0],7),ri(t,0,-350,-24,30,27,44),t.circle(0,-350,8,27,z,D,{fill:!0});for(let i=0;i<8;i++){let a=i/8*W+e*11,r=Math.cos(a),l=Math.sin(a);t.edge(r*5,-350+l*5,14,r*25,-350+l*25,14)}t.dot(0,-350,16,5),this.guide(t,"fan",o,0,-306,0),this.part(t,"hoses"),oi.forEach((i,a)=>{t.curve(i,9);let r=i.length/3-1,[l,f,d]=[i[r*3],i[r*3+1],i[r*3+2]];t.circle(l,f,d,9,[.25,0,.97],D,{fill:!0,n:20});for(let c=0;c<3;c++){let u=(1-(c/3+a*.13+e*.34+this.time*.04)%1)*r,v=Math.min(r-1,u|0),p=u-v,m=w=>E(i[v*3+w],i[v*3+3+w],p);t.dot(m(0),m(1),m(2)+9.5,4.2*S(0,.8,u)*S(r,r-.8,u))}}),o=this.part(t,"gauge"),t.curve([228,60,10,280,60,36],7),t.bar([280,60,40],[280,60,62],40,z,D),t.circle(280,60,62.5,34,z,D,{n:44});for(let i=0;i<=8;i++){let a=Math.PI*(.8+i/8*1.4),r=Math.cos(a),l=Math.sin(a),f=i%4?28:24;t.edge(280+r*f,60+l*f,63,280+r*32,60+l*32,63)}let s=Math.PI*(.8+1.4*(.12+this.run*(.52+.04*Math.sin(this.time*7.3)+.02*Math.sin(this.time*17))));t.width*=1.5,t.edge(280-Math.cos(s)*6,60-Math.sin(s)*6,66,280+Math.cos(s)*27,60+Math.sin(s)*27,66,Zt),t.width/=1.5,this.guide(t,"gauge",o,240,60,30),Ae.forEach((i,a)=>{o=this.part(t,"pulley"+a);let r=i.r-2.6,l=e*340/i.r;t.curve([i.x,i.y,74,i.x,i.y,rt-11],5),t.bar([i.x,i.y,rt-11],[i.x,i.y,rt+11],r,z,D),t.circle(i.x,i.y,rt+11.5,i.hub,z,D,{n:24});let f=i.r>40?5:3,d=(r+i.hub)/2;for(let c=0;c<f;c++){let u=l+c/f*W;t.circle(i.x+Math.cos(u)*d,i.y+Math.sin(u)*d,rt+11.5,(r-i.hub)*.2,z,D,{n:14})}this.guide(t,"pulley"+a,o,i.x,i.y,rt-11)});let n=S(.94,1,this.built);n>0&&si.forEach(([i,a,r,l],f)=>{let d=this.ends[f];if(!d)return;this.part(t,i);let c=t.put(a,r,l).slice();t.strong=n,t.move(ai),t.dot(c[0],c[1],c[2],2.6),t.edge(M(c[0],d.l+8,d.r-8),M(c[1],d.t,d.b),0,c[0],c[1],c[2],Ot)})}belt(t,e,o,s){let{body:n,box:i,k:a,i0:r,i1:l}=this,f=t.at,d=(c,u)=>{let v=(e.px[c]-i.x)/a-380,p=(e.py[c]-i.y)/a-410;for(let m=0;m<3;m++)u[m]=n[m*4]*v+n[m*4+1]*p+n[m*4+2]*rt+n[m*4+3];return u};for(let c=Math.max(o,r);c<=Math.min(s,l);c++){let u=t.o(c),v=d(c,we);f[u]=v[0],f[u+1]=v[1],f[u+2]=v[2]}for(let[c,u]of[[r,-1],[l,1]]){let v=d(c,we),p=[v[0]-e.x[c],v[1]-e.y[c],v[2]-e.z[c]];for(let m=1;m<ut;m++){let w=c+u*m,x=1-S(0,ut,m);if(w<o||w>s)continue;let g=t.o(w);for(let y=0;y<3;y++)f[g+y]+=p[y]*x}}}},ai=[1,0,0,0,0,1,0,0,0,0,1,0],we=[0,0,0];function ge(h,t,e,o,s,n,i){let a=r=>[r&1?s:t,r&2?n:e,r&4?i:o];[[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]].forEach(r=>h.face(r.flatMap(a))),[[0,1],[1,3],[3,2],[2,0],[4,5],[5,7],[7,6],[6,4],[0,4],[1,5],[2,6],[3,7]].forEach(([r,l])=>h.edge(...a(r),...a(l)))}function ni(h,t,e,o){let s=t.length/2,n=r=>Array.from({length:s},(l,f)=>[t[f*2],t[f*2+1],r]),i=n(e),a=n(o);h.face(a.flat()),h.outline(a.flat()),h.outline(i.flat());for(let r=0;r<s;r++){let l=(r+1)%s;h.face([...i[r],...i[l],...a[l],...a[r]]),h.edge(...i[r],...a[r])}}function ri(h,t,e,o,s,n,i){let a=(f,d,c)=>[t+Math.cos(d)*f,e+Math.sin(d)*f,c],[r,l]=h.facing([t,e,s],i,z,D);for(let f=0;f<20;f++){let d=f/20*W,c=(f+1)/20*W;h.face([...a(n,d,s),...a(i,d,s),...a(i,c,s),...a(n,c,s)]),h.face([...a(i,d,o),...a(i,d,s),...a(i,c,s),...a(i,c,o)],.02)}if(h.circle(t,e,s,n,z,D),h.circle(t,e,s,i,z,D,{n:48}),l){h.bow([t,e,o],i,z,D,r,l,48);for(let f of[r-l,r+l])h.edge(...a(i,f,o),...a(i,f,s))}}var hi=11,Mt=1500,ci=.4,qt=class{constructor(t,e){this.line=new at(t,Mt,e),this.a=[0,0],this.b=[0,0],this.ox=this.oy=this.k=0,this.mx=this.my=this.vx=this.vy=0,this.on=!1}place(t,e){let o=t.pts[0],s=t.pts[t.pts.length-1];this.a=o,this.b=s,this.ex=e.W/2,this.ey=e.H-e.vh/2,this.D=e.D,this.R=Math.abs(s[1]-o[1])*.1,this.top=o[1]-40,this.bottom=s[1]+260,this.line.fill(Mt,1)}pull(t,e,o){this.ox=t,this.oy=e,this.k=o}update(t,e){let{a:o,b:s,R:n,ox:i,oy:a,k:r}=this,l=s[0]+i,f=s[1]+a,d=this.line.at,c=Math.max(1,Math.ceil(t/.008)),u=t/c;for(let x=0;x<c;x++)this.vx+=((i*.5-this.mx)*150-this.vx*4.2)*u,this.vy+=((a*.5-this.my)*190-this.vy*4.6)*u,this.mx+=this.vx*u,this.my+=this.vy*u;let v=(this.mx-i*.5)*(1-r*.6)+Math.sin(e*.8)*2.2*(1-r),p=(this.my-a*.5)*(1-r*.6),m=n*Math.pow(1-r,.75)+.4,w=3;for(let x=0;x<Mt;x++){let g=x/(Mt-1),y=M((g-.07)/.86,0,1),A=4*g*(1-g),F=m*S(0,.09,y)*S(1,.91,y),et=y*hi*W+Math.PI/2,G=this.line.o(x),N=E(o[0],l,g)+v*A,it=E(o[1],f,g)+p*A,ot=(w+F)/this.D;d[G]=N-(N-this.ex)*ot+Math.cos(et)*F,d[G+1]=it-(it-this.ey)*ot+Math.sin(et)*F*ci*(1-r),d[G+2]=w+F+Math.sin(et)*F,d[G+3]=g*1e3}this.line.moved(0,Mt-1)}draw(t,e,o){o>.001&&this.line.draw(0,Mt-1,t,e,o>.998?1e9:o*1e3)}};var ht=3,$t=class{build(t){this.g=t;let e=this.m=Math.ceil(t.n/ht)+1,o=this.born;["ox","oy","oz","vx","vy","vz"].forEach(s=>{this[s]=new Float32Array(e)}),this.free=new Float32Array(e).map((s,n)=>t.free[Math.min(t.n-1,n*ht)]),this.born=new Float32Array(e).fill(-1),o&&this.born.set(o.subarray(0,e)),this.live=0,this.tip=0}passed(t,e){let{born:o,g:s,m:n}=this,i=Math.min(n,Math.floor(t/(s.step*ht)));for(let a=i-1;a>=0&&o[a]<0;a--)o[a]=this.old?e:e-99;for(let a=i;a<n&&o[a]>=0;a++)o[a]=-1;this.tip=t,this.old=!0}step(t,e,o,s,n){let{ox:i,oy:a,oz:r,vx:l,vy:f,vz:d,free:c,g:u}=this,v=ht*u.step,p=760*760/(v*v),m=Math.max(1,Math.ceil(t/.008)),w=t/m,x=70;e=Math.max(1,Math.floor(e/ht)),o=Math.min(this.m-2,Math.ceil(o/ht)),this.live=0;for(let g=0;g<m;g++){for(let y=e;y<=o;y++){if(c[y]<.01){i[y]=a[y]=r[y]=l[y]=f[y]=d[y]=0;continue}let A=p*(i[y-1]-2*i[y]+i[y+1])-30*i[y]-2.2*l[y],F=p*(a[y-1]-2*a[y]+a[y+1])-30*a[y]-2.2*f[y],et=p*(r[y-1]-2*r[y]+r[y+1])-30*r[y]-2.2*d[y];if(s){let G=Math.min(u.n-1,y*ht),N=n.seen(u.x[G]+i[y],u.y[G]+a[y],u.z[G]),it=N[0]-s.x,ot=N[1]-s.y,_t=Math.hypot(it,ot);if(_t<x){let Kt=(1-_t/x)*c[y];A+=(s.vx*15+it/(_t+6)*2600)*Kt,F+=(s.vy*15+ot/(_t+6)*2600)*Kt,et-=Math.hypot(s.vx,s.vy)*9*Kt}}l[y]=M(l[y]+A*w,-1600,1600),f[y]=M(f[y]+F*w,-1600,1600),d[y]=M(d[y]+et*w,-1600,1600)}for(let y=e;y<=o;y++)i[y]=M(i[y]+l[y]*w,-80,80),a[y]=M(a[y]+f[y]*w,-80,80),r[y]=M(r[y]+d[y]*w,-90,90)}for(let g=e;g<=o;g++)this.live=Math.max(this.live,Math.abs(l[g])+Math.abs(f[g])+Math.abs(d[g]))}write(t,e,o,s){let{ox:n,oy:i,oz:a,free:r,born:l,g:f}=this,d=t.at,c=m=>{let w=(s-l[m])/.26;return l[m]<0||w>14?0:w*Math.exp(1-w)*r[m]},u=-1,v=0,p=0;for(let m=e;m<=o;m++){let w=m/ht,x=Math.min(this.m-2,w|0),g=w-x,y=t.o(m),A=m*f.step,F=E(r[x],r[x+1],g),et=E(n[x],n[x+1],g),G=E(i[x],i[x+1],g),N=E(a[x],a[x+1],g);if(F>.01){x!==u&&(u=x,v=c(x),p=c(x+1));let it=E(v,p,g)*S(0,150,this.tip-A),ot=F*3.2;et+=Math.sin(A*.017+1.3)*16*it+Math.sin(s*.62+A*.006)*ot,G+=(Math.sin(A*.0135)+.35*Math.sin(A*.029+4))*20*it+Math.sin(s*.5+A*.0085+1.3)*ot,N+=Math.sin(A*.012+2.1)*70*it+Math.sin(s*.44+A*.0075)*ot*3.4}N<0&&f.z[m]>1.5&&(N=E(Math.max(1.5-f.z[m],N),N,f.deep[m])),d[y]=f.x[m]+et,d[y+1]=f.y[m]+G,d[y+2]=f.z[m]+N}}};var Ee=document.documentElement,vt=document.querySelector("main"),ft=window.portfolioThread,le=window.matchMedia("(hover: none)").matches,li=window.matchMedia("(prefers-reduced-motion: reduce)").matches,jt=h=>document.getElementById(h),b,C,Pt,Ft,mt,lt,Lt,T,tt,$=null,B=null,Rt=new $t,dt=0,Re=0,ct=0,ne=0,re=0,Xt=null,he="";function ui(h){let t=Math.round;return[h.total,h.heroEnd,vt.clientWidth,vt.scrollHeight,window.innerHeight].map(t).join()+h.figs.map(e=>e.id+[e.start,e.end,e.pts[0][0],e.pts[0][1]].map(t)).join(";")+(h.textBoxes||[]).map(e=>e.map(t).join()).join(";")}function fi(h){let t=ui(h);if($=h,t===he)return;he=t,b.layout();let{figSpin:e,engine:o,coil:s}=$.figById,n=($.gaps||[]).slice(),i=vt.getBoundingClientRect();if(Ft.draw(["heroL1","heroL2"].map(jt),i,ft.ascentOf,b.dpr),mt.on=!!e,e&&(mt.place(e,M(b.W*.104,90,190),b.W),n.push({start:e.start+7,end:E(e.start,e.end,Ht)})),lt.place(document.querySelector(".skillmap__lines"),b),tt.on=!!s,T.on=!!o,s&&(tt.place(s,b),n.push({start:s.start+7,end:$.total+99})),B=ye($,b,C.max,n,o),o){let a=jt("engine").getBoundingClientRect();T.place({x:a.left-i.left,y:a.top-i.top,w:a.width,h:a.height},i),T.i0=Math.ceil(o.start/B.step),T.i1=Math.floor(o.end/B.step)}C.plan(B),Rt.build(B),X()}var L={x:0,y:0,vx:0,vy:0,seen:-1e9};function di(){le||window.addEventListener("pointermove",h=>{let t=performance.now(),e=Math.max(8,t-L.seen)/1e3;e<.2&&(L.vx=E(L.vx,(h.clientX-L.x)/e,.5),L.vy=E(L.vy,(h.clientY-L.y)/e,.5)),L.x=h.clientX,L.y=h.clientY,L.seen=t,b.look.tx=(h.clientX/window.innerWidth-.5)*2,b.look.ty=(h.clientY/window.innerHeight-.5)*2,X()},{passive:!0})}function mi(h){let t=0,e=0;h.setAttribute("data-cursor","Drag"),h.addEventListener("pointerdown",s=>{s.button||(T.held=!0,T.vyaw=T.vpitch=0,t=s.clientX,e=s.clientY,h.setPointerCapture(s.pointerId),h.classList.add("is-held"))}),h.addEventListener("pointermove",s=>{T.held&&(T.grab((s.clientX-t)*.008,s.pointerType==="touch"?0:(s.clientY-e)*.006),t=s.clientX,e=s.clientY)});let o=()=>{T.held=!1,h.classList.remove("is-held")};h.addEventListener("pointerup",o),h.addEventListener("pointercancel",o)}function pi(){document.querySelectorAll(".skill").forEach(h=>h.addEventListener("pointerenter",()=>{if(!lt.on)return;let t=(h.querySelector(".skill__dot")||h).getBoundingClientRect(),e=vt.getBoundingClientRect();lt.pluck(t.left+t.width/2-e.left,t.top+t.height/2-e.top),X()}))}var X=()=>{re=12},be=-1,oe=0,Et={x:0,y:0,on:!1},k={uFocus:[.01,.006],uInk:[1,.231,.071],uName:0},se=h=>M((dt-h.start)/Math.max(1,h.end-h.start),0,1);function Te(h){let t=M((h-ne)/1e3,.001,.05);if(ne=h,ct+=t,Xt&&(fi(Xt),Xt=null),!$||!B)return!1;let e=window.scrollY,o=b.look,s=1-Math.exp(-t*5);e!==be&&(be=e,X()),o.x+=(o.tx-o.x)*s,o.y+=(o.ty-o.y)*s,(Math.abs(o.tx-o.x)+Math.abs(o.ty-o.y)>.002||Rt.live>.6)&&X();let n=e-b.top-80,i=n+b.vh+160,a=Math.min(B.n-1,Math.ceil((dt+pt.long)/B.step)+1),r=-1,l=-1,f=!1;for(let A=0;A<=a;A+=8)B.py[A]>n&&B.py[A]<i&&(r<0&&(r=A),l=A,f=f||B.free[A]>.05);let d=A=>A.on&&A.top<i&&A.bottom>n,c=d(mt),u=d(lt),v=d(T),p=d(tt);if((f||c||u||v||p)&&X(),re<=0)return!1;re--,b.aim(e);let m=!le&&performance.now()-L.seen<400,w={x:L.x-b.left,y:L.y+e-b.top,vx:L.vx,vy:L.vy};if(r>=0&&(r=Math.max(0,r-8),l=Math.min(a,l+8),Rt.passed(dt,ct),Rt.step(t,r,l,m?w:null,b),L.vx*=Math.exp(-t*9),L.vy*=Math.exp(-t*9),Rt.write(C,r,l,ct)),v){let A=T.box.y+b.top-b.vh*.92,F=M((e-A)/(b.vh*.66),0,1);T.update(t,ct,F,se($.figById.engine),o),r>=0&&T.belt(C,B,r,l),T.wrap.classList.toggle("is-built",F>.97)}r>=0&&C.moved(r,l),p&&tt.update(t,ct),u&&m&&Et.on&&lt.brush(Et.x,Et.y,w.x,w.y,b),Et.x=w.x,Et.y=w.y,Et.on=m,oe+=((v?120*T.k:0)-oe)*s,Pt.follow(C,B,$,dt,pt),b.clear(),Ft.bind(),Object.assign(k,{uEye:b.eye,uView:b.view,uFall:[.26-o.x*.2,.44-o.y*.18],uRadius:pt.radius,uDrawn:dt,uShade:.62,uNameBox:Ft.box,uFocal:oe});let x=c?Math.min(1,se($.figById.figSpin)*1.15):0,g=p?se($.figById.coil):0,{gl:y}=b;return y.blendEquation(y.MAX),c&&mt.draw(2,k,x,ct,w),p&&tt.draw(2,k,g),r>=0&&(C.draw(r,l,2,k),Pt.draw(2,k)),y.blendEquation(y.FUNC_ADD),v&&(Lt.start(b.eye),T.draw(Lt),Lt.draw(k)),r>=0&&(C.draw(r,l,1,k),C.draw(r,l,0,k),Pt.draw(0,k)),p&&(tt.draw(1,k,g),tt.draw(0,k,g)),c&&mt.draw(0,k,x,ct,w),u&&lt.draw(k,Re,t,ct),!0}var H={n:0,sum:0,level:0},ce=/[?&]3d\b/.test(location.search);function vi(h){if(h>250)return;if(H.n++,H.sum+=h,H.n>20&&H.sum/H.n>90&&!ce){St();return}if(H.n<70)return;let t=H.sum/H.n;if(H.n=H.sum=0,!(t<27)){if(H.level++,H.level===1)b.sharp=1.25;else if(H.level===2)b.sharp=1;else if(t>50&&!ce){St();return}b.layout()}}var ue=!1,ae=0;function Pe(h){if(!ue)return;let t;try{t=Te(h)}catch(e){console.error(e),St();return}t&&ae&&vi(h-ae),ae=h,requestAnimationFrame(Pe)}function St(){ue=!1,Ee.classList.remove("has-stage"),b.canvas.remove(),ft.detach()}var pt={};function Me(){let h=vt.clientWidth;pt.radius=M(h*78e-5,.95,1.35),pt.long=M(h*.058,52,96),pt.wide=M(h*.0015,1.7,2.6)}function yi(){if(!ft||!vt||!jt("heroL1")||li){ft&&ft.skip();return}let h=/[?&]still\b/.test(location.search);try{b=new It(vt,{touch:le,anyway:ce||h});let e=b.gl;C=new at(e,9e3),Pt=new kt(e),Ft=new Bt(e),mt=new Ct(e),lt=new Nt(e,C),tt=new qt(e,C),Lt=new Ut(e)}catch{ft.skip();return}let t=document.querySelector(".engine-wrap");if(T=new Yt(Array.from(t.querySelectorAll(".ecall"))),T.wrap=t,Me(),jt("thread").after(b.canvas),Ee.classList.add("has-stage"),di(),mi(t),pi(),window.addEventListener("resize",()=>{Me(),he=""}),b.canvas.addEventListener("webglcontextlost",St),ft.attach({plan(e){Xt=e,X()},drawn(e){dt=e,X()},half(e){Re=e,X()},pull(e,o,s){tt.pull(e,o,s),X()}}),h){window.stage3d={stage:b,thread:C,needle:Pt,fibres:mt,strings:lt,pen:Lt,engine:T,coil:tt,name:Ft,motion:Rt,ptr:L,frame:Te,wake:X,stop:St,shared:k,size:pt,get geo(){return B},get T(){return $},setDrawn(e){dt=e}};return}ue=!0,requestAnimationFrame(e=>{ne=e,Pe(e)})}yi();
