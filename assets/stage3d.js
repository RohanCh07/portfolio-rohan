var G=Math.PI*2,M=(c,t,e)=>Math.min(e,Math.max(t,c)),E=(c,t,e)=>c+(t-c)*e,P=(c,t,e)=>{let o=M((e-c)/(t-c),0,1);return o*o*(3-2*o)},fe=c=>(c=M(c,0,1),c<.5?4*c*c*c:1-Math.pow(-2*c+2,3)/2);var It=class{constructor(t,{touch:e,anyway:o}){this.main=t,this.touch=e;let a=this.canvas=document.createElement("canvas");a.className="stage3d",a.setAttribute("aria-hidden","true");let n=this.gl=a.getContext("webgl2",{alpha:!0,antialias:!1,depth:!0,stencil:!1,premultipliedAlpha:!0,powerPreference:"high-performance",failIfMajorPerformanceCaveat:!o});if(!n)throw new Error("no WebGL 2 here");n.enable(n.BLEND),n.blendFunc(n.ONE,n.ONE_MINUS_SRC_ALPHA),n.enable(n.DEPTH_TEST),n.depthFunc(n.LEQUAL),n.clearColor(0,0,0,0),this.look={x:0,y:0,tx:0,ty:0},this.eye=[0,0,1e3],this.view=[1,1,0,1],this.sharp=2}layout(){let t=this.main.getBoundingClientRect();this.top=t.top+window.scrollY,this.left=t.left+window.scrollX,this.W=this.main.clientWidth,this.H=this.main.scrollHeight,this.vh=this.touch&&this.lastW===this.W?Math.max(this.vh,window.innerHeight):window.innerHeight,this.lastW=this.W,this.D=Math.max(1e3,this.vh*1.3);let e=this.over=Math.round(this.vh*(this.touch?.3:.08));this.CH=Math.min(this.H,this.vh+e*2);let o=this.dpr=Math.min(window.devicePixelRatio||1,this.sharp),a=Math.round(this.W*o),n=Math.round(this.CH*o),i=this.canvas;(i.width!==a||i.height!==n)&&(i.width=a,i.height=n,i.style.width=this.W+"px",i.style.height=this.CH+"px")}aim(t){let{W:e,vh:o,look:a}=this,n=this.y0=M(t-this.top-this.over,0,this.H-this.CH);this.canvas.style.transform=`translate3d(0,${n}px,0)`,this.eye[0]=e/2+a.x*e*.13,this.eye[1]=t-this.top+o/2+a.y*o*.15,this.eye[2]=this.D,this.view[0]=e,this.view[1]=this.CH,this.view[2]=n,this.view[3]=this.dpr}clear(){let{gl:t,canvas:e}=this;t.viewport(0,0,e.width,e.height),t.depthMask(!0),t.colorMask(!0,!0,!0,!0),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT)}seen(t,e,o){let[a,n,i]=this.eye,s=i/(i-o);return[a+(t-a)*s,n+(e-n)*s,s]}};var _=class{constructor(t,e,o){this.gl=t,this.id=t.createProgram(),this.parts=[[t.VERTEX_SHADER,e],[t.FRAGMENT_SHADER,o]].map(([a,n])=>{let i=t.createShader(a);return t.shaderSource(i,`#version 300 es
precision highp float;
precision highp int;
`+n),t.compileShader(i),t.attachShader(this.id,i),i}),t.linkProgram(this.id)}use(t){let{gl:e}=this;return this.uniforms||this.ready(),e.useProgram(this.id),t&&this.set(t),this}ready(){let{gl:t}=this;if(!t.getProgramParameter(this.id,t.LINK_STATUS))throw new Error("3D layer: "+(this.parts.map(e=>t.getShaderInfoLog(e)).join(`
`)||t.getProgramInfoLog(this.id)));this.uniforms={};for(let e=t.getProgramParameter(this.id,t.ACTIVE_UNIFORMS)-1;e>=0;e--){let o=t.getActiveUniform(this.id,e);this.uniforms[o.name.replace("[0]","")]={at:t.getUniformLocation(this.id,o.name),type:o.type}}}set(t){let{gl:e}=this;for(let o in t){let a=this.uniforms[o],n=t[o];!a||n===void 0||(a.type===e.FLOAT?e.uniform1f(a.at,n):a.type===e.INT||a.type===e.SAMPLER_2D||a.type===e.BOOL?e.uniform1i(a.at,n):a.type===e.FLOAT_VEC2?e.uniform2fv(a.at,n):a.type===e.FLOAT_VEC3?e.uniform3fv(a.at,n):a.type===e.FLOAT_VEC4?e.uniform4fv(a.at,n):a.type===e.FLOAT_MAT3&&e.uniformMatrix3fv(a.at,!1,n))}}};function I(c,t,e){let o=c.createBuffer();return c.bindBuffer(c.ARRAY_BUFFER,o),c.bufferData(c.ARRAY_BUFFER,t,e||c.STATIC_DRAW),o}var Dt=new Float32Array([0,-1,1,-1,0,1,1,1]);var V=`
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
`,Se=1,at=class{constructor(t,e,o){this.gl=t,this.max=e,this.count=0,this.at=new Float32Array((e+3)*4),this.how=new Float32Array((e+3)*4),this.program=o?o.program:new _(t,Le,Fe),this.vao=t.createVertexArray(),t.bindVertexArray(this.vao),I(t,Dt),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0),this.atBuf=I(t,this.at,t.DYNAMIC_DRAW),this.howBuf=I(t,this.how,t.STATIC_DRAW);for(let a=1;a<=6;a++)t.enableVertexAttribArray(a),t.vertexAttribDivisor(a,1);t.bindVertexArray(null)}o(t){return(t+Se)*4}plan(t){let{gl:e,how:o,at:a}=this;this.count=t.n;for(let n=0;n<t.n;n++){let i=this.o(n);a[i]=t.x[n],a[i+1]=t.y[n],a[i+2]=t.z[n],a[i+3]=n*t.step,o[i]=t.shown[n],o[i+1]=t.under[n],o[i+2]=t.paper[n]}this.moved(0,t.n-1),e.bindBuffer(e.ARRAY_BUFFER,this.howBuf),e.bufferSubData(e.ARRAY_BUFFER,0,o)}fill(t,e){let{gl:o,how:a}=this;this.count=t;for(let n=0;n<t+3;n++)a[n*4]=1,a[n*4+1]=0,a[n*4+2]=e;o.bindBuffer(o.ARRAY_BUFFER,this.howBuf),o.bufferSubData(o.ARRAY_BUFFER,0,a)}moved(t,e){let{gl:o,at:a}=this,n=Math.max(0,t),i=Math.min(this.count-1,e);if(o.bindBuffer(o.ARRAY_BUFFER,this.atBuf),n===0&&i===this.count-1){let s=this.o(i);for(let r=0;r<4;r++)a[r]=a[4+r],a[s+4+r]=a[s+8+r]=a[s+r];o.bufferSubData(o.ARRAY_BUFFER,0,a,0,s+12);return}o.bufferSubData(o.ARRAY_BUFFER,this.o(n)*4,a,this.o(n),(i-n+1)*4)}point(t,e,o){let a=Math.min(this.count-1.001,Math.max(0,t/e)),n=a|0,i=a-n,s=this.o(n),r=this.at;for(let l=0;l<3;l++)o[l]=r[s+l]+(r[s+4+l]-r[s+l])*i;return o}draw(t,e,o,a,n){if(e<=t)return;let{gl:i}=this;this.program.use(a).set({uPass:o,uDrawn:n}),i.bindVertexArray(this.vao),i.bindBuffer(i.ARRAY_BUFFER,this.atBuf);for(let s=0;s<4;s++)i.vertexAttribPointer(1+s,4,i.FLOAT,!1,16,(this.o(t)-4+s*4)*4);i.bindBuffer(i.ARRAY_BUFFER,this.howBuf);for(let s=0;s<2;s++)i.vertexAttribPointer(5+s,4,i.FLOAT,!1,16,(this.o(t)+s*4)*4);i.depthMask(o===1),i.colorMask(o!==1,o!==1,o!==1,o!==1),o===2?i.disable(i.DEPTH_TEST):i.enable(i.DEPTH_TEST),i.drawArraysInstanced(i.TRIANGLE_STRIP,0,4,e-t),i.colorMask(!0,!0,!0,!0),i.depthMask(!0),i.enable(i.DEPTH_TEST)}};var _e=V+`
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
`,kt=class{constructor(t){this.gl=t,this.program=new _(t,_e,Ie),this.vao=t.createVertexArray(),this.a=[0,0,0],this.b=[0,0,0]}follow(t,e,o,a,n){let i=a+n.long,s=e.handed.some(h=>a>h.start-3&&a<h.end+3);if(this.on=a>6&&a<o.total-n.long*.4&&!s,!this.on)return!1;t.point(a,e.step,this.a),t.point(Math.min(o.total,i),e.step,this.b);let r=this.b.map((h,u)=>h-this.a[u]),l=Math.hypot(...r)||1,f=n.long*.082;for(let h=0;h<3;h++){let u=r[h]/l;this.b[h]=this.a[h]+u*(n.long-f),this.a[h]-=u*f}let d=Math.min(e.n-1,Math.round((a+n.long*.4)/e.step));return this.clip=e.under[d],this.pale=e.paper[d],this.long=n.long,this.wide=n.wide,!0}draw(t,e){if(!this.on)return;let{gl:o}=this;this.program.use(e).set({uPass:t,uEyeEnd:this.a,uTip:this.b,uWide:this.wide,uLong:this.long,uClip:this.clip,uPale:this.pale}),o.bindVertexArray(this.vao),t===2&&o.disable(o.DEPTH_TEST),o.depthMask(!1),o.drawArrays(o.TRIANGLE_STRIP,0,4),o.depthMask(!0),o.enable(o.DEPTH_TEST)}};var Bt=class{constructor(t){this.gl=t,this.canvas=document.createElement("canvas"),this.pen=this.canvas.getContext("2d",{willReadFrequently:!0}),this.tex=t.createTexture(),this.box=[0,0,1,1],this.letters=[]}draw(t,e,o,a){let n=this.letters=t.flatMap(m=>ke(m,e,o(m)));if(!n.length)return;let i=40,s=Math.floor(Math.min(...n.map(m=>m.x))-i),r=Math.floor(Math.min(...n.map(m=>m.y-m.size))-i),l=Math.ceil(Math.max(...n.map(m=>m.x+m.w))+i),f=Math.ceil(Math.max(...n.map(m=>m.y))+De(n)+i),{canvas:d,pen:h,gl:u}=this,v=l-s,p=f-r;d.width=Math.round(v*a),d.height=Math.round(p*a),this.box=[s,r,v,p],this.dpr=a,h.fillStyle="#000",h.fillRect(0,0,d.width,d.height),h.setTransform(a,0,0,a,-s*a,-r*a),h.fillStyle="#fff",h.textBaseline="alphabetic",n.forEach(m=>{h.font=m.font,h.fillText(m.ch,m.x,m.y)}),h.setTransform(1,0,0,1,0,0),u.activeTexture(u.TEXTURE0),u.bindTexture(u.TEXTURE_2D,this.tex),u.pixelStorei(u.UNPACK_ALIGNMENT,1),u.texImage2D(u.TEXTURE_2D,0,u.R8,u.RED,u.UNSIGNED_BYTE,d),u.generateMipmap(u.TEXTURE_2D),u.texParameteri(u.TEXTURE_2D,u.TEXTURE_MIN_FILTER,u.LINEAR_MIPMAP_LINEAR),u.texParameteri(u.TEXTURE_2D,u.TEXTURE_WRAP_S,u.CLAMP_TO_EDGE),u.texParameteri(u.TEXTURE_2D,u.TEXTURE_WRAP_T,u.CLAMP_TO_EDGE),this.top=Math.min(...n.map(m=>m.y-m.size*.72)),this.bottom=Math.max(...n.map(m=>m.y))}bind(){let{gl:t}=this;t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,this.tex)}},De=c=>Math.max(...c.map(t=>t.size))*.25;function ke(c,t,e){let o=getComputedStyle(c),a=parseFloat(o.fontSize),n=document.createRange(),i=[],s=0,r=0,l=c;for(;l;)s+=l.offsetLeft,r+=l.offsetTop,l=l.offsetParent;let f=c.getBoundingClientRect(),d=f.left+window.scrollX-s,h=f.top+window.scrollY-r,u=c.firstChild,v=o.textTransform==="uppercase";for(let p=0;p<u.data.length;p++){if(!u.data[p].trim())continue;n.setStart(u,p),n.setEnd(u,p+1);let m=n.getBoundingClientRect();i.push({ch:v?u.data[p].toUpperCase():u.data[p],font:`${o.fontWeight} ${a}px ${o.fontFamily}`,size:a,x:m.left-d-t.left,y:m.top-h+e*a-t.top,w:m.width})}return i}var Ht=.84,de=96,Qt=150,Be=22,He=V+`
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
`,Ct=class{constructor(t){this.gl=t,this.program=new _(t,He,Ce),this.patch=new _(t,Ne,Ve),this.vao=t.createVertexArray(),t.bindVertexArray(this.vao);let e=7,o=new Float32Array(de*4).map(()=>(e=e*16807%2147483647,e/2147483647));I(t,o),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,4,t.FLOAT,!1,0,0),t.vertexAttribDivisor(0,1),t.bindVertexArray(null),this.hand=[0,0,0]}place(t,e,o){this.from=t.pts[0],this.to=t.pts[t.pts.length-1],this.wide=e,this.top=this.from[1]-e*.5,this.bottom=this.to[1]+e*.6,this.facing=[o/2,(this.from[1]+this.to[1])/2]}draw(t,e,o,a,n){if(o<=0)return;let{gl:i,hand:s}=this;if(s[2]+=((n?1:0)-s[2])*.08,n&&(s[0]=n.x,s[1]=n.y),this.program.use(e).set({uPass:t,uFrom:this.from,uTo:this.to,uFacing:this.facing,uTime:a,uGrown:o,uWide:this.wide,uHand:s,uFocal:this.wide*1.2}),i.bindVertexArray(this.vao),i.disable(i.DEPTH_TEST),i.depthMask(!1),i.drawArraysInstanced(i.TRIANGLE_STRIP,0,(Qt+1)*2,t===2?Be:de),t===2){let{from:r,to:l,wide:f}=this,[d,h]=e.uFall,u=r[1]+(l[1]-r[1])*.27;this.patch.use(e).set({uPatch:[r[0]+d*f*1.1,u+h*f*1.1,f*1.5,f*1.25],uShade:.15*Math.min(1,o*2.5)}),i.drawArrays(i.TRIANGLE_STRIP,0,4)}i.enable(i.DEPTH_TEST),i.depthMask(!0)}};var nt=144,pe=24,yt=260,ze=V+`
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
`,Nt=class{constructor(t,e){this.gl=t,this.program=new _(t,ze,Ue),this.vao=t.createVertexArray(),t.bindVertexArray(this.vao);let o=11,a=this.list=new Float32Array(nt*2);for(let n=0;n<nt;n++)o=o*16807%2147483647,a[n*2]=((n+.5)/nt-.5)*G,a[n*2+1]=o/2147483647;I(t,a),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0),t.vertexAttribDivisor(0,1),this.loud=new Float32Array(nt),this.loudBuf=I(t,this.loud,t.DYNAMIC_DRAW),t.enableVertexAttribArray(1),t.vertexAttribPointer(1,1,t.FLOAT,!1,0,0),t.vertexAttribDivisor(1,1),t.bindVertexArray(null),this.sides=[-1,1].map(()=>new at(t,yt,e)),this.turn=2.25,this.on=!1}place(t,e){if(this.on=!!t&&window.innerWidth>1100&&t.getClientRects().length>0,!this.on)return;let o=t.getScreenCTM(),a=e.main.getBoundingClientRect(),n=330*o.d;this.ring=[500*o.a+o.e-a.left,350*o.d+o.f-a.top,n],this.top=this.ring[1]-n,this.bottom=this.ring[1]+n,this.sides.forEach((i,s)=>{i.fill(yt,0);for(let r=0;r<yt;r++){let l=r/(yt-1),f=l*Math.PI*(s?1:-1),d=i.o(r),h=i.at;h[d]=this.ring[0]+Math.sin(f)*n,h[d+1]=this.ring[1]-Math.cos(f)*n,h[d+2]=0,h[d+3]=l*1e3}i.moved(0,yt-1)})}pluck(t,e){let o=Math.atan2(t-this.ring[0],this.ring[1]-e);for(let a=0;a<nt;a++){let n=Math.sin((this.list[a*2]-o)/2);this.loud[a]=Math.max(this.loud[a],.9*Math.exp(-n*n*420))}}brush(t,e,o,a,n){let{ring:i,turn:s,list:r,loud:l}=this,f=Math.min(1,Math.hypot(o-t,a-e)/24);for(let d=0;d<nt;d++){let h=r[d*2],u=h+s,v=n.seen(i[0]+i[2]*Math.sin(h),i[1]-i[2]*Math.cos(h),0),p=n.seen(i[0]+i[2]*Math.sin(u),i[1]-i[2]*Math.cos(u),-i[2]*me),m=(x,w)=>(p[0]-v[0])*(w-v[1])-(p[1]-v[1])*(x-v[0]),g=(x,w)=>(o-t)*(w-e)-(a-e)*(x-t);m(t,e)*m(o,a)<0&&g(v[0],v[1])*g(p[0],p[1])<0&&(l[d]=Math.max(l[d],.35+.65*f))}}draw(t,e,o,a){if(e<=.002)return;let{gl:n,ring:i,loud:s}=this,r=Math.exp(-o*2.4);for(let l=0;l<nt;l++)s[l]=s[l]<.01?0:s[l]*r;this.turn=2.25+Math.sin(a*.16)*.4,this.program.use(t).set({uPass:0,uRing:i,uTime:a,uDeep:i[2]*me,uHalf:e*1.16,uTurn:this.turn,uPale:[.945,.933,.902]}),n.bindVertexArray(this.vao),n.bindBuffer(n.ARRAY_BUFFER,this.loudBuf),n.bufferSubData(n.ARRAY_BUFFER,0,s),n.disable(n.DEPTH_TEST),n.depthMask(!1),n.drawArraysInstanced(n.TRIANGLE_STRIP,0,(pe+1)*2,nt),n.enable(n.DEPTH_TEST),n.depthMask(!0);for(let l of this.sides)for(let f of[1,0])l.draw(0,yt-1,f,t,e>.998?1e9:e*1e3)}},me=1.5;var Vt=0,Zt=1,Jt=2,Ot=3,Tt=4,Oe=V+`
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
`,We=j+`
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
`,Ge=V+`
  layout(location = 0) in vec4 aPoint;         // x, y, z and how light the face is
  out float vLight;
  void main() { vLight = aPoint.w; vLine = vec3(0.0); vPage = vec2(0.0); vRun = vec3(0.0); vSide = vec2(0.0); vHigh = aPoint.z; gl_Position = onCanvas(seen(aPoint.xyz)); }
`,Ye=`
  uniform vec3 uGround;
  in float vLight;
  out vec4 colour;
  void main() { colour = vec4(uGround + vLight, 1.0); }
`,qe=9e3,$e=1400,ve=4e3,zt=class{constructor(t,e){this.gl=t,this.max=e,this.n=0,this.at=new Float32Array(e*4),this.how=new Float32Array(e*4),this.vao=t.createVertexArray(),t.bindVertexArray(this.vao),I(t,Dt),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0),this.atBuf=I(t,this.at,t.DYNAMIC_DRAW);for(let o=0;o<4;o++)t.enableVertexAttribArray(1+o),t.vertexAttribPointer(1+o,4,t.FLOAT,!1,16,o*16),t.vertexAttribDivisor(1+o,1);this.howBuf=I(t,this.how,t.DYNAMIC_DRAW);for(let o=0;o<2;o++)t.enableVertexAttribArray(5+o),t.vertexAttribPointer(5+o,4,t.FLOAT,!1,16,16+o*16),t.vertexAttribDivisor(5+o,1);t.bindVertexArray(null)}push(t,e,o,a,n,i,s,r){if(this.n>=this.max)return;let l=this.n++*4,f=this.at,d=this.how;f[l]=t,f[l+1]=e,f[l+2]=o,f[l+3]=a,d[l]=n,d[l+1]=i,d[l+2]=s,d[l+3]=r}again(){let t=(this.n-1)*4,e=this.at;this.push(e[t],e[t+1],e[t+2],e[t+3],0,0,0,0)}draw(){let{gl:t,n:e}=this;e<4||(t.bindBuffer(t.ARRAY_BUFFER,this.atBuf),t.bufferSubData(t.ARRAY_BUFFER,0,this.at,0,e*4),t.bindBuffer(t.ARRAY_BUFFER,this.howBuf),t.bufferSubData(t.ARRAY_BUFFER,0,this.how,0,e*4),t.bindVertexArray(this.vao),t.drawArraysInstanced(t.TRIANGLE_STRIP,0,4,e-3))}},Ut=class{constructor(t){this.gl=t,this.program=new _(t,Oe,We),this.filler=new _(t,Ge,Ye),this.lines=new zt(t,qe),this.tubes=new zt(t,$e),this.faces=new Float32Array(ve*4),this.vao=t.createVertexArray(),t.bindVertexArray(this.vao),this.faceBuf=I(t,this.faces,t.DYNAMIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,4,t.FLOAT,!1,0,0),t.bindVertexArray(null),this.m=[1,0,0,0,0,1,0,0,0,0,1,0],this.p=[0,0,0],this.width=.75,this.strong=1}start(t){this.lines.n=this.tubes.n=this.nf=0,this.eye=t,this.strong=1}move(t){this.m=t,this.scale=Math.hypot(t[0],t[4],t[8])}put(t,e,o){let a=this.m,n=this.p;return n[0]=a[0]*t+a[1]*e+a[2]*o+a[3],n[1]=a[4]*t+a[5]*e+a[6]*o+a[7],n[2]=a[8]*t+a[9]*e+a[10]*o+a[11],n}face(t,e){let o=this.faces,a=[],n=t.length/3;if(!(this.nf+(n-2)*3>ve)){for(let i=0;i<n;i++)a.push(this.put(t[i*3],t[i*3+1],t[i*3+2]).slice());if(e===void 0){let i=a[1].map((h,u)=>h-a[0][u]),s=a[n-1].map((h,u)=>h-a[0][u]),r=i[1]*s[2]-i[2]*s[1],l=i[2]*s[0]-i[0]*s[2],f=i[0]*s[1]-i[1]*s[0],d=(Math.hypot(r,l,f)||1)*(f<0?-1:1);e=.075*Math.max(0,(-.42*r-.62*l+.5*f)/d)}for(let i=1;i<n-1;i++)for(let s of[a[0],a[i],a[i+1]]){let r=this.nf++*4;o[r]=s[0],o[r+1]=s[1],o[r+2]=s[2],o[r+3]=e}}}edge(t,e,o,a,n,i,s=Vt){let r=this.lines,l=this.width,f=this.strong,d=this.put(t,e,o).slice(),h=this.put(a,n,i),u=Math.hypot(h[0]-d[0],h[1]-d[1],h[2]-d[2]);r.push(d[0],d[1],d[2],0,l,s,f,0),r.push(d[0],d[1],d[2],0,l,s,f,1),r.push(h[0],h[1],h[2],u,l,s,f,1),r.push(h[0],h[1],h[2],u,l,s,f,0)}outline(t){let e=t.length;for(let o=0;o<e;o+=3){let a=(o+3)%e;this.edge(t[o],t[o+1],t[o+2],t[a],t[a+1],t[a+2])}}curve(t,e=0,o=Vt){let a=e?this.tubes:this.lines,n=e?e*this.scale:this.width,i=e?Jt:o,s=0,r=null;for(let l=0;l<t.length;l+=3){let f=this.put(t[l],t[l+1],t[l+2]);r&&(s+=Math.hypot(f[0]-r[0],f[1]-r[1],f[2]-r[2])),l||a.push(f[0],f[1],f[2],0,n,i,this.strong,0),a.push(f[0],f[1],f[2],s,n,i,this.strong,1),r=f.slice()}a.again()}circle(t,e,o,a,n,i,{fill:s=!1,line:r=!0,light:l,kind:f=Vt,n:d=40}={}){if(r&&this.bow([t,e,o],a,n,i,0,Math.PI,d,f),!s)return;let h=[];for(let u=0;u<24;u++){let v=u/24*G,p=Math.cos(v)*a,m=Math.sin(v)*a;h.push(t+n[0]*p+i[0]*m,e+n[1]*p+i[1]*m,o+n[2]*p+i[2]*m)}this.face(h,l)}bow(t,e,o,a,n,i,s=40,r=Vt){let l=this.lines,f=this.strong;s=Math.max(6,Math.ceil(s*i/Math.PI));let d=0,h,u,v;for(let p=-1;p<=s+1;p++){let m=n-i+2*i*p/s,g=Math.cos(m)*e,x=Math.sin(m)*e,w=this.put(t[0]+o[0]*g+a[0]*x,t[1]+o[1]*g+a[1]*x,t[2]+o[2]*g+a[2]*x);p>-1&&(d+=Math.hypot(w[0]-h,w[1]-u,w[2]-v)),h=w[0],u=w[1],v=w[2],l.push(w[0],w[1],w[2],d,this.width,r,f,p>=0&&p<=s?1:0)}}shows(t,e){let o=this.put(...t),a=this.eye,n=this.m,i=0;for(let s=0;s<3;s++)i+=(n[s*4]*e[0]+n[s*4+1]*e[1]+n[s*4+2]*e[2])*(a[s]-o[s]);return i>0}facing(t,e,o,a){let n=this.eye,i=this.m,s=this.put(...t),r=0,l=0;for(let d=0;d<3;d++){let h=n[d]-s[d];r+=(i[d*4]*o[0]+i[d*4+1]*o[1]+i[d*4+2]*o[2])*h,l+=(i[d*4]*a[0]+i[d*4+1]*a[1]+i[d*4+2]*a[2])*h}let f=Math.hypot(r,l)/this.scale/this.scale;return[Math.atan2(l,r),f>e?Math.acos(e/f):0]}bar(t,e,o,a,n,{slant:i=0,rings:s=[],light:r=.02}={}){let[l,f]=this.facing(t,o,a,n),d=Math.hypot(e[0]-t[0],e[1]-t[1],e[2]-t[2]),h=[0,1,2].map(p=>(e[p]-t[p])/d),u=[0,1,2].map(p=>a[p]+h[p]*i);if(i&&this.circle(...t,o,u,n,{fill:!0,light:r,line:!1}),f){let p=(g,x,w)=>[0,1,2].map(y=>g[y]+w[y]*Math.cos(x)*o+n[y]*Math.sin(x)*o),m=[p(t,l-f,u),p(e,l-f,a),p(e,l+f,a),p(t,l+f,u)];this.face(m.flat(),r),this.edge(...m[0],...m[1]),this.edge(...m[2],...m[3]),this.bow(t,o,u,n,l,f),s.forEach(g=>this.bow(g,o,a,n,l,f))}let v=this.shows(e,h);return this.circle(...e,o,a,n,{fill:!0,light:v?void 0:r}),v}dot(t,e,o,a){let n=this.lines,i=this.put(t,e,o),s=a*this.scale,r=this.strong;s<.2||(n.push(i[0]-s,i[1],i[2],-s,s,Tt,r,0),n.push(i[0]-s,i[1],i[2],-s,s,Tt,r,1),n.push(i[0]+s,i[1],i[2],s,s,Tt,r,1),n.push(i[0]+s,i[1],i[2],s,s,Tt,r,0))}draw(t){let{gl:e}=this,o={uPass:0,uPale:[.945,.933,.902],uGround:[.0196,.0196,.0196],uLine:this.width};this.nf&&(this.filler.use(t).set(o),e.bindVertexArray(this.vao),e.bindBuffer(e.ARRAY_BUFFER,this.faceBuf),e.bufferSubData(e.ARRAY_BUFFER,0,this.faces,0,this.nf*4),e.drawArrays(e.TRIANGLES,0,this.nf)),this.program.use(t).set(o),this.tubes.draw(),e.depthMask(!1),this.lines.draw(),e.depthMask(!0)}};function ye(c,t,e,o,a){let n=Math.max(4,c.total/(e-4)),i=Math.min(e,Math.ceil(c.total/n)+1),s={n:i,step:n,x:new Float32Array(i),y:new Float32Array(i),z:new Float32Array(i),px:new Float32Array(i),py:new Float32Array(i),shown:new Uint8Array(i).fill(1),under:new Uint8Array(i),paper:new Uint8Array(i),free:new Float32Array(i),deep:new Float32Array(i),handed:[]},r=Math.min(i,Math.ceil(c.heroEnd/n)),l=t.top,f=c.bands.map((h,u)=>{let v=h.getBoundingClientRect();return{end:c.bandEnd[u],top:v.top+window.scrollY-l,bottom:v.bottom+window.scrollY-l,pale:je(h),sway:Xe[h.id]}});for(let h=0,u=0,v=0;h<i;h++){let p=Math.min(h*n,c.total);for(;u<c.lens.length-2&&c.lens[u+1]<p;)u++;for(;v<f.length-1&&p>f[v].end;)v++;let m=M((p-c.lens[u])/Math.max(1e-6,c.lens[u+1]-c.lens[u]),0,1);s.px[h]=E(c.xs[u],c.xs[u+1],m),s.py[h]=E(c.ys[u],c.ys[u+1],m),s.z[h]=E(c.zs[u],c.zs[u+1],m);let g=f[v],x=h<r;s.under[h]=x?0:1,s.deep[h]=P(0,240,c.heroEnd-p),s.paper[h]=g.pale?1:0;let w=Math.min(s.px[h],t.W-s.px[h])/Math.min(150,t.W*.2);s.free[h]=x?E(.3,1,P(0,1,w)):g.sway===void 0?.55:g.sway}o.forEach(h=>Ke(s,h));let d=Qe(s,c);if(a){let h=Math.max(0,Math.floor(a.start/n)-ut),u=Math.min(i-1,Math.ceil(a.end/n)+ut);for(let v=h;v<=u;v++)s.under[v]=d[v]=0,v>=h+ut&&v<=u-ut&&(s.free[v]=0);s.handed.push(a)}Ze(s);for(let h=0;h<i;h++){let u=h<r?s.z[h]:(3+s.free[h]*(16+9*Math.sin(h*n*.011)))*P(-1,60,h-r);s.z[h]=d[h]?E(Math.max(2,u),-14,P(0,1,d[h])):u,d[h]&&h<r&&(s.under[h]=1)}te(s.z,5),te(s.z,5);for(let h=0;h<i;h++){let u=(t.D-s.z[h])/t.D,v=t.W/2,p=E(t.vh/2,s.py[h]-t.vh*.1,P(0,300,h*n-c.heroEnd));s.x[h]=v+(s.px[h]-v)*u,s.y[h]=p+(s.py[h]-p)*u}return s}var Xe={experience:0,projects:.3,capabilities:.14},ut=85;function je(c){let t=getComputedStyle(c).backgroundColor.match(/[\d.]+/g)||[0,0,0];return t[0]*.3+t[1]*.59+t[2]*.11>128}function Ke(c,t){for(let e=Math.max(0,Math.ceil(t.start/c.step));e<=t.end/c.step&&e<c.n;e++)c.shown[e]=0,c.free[e]=0;c.handed.push(t)}function Qe(c,t){let{step:e,n:o}=c,a=200,n={},i=5,s=new Float32Array(o),r=Math.round(28/e);(t.textBoxes||[]).forEach(l=>{for(let f=Math.floor((l[1]-20)/a);f<=Math.floor((l[3]+20)/a);f++)(n[f]=n[f]||[]).push(l)});for(let l=0;l<o;l++){let f=n[Math.floor(c.py[l]/a)],d=c.px[l],h=c.py[l];if(!(!f||!f.some(u=>d>u[0]-i&&d<u[2]+i&&h>u[1]-i&&h<u[3]+i)))for(let u=-r;u<=r;u++)l+u>=0&&l+u<o&&(s[l+u]=Math.max(s[l+u],1-Math.abs(u)/(r+1)))}for(let l=0;l<o;l++)s[l]&&(c.free[l]=0);return s}function Ze(c){let{free:t,n:e,step:o}=c,a=170,n=new Float32Array(e),i=0;for(let s=0;s<e;s++)i=t[s]===0||s===0?0:i+o,n[s]=i;i=1e4;for(let s=e-1;s>=0;s--)i=t[s]===0?0:i+o,n[s]=Math.min(n[s],i);te(t,20);for(let s=0;s<e;s++)t[s]*=P(0,a,n[s])}function te(c,t){let e=c.length,o=c.slice(),a=0,n=0;for(let i=-t;i<e;i++)i+t<e&&(a+=o[i+t],n++),i-t>0&&(a-=o[i-t-1],n--),i>=0&&(c[i]=a/n)}var xt=24*Math.PI/180,ee=[.8137,-.5812,216.2],rt=168,Wt={yaw:.36,pitch:-.2},z=[1,0,0],D=[0,1,0],xe=[0,0,1],U=[-130,-190,103],O=[130,-190,103],K=[230,-50,50],Q=[230,190,50],Z=[-230,190,50],J=[-230,-50,50],wt=[-80,-50,130],gt=[80,-50,130],At=[80,190,130],bt=[-80,190,130],Je=-120,R=c=>[c[0],c[1],Je],q=(...c)=>c.flat(),ti=[q(U,O,gt,wt),q(J,U,wt,bt,Z),q(wt,gt,At,bt),q(O,K,Q,At,gt),q(U,O,R(O),R(U)),q(U,J,R(J),R(U)),q(O,K,R(K),R(O)),q(J,Z,R(Z),R(J)),q(K,Q,R(Q),R(K)),q(Z,bt,At,Q,R(Q),R(Z)),q(R(U),R(O),R(K),R(Q),R(Z),R(J))],ei=[[U,O],[O,K],[K,Q],[Q,At],[At,bt],[bt,Z],[Z,J],[J,U],[U,wt],[O,gt],[wt,gt],[wt,bt],[gt,At],...[U,O,K,Q,Z,J].map(c=>[c,R(c)]),...[U,O,K,Q,Z,J].map((c,t,e)=>[R(c),R(e[(t+1)%6])])].map(c=>c.flat()),ii=[-196,189,196,189,178,262,112,356,68,356,-178,262],Ae=[{x:0,y:250,r:56,hub:16},{x:-150,y:230,r:34,hub:10},{x:150,y:230,r:34,hub:10},{x:90,y:330,r:22,hub:6}],ie=(c,t,e,o,a=18)=>{let n=[];for(let i=0;i<=a;i++){let s=i/a,r=1-s;for(let l=0;l<3;l++)n.push(r*r*r*c[l]+3*r*r*s*t[l]+3*r*s*s*e[l]+s*s*s*o[l])}return n},oi=[ie([-226,10,-10],[-290,10,-10],[-300,60,30],[-342,60,50]),ie([-226,50,-40],[-280,50,-40],[-288,90,10],[-342,92,40]),ie([-226,90,-70],[-270,90,-70],[-276,120,-20],[-342,122,24])],Gt={case:{away:[0,0,0],from:0,to:.01},intake:{away:[0,-170,-20],from:.34,to:.74},fan:{away:[0,-250,120],from:.42,to:.84},hoses:{away:[-190,10,40],from:.36,to:.76},gauge:{away:[190,30,90],from:.5,to:.88}};[-1,1].forEach(c=>[0,1,2,3].forEach(t=>{Gt["cyl"+c+t]={away:[c*Math.sin(xt)*230,-Math.cos(xt)*230,0],from:.1+t*.05+(c>0?.03:0),to:.5+t*.05}}));Ae.forEach((c,t)=>{Gt["pulley"+t]={away:[c.x*.3,20,230+t*30],from:.2+t*.04,to:.58+t*.04}});var si=[["fan",32,-382,30],["hoses",-334,60,50],["cyl10",214,-176,60],["gauge",306,84,62],["pulley3",104,348,rt]],Yt=class{constructor(t){this.labels=t,this.yaw=Wt.yaw,this.pitch=Wt.pitch,this.vyaw=this.vpitch=0,this.held=!1,this.idle=0,this.run=0,this.turned=0,this.built=0,this.time=0,this.body=new Array(12).fill(0),this.m=new Array(12).fill(0),this.on=!1}place(t,e){this.box=t,this.k=t.w/760,this.cx=t.x+t.w/2,this.cy=t.y+t.h/2,this.top=t.y-200,this.bottom=t.y+t.h+120,this.ends=this.labels.map(o=>{if(!o.getClientRects().length)return null;let a=o.getBoundingClientRect();return{l:a.left-e.left,r:a.right-e.left,t:a.top-e.top,b:a.bottom-e.top}})}grab(t,e){this.vyaw=t,this.vpitch=e,this.turn(t,e),this.idle=0}turn(t,e){this.yaw=M(this.yaw+t,-1.35,1.35),this.pitch=M(this.pitch+e,-.85,.5)}update(t,e,o,a,n){if(!this.held){this.turn(this.vyaw,this.vpitch),this.vyaw*=Math.exp(-t*4),this.vpitch*=Math.exp(-t*4),this.idle+=t;let x=P(1.6,4,this.idle)*(1-Math.exp(-t*1.4));this.yaw+=(Wt.yaw-this.yaw)*x,this.pitch+=(Wt.pitch-this.pitch)*x}let i=a>.995?1:0;this.run+=(i-this.run)*(1-Math.exp(-t*(i?1.3:5))),this.turned+=t*this.run,this.built=o,this.time=e;let{run:s,k:r,body:l}=this,f=1-o,d=this.yaw-n.x*.12+Math.sin(e*.35)*.045+f*.7,h=this.pitch+n.y*.08-f*.14,u=Math.cos(d),v=Math.sin(d),p=Math.cos(h),m=Math.sin(h),g=[u,0,v,m*v,p,-m*u,-p*v,m,p*u];for(let x=0;x<3;x++)for(let w=0;w<3;w++)l[x*4+w]=g[x*3+w]*r;l[3]=this.cx+Math.sin(e*61)*.45*s,l[7]=this.cy+Math.sin(e*47)*.7*s,l[11]=0}part(t,e){let o=Gt[e],a=1-fe((this.built-o.from)/Math.max(.001,o.to-o.from)),{body:n,m:i}=this;for(let s=0;s<12;s++)i[s]=n[s];for(let s=0;s<3;s++)i[s*4+3]+=(n[s*4]*o.away[0]+n[s*4+1]*o.away[1]+n[s*4+2]*o.away[2])*a;return t.move(i),t.strong=1,a}guide(t,e,o,a,n,i){if(o<.03)return;let s=Gt[e].away;t.strong=Math.min(1,o*3)*.6,t.edge(a,n,i,a-s[0]*o,n-s[1]*o,i-s[2]*o,Ot),t.strong=1}draw(t){let e=this.turned,o;this.part(t,"case"),ti.forEach(i=>t.face(i)),ei.forEach(i=>t.edge(...i)),ni(t,ii,58,74);for(let i of[-1,1]){let s=[.8825,0,-.4706*i];for(let r of[-30,170])t.circle(i*210,r,61.5,5,s,D,{n:14});for(let r=-90;r<=20;r+=22)t.edge(i*230.5,-20,r,i*230.5,160,r)}t.circle(0,70,130.5,44,z,D,{n:48}),t.circle(0,70,130.5,37,z,D,{n:44});for(let i of[-1,1])for(let s=0;s<4;s++){let r="cyl"+i+s,l=[i*Math.sin(xt),-Math.cos(xt),0],f=[Math.cos(xt),i*Math.sin(xt),0],d=(s%2?33:-39)*-i,h=s<2?40:-50,u=(A,S=0)=>[i*150+f[0]*(d+S)+l[0]*A,-120+f[1]*(d+S)+l[1]*A];o=this.part(t,r);let v=u(0),p=[ee[0]*i,ee[1]],m=p[0]*l[0]+p[1]*l[1],g=(ee[2]-p[0]*v[0]-p[1]*v[1])/m+1.5,x=-(p[0]*f[0]+p[1]*f[1])/m,w=u(g),y=u(140);if(t.bar([...w,h],[...y,h],31,f,xe,{slant:x,rings:[128,100,92,84].map(A=>[...u(A),h])})&&t.circle(...u(140.5),h,11,f,xe,{n:18}),s<2){let A=u(g+27);t.circle(...A,h+32,12,f,l,{fill:!0,light:.02,n:24}),t.circle(...A,h+32.5,6.5,f,l,{n:18})}this.guide(t,r,o,...w,h)}o=this.part(t,"intake"),ge(t,-22,-212,-40,22,-190,40),ge(t,-50,-290,-75,50,-210,75);for(let i of[-270,-250,-230]){t.edge(-35,i,75.5,35,i,75.5);for(let s of[-1,1])t.edge(s*50.5,i,-60,s*50.5,i,60)}this.guide(t,"intake",o,0,-190,0),o=this.part(t,"fan"),t.curve([0,-350,0,0,-290,0],7),ri(t,0,-350,-24,30,27,44),t.circle(0,-350,8,27,z,D,{fill:!0});for(let i=0;i<8;i++){let s=i/8*G+e*11,r=Math.cos(s),l=Math.sin(s);t.edge(r*5,-350+l*5,14,r*25,-350+l*25,14)}t.dot(0,-350,16,5),this.guide(t,"fan",o,0,-306,0),this.part(t,"hoses"),oi.forEach((i,s)=>{t.curve(i,9);let r=i.length/3-1,[l,f,d]=[i[r*3],i[r*3+1],i[r*3+2]];t.circle(l,f,d,9,[.25,0,.97],D,{fill:!0,n:20});for(let h=0;h<3;h++){let u=(1-(h/3+s*.13+e*.34+this.time*.04)%1)*r,v=Math.min(r-1,u|0),p=u-v,m=g=>E(i[v*3+g],i[v*3+3+g],p);t.dot(m(0),m(1),m(2)+9.5,4.2*P(0,.8,u)*P(r,r-.8,u))}}),o=this.part(t,"gauge"),t.curve([228,60,10,280,60,36],7),t.bar([280,60,40],[280,60,62],40,z,D),t.circle(280,60,62.5,34,z,D,{n:44});for(let i=0;i<=8;i++){let s=Math.PI*(.8+i/8*1.4),r=Math.cos(s),l=Math.sin(s),f=i%4?28:24;t.edge(280+r*f,60+l*f,63,280+r*32,60+l*32,63)}let a=Math.PI*(.8+1.4*(.12+this.run*(.52+.04*Math.sin(this.time*7.3)+.02*Math.sin(this.time*17))));t.width*=1.5,t.edge(280-Math.cos(a)*6,60-Math.sin(a)*6,66,280+Math.cos(a)*27,60+Math.sin(a)*27,66,Zt),t.width/=1.5,this.guide(t,"gauge",o,240,60,30),Ae.forEach((i,s)=>{o=this.part(t,"pulley"+s);let r=i.r-2.6,l=e*340/i.r;t.curve([i.x,i.y,74,i.x,i.y,rt-11],5),t.bar([i.x,i.y,rt-11],[i.x,i.y,rt+11],r,z,D),t.circle(i.x,i.y,rt+11.5,i.hub,z,D,{n:24});let f=i.r>40?5:3,d=(r+i.hub)/2;for(let h=0;h<f;h++){let u=l+h/f*G;t.circle(i.x+Math.cos(u)*d,i.y+Math.sin(u)*d,rt+11.5,(r-i.hub)*.2,z,D,{n:14})}this.guide(t,"pulley"+s,o,i.x,i.y,rt-11)});let n=P(.94,1,this.built);n>0&&si.forEach(([i,s,r,l],f)=>{let d=this.ends[f];if(!d)return;this.part(t,i);let h=t.put(s,r,l).slice();t.strong=n,t.move(ai),t.dot(h[0],h[1],h[2],2.6),t.edge(M(h[0],d.l+8,d.r-8),M(h[1],d.t,d.b),0,h[0],h[1],h[2],Ot)})}belt(t,e,o,a){let{body:n,box:i,k:s,i0:r,i1:l}=this,f=t.at,d=(h,u)=>{let v=(e.px[h]-i.x)/s-380,p=(e.py[h]-i.y)/s-410;for(let m=0;m<3;m++)u[m]=n[m*4]*v+n[m*4+1]*p+n[m*4+2]*rt+n[m*4+3];return u};for(let h=Math.max(o,r);h<=Math.min(a,l);h++){let u=t.o(h),v=d(h,we);f[u]=v[0],f[u+1]=v[1],f[u+2]=v[2]}for(let[h,u]of[[r,-1],[l,1]]){let v=d(h,we),p=[v[0]-e.x[h],v[1]-e.y[h],v[2]-e.z[h]];for(let m=1;m<ut;m++){let g=h+u*m,x=1-P(0,ut,m);if(g<o||g>a)continue;let w=t.o(g);for(let y=0;y<3;y++)f[w+y]+=p[y]*x}}}},ai=[1,0,0,0,0,1,0,0,0,0,1,0],we=[0,0,0];function ge(c,t,e,o,a,n,i){let s=r=>[r&1?a:t,r&2?n:e,r&4?i:o];[[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]].forEach(r=>c.face(r.flatMap(s))),[[0,1],[1,3],[3,2],[2,0],[4,5],[5,7],[7,6],[6,4],[0,4],[1,5],[2,6],[3,7]].forEach(([r,l])=>c.edge(...s(r),...s(l)))}function ni(c,t,e,o){let a=t.length/2,n=r=>Array.from({length:a},(l,f)=>[t[f*2],t[f*2+1],r]),i=n(e),s=n(o);c.face(s.flat()),c.outline(s.flat()),c.outline(i.flat());for(let r=0;r<a;r++){let l=(r+1)%a;c.face([...i[r],...i[l],...s[l],...s[r]]),c.edge(...i[r],...s[r])}}function ri(c,t,e,o,a,n,i){let s=(f,d,h)=>[t+Math.cos(d)*f,e+Math.sin(d)*f,h],[r,l]=c.facing([t,e,a],i,z,D);for(let f=0;f<20;f++){let d=f/20*G,h=(f+1)/20*G;c.face([...s(n,d,a),...s(i,d,a),...s(i,h,a),...s(n,h,a)]),c.face([...s(i,d,o),...s(i,d,a),...s(i,h,a),...s(i,h,o)],.02)}if(c.circle(t,e,a,n,z,D),c.circle(t,e,a,i,z,D,{n:48}),l){c.bow([t,e,o],i,z,D,r,l,48);for(let f of[r-l,r+l])c.edge(...s(i,f,o),...s(i,f,a))}}var hi=11,Mt=1500,ci=.4,qt=class{constructor(t,e){this.line=new at(t,Mt,e),this.a=[0,0],this.b=[0,0],this.ox=this.oy=this.k=0,this.mx=this.my=this.vx=this.vy=0,this.on=!1}place(t,e){let o=t.pts[0],a=t.pts[t.pts.length-1];this.a=o,this.b=a,this.ex=e.W/2,this.ey=e.H-e.vh/2,this.D=e.D,this.R=Math.abs(a[1]-o[1])*.1,this.top=o[1]-40,this.bottom=a[1]+260,this.line.fill(Mt,1)}pull(t,e,o){this.ox=t,this.oy=e,this.k=o}update(t,e){let{a:o,b:a,R:n,ox:i,oy:s,k:r}=this,l=a[0]+i,f=a[1]+s,d=this.line.at,h=Math.max(1,Math.ceil(t/.008)),u=t/h;for(let x=0;x<h;x++)this.vx+=((i*.5-this.mx)*150-this.vx*4.2)*u,this.vy+=((s*.5-this.my)*190-this.vy*4.6)*u,this.mx+=this.vx*u,this.my+=this.vy*u;let v=(this.mx-i*.5)*(1-r*.6)+Math.sin(e*.8)*2.2*(1-r),p=(this.my-s*.5)*(1-r*.6),m=n*Math.pow(1-r,.75)+.4,g=3;for(let x=0;x<Mt;x++){let w=x/(Mt-1),y=M((w-.07)/.86,0,1),A=4*w*(1-w),S=m*P(0,.09,y)*P(1,.91,y),et=y*hi*G+Math.PI/2,W=this.line.o(x),N=E(o[0],l,w)+v*A,it=E(o[1],f,w)+p*A,ot=(g+S)/this.D;d[W]=N-(N-this.ex)*ot+Math.cos(et)*S,d[W+1]=it-(it-this.ey)*ot+Math.sin(et)*S*ci*(1-r),d[W+2]=g+S+Math.sin(et)*S,d[W+3]=w*1e3}this.line.moved(0,Mt-1)}draw(t,e,o){o>.001&&this.line.draw(0,Mt-1,t,e,o>.998?1e9:o*1e3)}};var ht=3,$t=class{build(t){this.g=t;let e=this.m=Math.ceil(t.n/ht)+1,o=this.born;["ox","oy","oz","vx","vy","vz"].forEach(a=>{this[a]=new Float32Array(e)}),this.free=new Float32Array(e).map((a,n)=>t.free[Math.min(t.n-1,n*ht)]),this.born=new Float32Array(e).fill(-1),o&&this.born.set(o.subarray(0,e)),this.live=0,this.tip=0}passed(t,e){let{born:o,g:a,m:n}=this,i=Math.min(n,Math.floor(t/(a.step*ht)));for(let s=i-1;s>=0&&o[s]<0;s--)o[s]=this.old?e:e-99;for(let s=i;s<n&&o[s]>=0;s++)o[s]=-1;this.tip=t,this.old=!0}step(t,e,o,a,n){let{ox:i,oy:s,oz:r,vx:l,vy:f,vz:d,free:h,g:u}=this,v=ht*u.step,p=760*760/(v*v),m=Math.max(1,Math.ceil(t/.008)),g=t/m,x=70;e=Math.max(1,Math.floor(e/ht)),o=Math.min(this.m-2,Math.ceil(o/ht)),this.live=0;for(let w=0;w<m;w++){for(let y=e;y<=o;y++){if(h[y]<.01){i[y]=s[y]=r[y]=l[y]=f[y]=d[y]=0;continue}let A=p*(i[y-1]-2*i[y]+i[y+1])-30*i[y]-2.2*l[y],S=p*(s[y-1]-2*s[y]+s[y+1])-30*s[y]-2.2*f[y],et=p*(r[y-1]-2*r[y]+r[y+1])-30*r[y]-2.2*d[y];if(a){let W=Math.min(u.n-1,y*ht),N=n.seen(u.x[W]+i[y],u.y[W]+s[y],u.z[W]),it=N[0]-a.x,ot=N[1]-a.y,_t=Math.hypot(it,ot);if(_t<x){let Kt=(1-_t/x)*h[y];A+=(a.vx*15+it/(_t+6)*2600)*Kt,S+=(a.vy*15+ot/(_t+6)*2600)*Kt,et-=Math.hypot(a.vx,a.vy)*9*Kt}}l[y]=M(l[y]+A*g,-1600,1600),f[y]=M(f[y]+S*g,-1600,1600),d[y]=M(d[y]+et*g,-1600,1600)}for(let y=e;y<=o;y++)i[y]=M(i[y]+l[y]*g,-80,80),s[y]=M(s[y]+f[y]*g,-80,80),r[y]=M(r[y]+d[y]*g,-90,90)}for(let w=e;w<=o;w++)this.live=Math.max(this.live,Math.abs(l[w])+Math.abs(f[w])+Math.abs(d[w]))}write(t,e,o,a){let{ox:n,oy:i,oz:s,free:r,born:l,g:f}=this,d=t.at,h=m=>{let g=(a-l[m])/.26;return l[m]<0||g>14?0:g*Math.exp(1-g)*r[m]},u=-1,v=0,p=0;for(let m=e;m<=o;m++){let g=m/ht,x=Math.min(this.m-2,g|0),w=g-x,y=t.o(m),A=m*f.step,S=E(r[x],r[x+1],w),et=E(n[x],n[x+1],w),W=E(i[x],i[x+1],w),N=E(s[x],s[x+1],w);if(S>.01){x!==u&&(u=x,v=h(x),p=h(x+1));let it=E(v,p,w)*P(0,150,this.tip-A),ot=S*3.2;et+=Math.sin(A*.017+1.3)*16*it+Math.sin(a*.62+A*.006)*ot,W+=(Math.sin(A*.0135)+.35*Math.sin(A*.029+4))*20*it+Math.sin(a*.5+A*.0085+1.3)*ot,N+=Math.sin(A*.012+2.1)*70*it+Math.sin(a*.44+A*.0075)*ot*3.4}N<0&&f.z[m]>1.5&&(N=E(Math.max(1.5-f.z[m],N),N,f.deep[m])),d[y]=f.x[m]+et,d[y+1]=f.y[m]+W,d[y+2]=f.z[m]+N}}};var Ee=document.documentElement,vt=document.querySelector("main"),ft=window.portfolioThread,le=window.matchMedia("(hover: none)").matches,li=window.matchMedia("(prefers-reduced-motion: reduce)").matches,jt=c=>document.getElementById(c),b,C,Pt,Ft,mt,lt,Lt,T,tt,$=null,B=null,Rt=new $t,dt=0,Re=0,ct=0,ne=0,re=0,Xt=null,he="";function ui(c){let t=Math.round;return[c.total,c.heroEnd,vt.clientWidth,vt.scrollHeight,window.innerHeight].map(t).join()+c.figs.map(e=>e.id+[e.start,e.end,e.pts[0][0],e.pts[0][1]].map(t)).join(";")+(c.textBoxes||[]).map(e=>e.map(t).join()).join(";")}function fi(c){let t=ui(c);if($=c,t===he)return;he=t,b.layout();let{figSpin:e,engine:o,coil:a}=$.figById,n=($.gaps||[]).slice(),i=vt.getBoundingClientRect();if(Ft.draw(["heroL1","heroL2"].map(jt),i,ft.ascentOf,b.dpr),mt.on=!!e,e&&(mt.place(e,M(b.W*.104,90,190),b.W),n.push({start:e.start+7,end:E(e.start,e.end,Ht)})),lt.place(document.querySelector(".skillmap__lines"),b),tt.on=!!a,T.on=!!o,a&&(tt.place(a,b),n.push({start:a.start+7,end:$.total+99})),B=ye($,b,C.max,n,o),o){let s=jt("engine").getBoundingClientRect();T.place({x:s.left-i.left,y:s.top-i.top,w:s.width,h:s.height},i),T.i0=Math.ceil(o.start/B.step),T.i1=Math.floor(o.end/B.step)}C.plan(B),Rt.build(B),X()}var F={x:0,y:0,vx:0,vy:0,seen:-1e9};function di(){le||window.addEventListener("pointermove",c=>{let t=performance.now(),e=Math.max(8,t-F.seen)/1e3;e<.2&&(F.vx=E(F.vx,(c.clientX-F.x)/e,.5),F.vy=E(F.vy,(c.clientY-F.y)/e,.5)),F.x=c.clientX,F.y=c.clientY,F.seen=t,b.look.tx=(c.clientX/window.innerWidth-.5)*2,b.look.ty=(c.clientY/window.innerHeight-.5)*2,X()},{passive:!0})}function mi(c){let t=0,e=0;c.setAttribute("data-cursor","Drag"),c.addEventListener("pointerdown",a=>{a.button||(T.held=!0,T.vyaw=T.vpitch=0,t=a.clientX,e=a.clientY,c.setPointerCapture(a.pointerId),c.classList.add("is-held"))}),c.addEventListener("pointermove",a=>{T.held&&(T.grab((a.clientX-t)*.008,a.pointerType==="touch"?0:(a.clientY-e)*.006),t=a.clientX,e=a.clientY)});let o=()=>{T.held=!1,c.classList.remove("is-held")};c.addEventListener("pointerup",o),c.addEventListener("pointercancel",o)}function pi(){document.querySelectorAll(".skill").forEach(c=>c.addEventListener("pointerenter",()=>{if(!lt.on)return;let t=(c.querySelector(".skill__dot")||c).getBoundingClientRect(),e=vt.getBoundingClientRect();lt.pluck(t.left+t.width/2-e.left,t.top+t.height/2-e.top),X()}))}var X=()=>{re=12},be=-1,oe=0,Et={x:0,y:0,on:!1},k={uFocus:[.01,.006],uInk:[1,.231,.071],uName:0},se=c=>M((dt-c.start)/Math.max(1,c.end-c.start),0,1);function Te(c){let t=M((c-ne)/1e3,.001,.05);if(ne=c,ct+=t,Xt&&(fi(Xt),Xt=null),!$||!B)return!1;let e=window.scrollY,o=b.look,a=1-Math.exp(-t*5);e!==be&&(be=e,X()),o.x+=(o.tx-o.x)*a,o.y+=(o.ty-o.y)*a,(Math.abs(o.tx-o.x)+Math.abs(o.ty-o.y)>.002||Rt.live>.6)&&X();let n=e-b.top-80,i=n+b.vh+160,s=Math.min(B.n-1,Math.ceil((dt+pt.long)/B.step)+1),r=-1,l=-1,f=!1;for(let A=0;A<=s;A+=8)B.py[A]>n&&B.py[A]<i&&(r<0&&(r=A),l=A,f=f||B.free[A]>.05);let d=A=>A.on&&A.top<i&&A.bottom>n,h=d(mt),u=d(lt),v=d(T),p=d(tt);if((f||h||u||v||p)&&X(),re<=0)return!1;re--,b.aim(e);let m=!le&&performance.now()-F.seen<400,g={x:F.x-b.left,y:F.y+e-b.top,vx:F.vx,vy:F.vy};if(r>=0&&(r=Math.max(0,r-8),l=Math.min(s,l+8),Rt.passed(dt,ct),Rt.step(t,r,l,m?g:null,b),F.vx*=Math.exp(-t*9),F.vy*=Math.exp(-t*9),Rt.write(C,r,l,ct)),v){let A=T.box.y+b.top-b.vh*.92,S=M((e-A)/(b.vh*.66),0,1);T.update(t,ct,S,se($.figById.engine),o),r>=0&&T.belt(C,B,r,l),T.wrap.classList.toggle("is-built",S>.97)}r>=0&&C.moved(r,l),p&&tt.update(t,ct),u&&m&&Et.on&&lt.brush(Et.x,Et.y,g.x,g.y,b),Et.x=g.x,Et.y=g.y,Et.on=m,oe+=((v?120*T.k:0)-oe)*a,Pt.follow(C,B,$,dt,pt),b.clear(),Ft.bind(),Object.assign(k,{uEye:b.eye,uView:b.view,uFall:[.26-o.x*.2,.44-o.y*.18],uRadius:pt.radius,uDrawn:dt,uShade:.62,uNameBox:Ft.box,uFocal:oe});let x=h?Math.min(1,se($.figById.figSpin)*1.15):0,w=p?se($.figById.coil):0,{gl:y}=b;return y.blendEquation(y.MAX),h&&mt.draw(2,k,x,ct,g),p&&tt.draw(2,k,w),r>=0&&(C.draw(r,l,2,k),Pt.draw(2,k)),y.blendEquation(y.FUNC_ADD),v&&(Lt.start(b.eye),T.draw(Lt),Lt.draw(k)),r>=0&&(C.draw(r,l,1,k),C.draw(r,l,0,k),Pt.draw(0,k)),p&&(tt.draw(1,k,w),tt.draw(0,k,w)),h&&mt.draw(0,k,x,ct,g),u&&lt.draw(k,Re,t,ct),!0}var H={n:0,sum:0,level:0},ce=/[?&]3d\b/.test(location.search);function vi(c){if(c>250)return;if(H.n++,H.sum+=c,H.n>20&&H.sum/H.n>90&&!ce){St();return}if(H.n<70)return;let t=H.sum/H.n;if(H.n=H.sum=0,!(t<27)){if(H.level++,H.level===1)b.sharp=1.25;else if(H.level===2)b.sharp=1;else if(t>50&&!ce){St();return}b.layout()}}var ue=!1,ae=0;function Pe(c){if(!ue)return;let t;try{t=Te(c)}catch(e){console.error(e),St();return}t&&ae&&vi(c-ae),ae=c,requestAnimationFrame(Pe)}function St(){ue=!1,Ee.classList.remove("has-stage"),b.canvas.remove(),ft.detach()}var pt={};function Me(){let c=vt.clientWidth;pt.radius=M(c*78e-5,.95,1.35),pt.long=M(c*.058,52,96),pt.wide=M(c*.0015,1.7,2.6)}function yi(){if(!ft||!vt||!jt("heroL1")||li){ft&&ft.skip();return}let c=/[?&]still\b/.test(location.search);try{b=new It(vt,{touch:le,anyway:ce||c});let e=b.gl;C=new at(e,9e3),Pt=new kt(e),Ft=new Bt(e),mt=new Ct(e),lt=new Nt(e,C),tt=new qt(e,C),Lt=new Ut(e)}catch{ft.skip();return}let t=document.querySelector(".engine-wrap");if(T=new Yt(Array.from(t.querySelectorAll(".ecall"))),T.wrap=t,Me(),jt("thread").after(b.canvas),Ee.classList.add("has-stage"),di(),mi(t),pi(),window.addEventListener("resize",()=>{Me(),he=""}),b.canvas.addEventListener("webglcontextlost",St),ft.attach({plan(e){Xt=e,X()},drawn(e){dt=e,X()},half(e){Re=e,X()},pull(e,o,a){tt.pull(e,o,a),X()}}),c){window.stage3d={stage:b,thread:C,needle:Pt,fibres:mt,strings:lt,pen:Lt,engine:T,coil:tt,name:Ft,motion:Rt,ptr:F,frame:Te,wake:X,stop:St,shared:k,size:pt,get geo(){return B},get T(){return $},setDrawn(e){dt=e}};return}ue=!0,requestAnimationFrame(e=>{ne=e,Pe(e)})}yi();
