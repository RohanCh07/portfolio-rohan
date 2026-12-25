var G=Math.PI*2,M=(h,t,i)=>Math.min(i,Math.max(t,h)),E=(h,t,i)=>h+(t-h)*i,F=(h,t,i)=>{let o=M((i-h)/(t-h),0,1);return o*o*(3-2*o)},le=h=>(h=M(h,0,1),h<.5?4*h*h*h:1-Math.pow(-2*h+2,3)/2);var St=class{constructor(t,{touch:i,anyway:o}){this.main=t,this.touch=i;let a=this.canvas=document.createElement("canvas");a.className="stage3d",a.setAttribute("aria-hidden","true");let n=this.gl=a.getContext("webgl2",{alpha:!0,antialias:!1,depth:!0,stencil:!1,premultipliedAlpha:!0,powerPreference:"high-performance",failIfMajorPerformanceCaveat:!o});if(!n)throw new Error("no WebGL 2 here");n.enable(n.BLEND),n.blendFunc(n.ONE,n.ONE_MINUS_SRC_ALPHA),n.enable(n.DEPTH_TEST),n.depthFunc(n.LEQUAL),n.clearColor(0,0,0,0),this.look={x:0,y:0,tx:0,ty:0},this.eye=[0,0,1e3],this.view=[1,1,0,1],this.sharp=2}layout(){let t=this.main.getBoundingClientRect();this.top=t.top+window.scrollY,this.left=t.left+window.scrollX,this.W=this.main.clientWidth,this.H=this.main.scrollHeight,this.vh=this.touch&&this.lastW===this.W?Math.max(this.vh,window.innerHeight):window.innerHeight,this.lastW=this.W,this.D=Math.max(1e3,this.vh*1.3);let i=this.over=Math.round(this.vh*(this.touch?.3:.08));this.CH=Math.min(this.H,this.vh+i*2);let o=this.dpr=Math.min(window.devicePixelRatio||1,this.sharp),a=Math.round(this.W*o),n=Math.round(this.CH*o),e=this.canvas;(e.width!==a||e.height!==n)&&(e.width=a,e.height=n,e.style.width=this.W+"px",e.style.height=this.CH+"px")}aim(t){let{W:i,vh:o,look:a}=this,n=this.y0=M(t-this.top-this.over,0,this.H-this.CH);this.canvas.style.transform=`translate3d(0,${n}px,0)`,this.eye[0]=i/2+a.x*i*.13,this.eye[1]=t-this.top+o/2+a.y*o*.15,this.eye[2]=this.D,this.view[0]=i,this.view[1]=this.CH,this.view[2]=n,this.view[3]=this.dpr}clear(){let{gl:t,canvas:i}=this;t.viewport(0,0,i.width,i.height),t.depthMask(!0),t.colorMask(!0,!0,!0,!0),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT)}seen(t,i,o){let[a,n,e]=this.eye,s=e/(e-o);return[a+(t-a)*s,n+(i-n)*s,s]}};var z=class{constructor(t,i,o){this.gl=t,this.id=t.createProgram(),this.parts=[[t.VERTEX_SHADER,i],[t.FRAGMENT_SHADER,o]].map(([a,n])=>{let e=t.createShader(a);return t.shaderSource(e,`#version 300 es
precision highp float;
precision highp int;
`+n),t.compileShader(e),t.attachShader(this.id,e),e}),t.linkProgram(this.id)}use(t){let{gl:i}=this;return this.uniforms||this.ready(),i.useProgram(this.id),t&&this.set(t),this}ready(){let{gl:t}=this;if(!t.getProgramParameter(this.id,t.LINK_STATUS))throw new Error("3D layer: "+(this.parts.map(i=>t.getShaderInfoLog(i)).join(`
`)||t.getProgramInfoLog(this.id)));this.uniforms={};for(let i=t.getProgramParameter(this.id,t.ACTIVE_UNIFORMS)-1;i>=0;i--){let o=t.getActiveUniform(this.id,i);this.uniforms[o.name.replace("[0]","")]={at:t.getUniformLocation(this.id,o.name),type:o.type}}}set(t){let{gl:i}=this;for(let o in t){let a=this.uniforms[o],n=t[o];!a||n===void 0||(a.type===i.FLOAT?i.uniform1f(a.at,n):a.type===i.INT||a.type===i.SAMPLER_2D||a.type===i.BOOL?i.uniform1i(a.at,n):a.type===i.FLOAT_VEC2?i.uniform2fv(a.at,n):a.type===i.FLOAT_VEC3?i.uniform3fv(a.at,n):a.type===i.FLOAT_VEC4?i.uniform4fv(a.at,n):a.type===i.FLOAT_MAT3&&i.uniformMatrix3fv(a.at,!1,n))}}};function S(h,t,i){let o=h.createBuffer();return h.bindBuffer(h.ARRAY_BUFFER,o),h.bufferData(h.ARRAY_BUFFER,t,i||h.STATIC_DRAW),o}var _t=new Float32Array([0,-1,1,-1,0,1,1,1]);var X=`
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
`,ot=`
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
`;var Te=X+`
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
`,Fe=ot+`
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
`,Pe=1,st=class{constructor(t,i,o){this.gl=t,this.max=i,this.count=0,this.at=new Float32Array((i+3)*4),this.how=new Float32Array((i+3)*4),this.program=o?o.program:new z(t,Te,Fe),this.vao=t.createVertexArray(),t.bindVertexArray(this.vao),S(t,_t),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0),this.atBuf=S(t,this.at,t.DYNAMIC_DRAW),this.howBuf=S(t,this.how,t.STATIC_DRAW);for(let a=1;a<=6;a++)t.enableVertexAttribArray(a),t.vertexAttribDivisor(a,1);t.bindVertexArray(null)}o(t){return(t+Pe)*4}plan(t){let{gl:i,how:o,at:a}=this;this.count=t.n;for(let n=0;n<t.n;n++){let e=this.o(n);a[e]=t.x[n],a[e+1]=t.y[n],a[e+2]=t.z[n],a[e+3]=n*t.step,o[e]=t.shown[n],o[e+1]=t.under[n],o[e+2]=t.paper[n]}this.moved(0,t.n-1),i.bindBuffer(i.ARRAY_BUFFER,this.howBuf),i.bufferSubData(i.ARRAY_BUFFER,0,o)}fill(t,i){let{gl:o,how:a}=this;this.count=t;for(let n=0;n<t+3;n++)a[n*4]=1,a[n*4+1]=0,a[n*4+2]=i;o.bindBuffer(o.ARRAY_BUFFER,this.howBuf),o.bufferSubData(o.ARRAY_BUFFER,0,a)}moved(t,i){let{gl:o,at:a}=this,n=Math.max(0,t),e=Math.min(this.count-1,i);if(o.bindBuffer(o.ARRAY_BUFFER,this.atBuf),n===0&&e===this.count-1){let s=this.o(e);for(let r=0;r<4;r++)a[r]=a[4+r],a[s+4+r]=a[s+8+r]=a[s+r];o.bufferSubData(o.ARRAY_BUFFER,0,a,0,s+12);return}o.bufferSubData(o.ARRAY_BUFFER,this.o(n)*4,a,this.o(n),(e-n+1)*4)}point(t,i,o){let a=Math.min(this.count-1.001,Math.max(0,t/i)),n=a|0,e=a-n,s=this.o(n),r=this.at;for(let l=0;l<3;l++)o[l]=r[s+l]+(r[s+4+l]-r[s+l])*e;return o}draw(t,i,o,a,n){if(i<=t)return;let{gl:e}=this;this.program.use(a).set({uPass:o,uDrawn:n}),e.bindVertexArray(this.vao),e.bindBuffer(e.ARRAY_BUFFER,this.atBuf);for(let s=0;s<4;s++)e.vertexAttribPointer(1+s,4,e.FLOAT,!1,16,(this.o(t)-4+s*4)*4);e.bindBuffer(e.ARRAY_BUFFER,this.howBuf);for(let s=0;s<2;s++)e.vertexAttribPointer(5+s,4,e.FLOAT,!1,16,(this.o(t)+s*4)*4);e.depthMask(o===1),e.colorMask(o!==1,o!==1,o!==1,o!==1),o===2?e.disable(e.DEPTH_TEST):e.enable(e.DEPTH_TEST),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,4,i-t),e.colorMask(!0,!0,!0,!0),e.depthMask(!0),e.enable(e.DEPTH_TEST)}};var It=class{constructor(t){this.gl=t,this.canvas=document.createElement("canvas"),this.pen=this.canvas.getContext("2d",{willReadFrequently:!0}),this.tex=t.createTexture(),this.box=[0,0,1,1],this.letters=[]}draw(t,i,o,a){let n=this.letters=t.flatMap(m=>Se(m,i,o(m)));if(!n.length)return;let e=40,s=Math.floor(Math.min(...n.map(m=>m.x))-e),r=Math.floor(Math.min(...n.map(m=>m.y-m.size))-e),l=Math.ceil(Math.max(...n.map(m=>m.x+m.w))+e),u=Math.ceil(Math.max(...n.map(m=>m.y))+Le(n)+e),{canvas:d,pen:c,gl:f}=this,p=l-s,v=u-r;d.width=Math.round(p*a),d.height=Math.round(v*a),this.box=[s,r,p,v],this.dpr=a,c.fillStyle="#000",c.fillRect(0,0,d.width,d.height),c.setTransform(a,0,0,a,-s*a,-r*a),c.fillStyle="#fff",c.textBaseline="alphabetic",n.forEach(m=>{c.font=m.font,c.fillText(m.ch,m.x,m.y)}),c.setTransform(1,0,0,1,0,0),f.activeTexture(f.TEXTURE0),f.bindTexture(f.TEXTURE_2D,this.tex),f.pixelStorei(f.UNPACK_ALIGNMENT,1),f.texImage2D(f.TEXTURE_2D,0,f.R8,f.RED,f.UNSIGNED_BYTE,d),f.generateMipmap(f.TEXTURE_2D),f.texParameteri(f.TEXTURE_2D,f.TEXTURE_MIN_FILTER,f.LINEAR_MIPMAP_LINEAR),f.texParameteri(f.TEXTURE_2D,f.TEXTURE_WRAP_S,f.CLAMP_TO_EDGE),f.texParameteri(f.TEXTURE_2D,f.TEXTURE_WRAP_T,f.CLAMP_TO_EDGE),this.top=Math.min(...n.map(m=>m.y-m.size*.72)),this.bottom=Math.max(...n.map(m=>m.y))}bind(){let{gl:t}=this;t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,this.tex)}},Le=h=>Math.max(...h.map(t=>t.size))*.25;function Se(h,t,i){let o=getComputedStyle(h),a=parseFloat(o.fontSize),n=document.createRange(),e=[],s=0,r=0,l=h;for(;l;)s+=l.offsetLeft,r+=l.offsetTop,l=l.offsetParent;let u=h.getBoundingClientRect(),d=u.left+window.scrollX-s,c=u.top+window.scrollY-r,f=h.firstChild,p=o.textTransform==="uppercase";for(let v=0;v<f.data.length;v++){if(!f.data[v].trim())continue;n.setStart(f,v),n.setEnd(f,v+1);let m=n.getBoundingClientRect();e.push({ch:p?f.data[v].toUpperCase():f.data[v],font:`${o.fontWeight} ${a}px ${o.fontFamily}`,size:a,x:m.left-d-t.left,y:m.top-c+i*a-t.top,w:m.width})}return e}var Dt=.84,fe=96,$t=150,_e=22,Ie=X+`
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
    float t = float(gl_VertexID >> 1) / float(${$t}), side = float(gl_VertexID & 1) * 2.0 - 1.0, e = 0.5 / float(${$t});
    strip(fibre(max(t - e, 0.0)), fibre(t), fibre(t + e), side, uRadius * mix(0.26, 0.42, aSeed.z) * (uPass == ${2} ? 1.6 : 1.0));
    vAt = t; vT = t - (uGrown * 1.12 - 0.12 * aSeed.x);
    vTint = aSeed.w;
  }
`,De=ot+`
  uniform vec3 uInk;
  uniform float uShade;
  in float vT;
  in float vAt;
  in float vTint;
  void main() {
    float a = cover() * smoothstep(0.0, -0.02, vT) * (1.0 - smoothstep(${Dt}, ${Dt} + 0.06, vAt));
    if (a < 0.004) discard;
    if (uPass == ${2}) { colour = ink(vec3(0.085, 0.04, 0.02), a * uShade * 0.42 * smoothstep(0.0, 6.0, vHigh) * smoothstep(0.42, 0.6, vAt)); return; }
    vec3 h = normalize(light() + vec3(0.0, 0.0, 1.0));
    float along = dot(vRun, h), sheen = pow(max(0.0, 1.0 - along * along), 10.0);
    vec3 rgb = uInk * mix(0.8, 1.0, vTint) * mix(0.9, 1.05, smoothstep(0.0, 260.0, vHigh)) + (uInk * 0.4 + vec3(0.25, 0.2, 0.16)) * sheen * 0.45;
    colour = ink(min(rgb, vec3(1.0)), a * mix(0.66, 0.95, vTint));
  }
`,ke=X+`
  uniform vec4 uPatch;                         // middle, and half its width and height
  void main() {
    vLine = vec3(float(gl_VertexID & 1) * 2.0 - 1.0, float(gl_VertexID >> 1) * 2.0 - 1.0, 0.0);
    gl_Position = onCanvas(vec3(uPatch.xy + vLine.xy * uPatch.zw, 1.0));
  }
`,Be=`
  uniform float uShade;
  in vec3 vLine;
  out vec4 colour;
  void main() { float d = max(0.0, 1.0 - dot(vLine.xy, vLine.xy)), a = uShade * d * d; colour = vec4(vec3(0.085, 0.04, 0.02) * a, a); }
`,kt=class{constructor(t){this.gl=t,this.program=new z(t,Ie,De),this.patch=new z(t,ke,Be),this.vao=t.createVertexArray(),t.bindVertexArray(this.vao);let i=7,o=new Float32Array(fe*4).map(()=>(i=i*16807%2147483647,i/2147483647));S(t,o),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,4,t.FLOAT,!1,0,0),t.vertexAttribDivisor(0,1),t.bindVertexArray(null),this.hand=[0,0,0]}place(t,i,o){this.from=t.pts[0],this.to=t.pts[t.pts.length-1],this.wide=i,this.top=this.from[1]-i*.5,this.bottom=this.to[1]+i*.6,this.facing=[o/2,(this.from[1]+this.to[1])/2]}draw(t,i,o,a,n){if(o<=0)return;let{gl:e,hand:s}=this;if(s[2]+=((n?1:0)-s[2])*.08,n&&(s[0]=n.x,s[1]=n.y),this.program.use(i).set({uPass:t,uFrom:this.from,uTo:this.to,uFacing:this.facing,uTime:a,uGrown:o,uWide:this.wide,uHand:s,uFocal:this.wide*1.2}),e.bindVertexArray(this.vao),e.disable(e.DEPTH_TEST),e.depthMask(!1),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,($t+1)*2,t===2?_e:fe),t===2){let{from:r,to:l,wide:u}=this,[d,c]=i.uFall,f=r[1]+(l[1]-r[1])*.27;this.patch.use(i).set({uPatch:[r[0]+d*u*1.1,f+c*u*1.1,u*1.5,u*1.25],uShade:.15*Math.min(1,o*2.5)}),e.drawArrays(e.TRIANGLE_STRIP,0,4)}e.enable(e.DEPTH_TEST),e.depthMask(!0)}};var at=144,de=24,vt=260,ze=X+`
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
    float t = float(gl_VertexID >> 1) / float(${de}), side = float(gl_VertexID & 1) * 2.0 - 1.0;
    strip(at(t - 0.02), at(t), at(t + 0.02), side, 0.5);
    float gone = abs(aString.x) / 3.1416;      // how far round from the top it starts, 0 to 1
    vGrown = t - clamp((uHalf - gone) * 7.0, 0.0, 1.0) * 1.05;
    vFrom = aString.x; vLoud = aLoud;
  }
`,Ce=ot+`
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
`,Bt=class{constructor(t,i){this.gl=t,this.program=new z(t,ze,Ce),this.vao=t.createVertexArray(),t.bindVertexArray(this.vao);let o=11,a=this.list=new Float32Array(at*2);for(let n=0;n<at;n++)o=o*16807%2147483647,a[n*2]=((n+.5)/at-.5)*G,a[n*2+1]=o/2147483647;S(t,a),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0),t.vertexAttribDivisor(0,1),this.loud=new Float32Array(at),this.loudBuf=S(t,this.loud,t.DYNAMIC_DRAW),t.enableVertexAttribArray(1),t.vertexAttribPointer(1,1,t.FLOAT,!1,0,0),t.vertexAttribDivisor(1,1),t.bindVertexArray(null),this.sides=[-1,1].map(()=>new st(t,vt,i)),this.turn=2.25,this.on=!1}place(t,i){if(this.on=!!t&&window.innerWidth>1100&&t.getClientRects().length>0,!this.on)return;let o=t.getScreenCTM(),a=i.main.getBoundingClientRect(),n=330*o.d;this.ring=[500*o.a+o.e-a.left,350*o.d+o.f-a.top,n],this.top=this.ring[1]-n,this.bottom=this.ring[1]+n,this.sides.forEach((e,s)=>{e.fill(vt,0);for(let r=0;r<vt;r++){let l=r/(vt-1),u=l*Math.PI*(s?1:-1),d=e.o(r),c=e.at;c[d]=this.ring[0]+Math.sin(u)*n,c[d+1]=this.ring[1]-Math.cos(u)*n,c[d+2]=0,c[d+3]=l*1e3}e.moved(0,vt-1)})}pluck(t,i){let o=Math.atan2(t-this.ring[0],this.ring[1]-i);for(let a=0;a<at;a++){let n=Math.sin((this.list[a*2]-o)/2);this.loud[a]=Math.max(this.loud[a],.9*Math.exp(-n*n*420))}}brush(t,i,o,a,n){let{ring:e,turn:s,list:r,loud:l}=this,u=Math.min(1,Math.hypot(o-t,a-i)/24);for(let d=0;d<at;d++){let c=r[d*2],f=c+s,p=n.seen(e[0]+e[2]*Math.sin(c),e[1]-e[2]*Math.cos(c),0),v=n.seen(e[0]+e[2]*Math.sin(f),e[1]-e[2]*Math.cos(f),-e[2]*ue),m=(x,w)=>(v[0]-p[0])*(w-p[1])-(v[1]-p[1])*(x-p[0]),b=(x,w)=>(o-t)*(w-i)-(a-i)*(x-t);m(t,i)*m(o,a)<0&&b(p[0],p[1])*b(v[0],v[1])<0&&(l[d]=Math.max(l[d],.35+.65*u))}}draw(t,i,o,a){if(i<=.002)return;let{gl:n,ring:e,loud:s}=this,r=Math.exp(-o*2.4);for(let l=0;l<at;l++)s[l]=s[l]<.01?0:s[l]*r;this.turn=2.25+Math.sin(a*.16)*.4,this.program.use(t).set({uPass:0,uRing:e,uTime:a,uDeep:e[2]*ue,uHalf:i*1.16,uTurn:this.turn,uPale:[.945,.933,.902]}),n.bindVertexArray(this.vao),n.bindBuffer(n.ARRAY_BUFFER,this.loudBuf),n.bufferSubData(n.ARRAY_BUFFER,0,s),n.disable(n.DEPTH_TEST),n.depthMask(!1),n.drawArraysInstanced(n.TRIANGLE_STRIP,0,(de+1)*2,at),n.enable(n.DEPTH_TEST),n.depthMask(!0);for(let l of this.sides)for(let u of[1,0])l.draw(0,vt-1,u,t,i>.998?1e9:i*1e3)}},ue=1.5;var zt=0,jt=1,Kt=2,Nt=3,Rt=4,He=X+`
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
    gl_Position.z += vKind == ${Kt} ? 0.0022 : -0.002;                       // lines sit on top of what they are drawn on
    if (min(b1.w, b2.w) < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`,Ne=ot+`
  uniform vec3 uInk, uPale, uGround;
  uniform float uLine;
  in float vAlong;
  in float vStrong;
  flat in int vKind;
  void main() {
    float far = smoothstep(60.0, -190.0, vHigh), a = cover();
    vec3 rgb = mix(uPale, uGround, far * 0.55);
    if (vKind == ${jt}) rgb = uInk;
    if (vKind == ${Rt}) { rgb = uInk; a = smoothstep(0.7, -0.7, (length(vec2(vAlong, vLine.x)) - vLine.y) * uView.w); }
    if (vKind == ${Nt}) a *= smoothstep(0.35, 0.65, abs(fract(vAlong / 8.0) - 0.5) * 2.0) * 0.75;
    if (vKind == ${Kt}) {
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
`,Ve=X+`
  layout(location = 0) in vec4 aPoint;         // x, y, z and how light the face is
  out float vLight;
  void main() { vLight = aPoint.w; vLine = vec3(0.0); vPage = vec2(0.0); vRun = vec3(0.0); vSide = vec2(0.0); vHigh = aPoint.z; gl_Position = onCanvas(seen(aPoint.xyz)); }
`,Ue=`
  uniform vec3 uGround;
  in float vLight;
  out vec4 colour;
  void main() { colour = vec4(uGround + vLight, 1.0); }
`,Oe=9e3,Ge=1400,me=4e3,Ct=class{constructor(t,i){this.gl=t,this.max=i,this.n=0,this.at=new Float32Array(i*4),this.how=new Float32Array(i*4),this.vao=t.createVertexArray(),t.bindVertexArray(this.vao),S(t,_t),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0),this.atBuf=S(t,this.at,t.DYNAMIC_DRAW);for(let o=0;o<4;o++)t.enableVertexAttribArray(1+o),t.vertexAttribPointer(1+o,4,t.FLOAT,!1,16,o*16),t.vertexAttribDivisor(1+o,1);this.howBuf=S(t,this.how,t.DYNAMIC_DRAW);for(let o=0;o<2;o++)t.enableVertexAttribArray(5+o),t.vertexAttribPointer(5+o,4,t.FLOAT,!1,16,16+o*16),t.vertexAttribDivisor(5+o,1);t.bindVertexArray(null)}push(t,i,o,a,n,e,s,r){if(this.n>=this.max)return;let l=this.n++*4,u=this.at,d=this.how;u[l]=t,u[l+1]=i,u[l+2]=o,u[l+3]=a,d[l]=n,d[l+1]=e,d[l+2]=s,d[l+3]=r}again(){let t=(this.n-1)*4,i=this.at;this.push(i[t],i[t+1],i[t+2],i[t+3],0,0,0,0)}draw(){let{gl:t,n:i}=this;i<4||(t.bindBuffer(t.ARRAY_BUFFER,this.atBuf),t.bufferSubData(t.ARRAY_BUFFER,0,this.at,0,i*4),t.bindBuffer(t.ARRAY_BUFFER,this.howBuf),t.bufferSubData(t.ARRAY_BUFFER,0,this.how,0,i*4),t.bindVertexArray(this.vao),t.drawArraysInstanced(t.TRIANGLE_STRIP,0,4,i-3))}},Ht=class{constructor(t){this.gl=t,this.program=new z(t,He,Ne),this.filler=new z(t,Ve,Ue),this.lines=new Ct(t,Oe),this.tubes=new Ct(t,Ge),this.faces=new Float32Array(me*4),this.vao=t.createVertexArray(),t.bindVertexArray(this.vao),this.faceBuf=S(t,this.faces,t.DYNAMIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,4,t.FLOAT,!1,0,0),t.bindVertexArray(null),this.m=[1,0,0,0,0,1,0,0,0,0,1,0],this.p=[0,0,0],this.width=.75,this.strong=1}start(t){this.lines.n=this.tubes.n=this.nf=0,this.eye=t,this.strong=1}move(t){this.m=t,this.scale=Math.hypot(t[0],t[4],t[8])}put(t,i,o){let a=this.m,n=this.p;return n[0]=a[0]*t+a[1]*i+a[2]*o+a[3],n[1]=a[4]*t+a[5]*i+a[6]*o+a[7],n[2]=a[8]*t+a[9]*i+a[10]*o+a[11],n}face(t,i){let o=this.faces,a=[],n=t.length/3;if(!(this.nf+(n-2)*3>me)){for(let e=0;e<n;e++)a.push(this.put(t[e*3],t[e*3+1],t[e*3+2]).slice());if(i===void 0){let e=a[1].map((c,f)=>c-a[0][f]),s=a[n-1].map((c,f)=>c-a[0][f]),r=e[1]*s[2]-e[2]*s[1],l=e[2]*s[0]-e[0]*s[2],u=e[0]*s[1]-e[1]*s[0],d=(Math.hypot(r,l,u)||1)*(u<0?-1:1);i=.075*Math.max(0,(-.42*r-.62*l+.5*u)/d)}for(let e=1;e<n-1;e++)for(let s of[a[0],a[e],a[e+1]]){let r=this.nf++*4;o[r]=s[0],o[r+1]=s[1],o[r+2]=s[2],o[r+3]=i}}}edge(t,i,o,a,n,e,s=zt){let r=this.lines,l=this.width,u=this.strong,d=this.put(t,i,o).slice(),c=this.put(a,n,e),f=Math.hypot(c[0]-d[0],c[1]-d[1],c[2]-d[2]);r.push(d[0],d[1],d[2],0,l,s,u,0),r.push(d[0],d[1],d[2],0,l,s,u,1),r.push(c[0],c[1],c[2],f,l,s,u,1),r.push(c[0],c[1],c[2],f,l,s,u,0)}outline(t){let i=t.length;for(let o=0;o<i;o+=3){let a=(o+3)%i;this.edge(t[o],t[o+1],t[o+2],t[a],t[a+1],t[a+2])}}curve(t,i=0,o=zt){let a=i?this.tubes:this.lines,n=i?i*this.scale:this.width,e=i?Kt:o,s=0,r=null;for(let l=0;l<t.length;l+=3){let u=this.put(t[l],t[l+1],t[l+2]);r&&(s+=Math.hypot(u[0]-r[0],u[1]-r[1],u[2]-r[2])),l||a.push(u[0],u[1],u[2],0,n,e,this.strong,0),a.push(u[0],u[1],u[2],s,n,e,this.strong,1),r=u.slice()}a.again()}circle(t,i,o,a,n,e,{fill:s=!1,line:r=!0,light:l,kind:u=zt,n:d=40}={}){if(r&&this.bow([t,i,o],a,n,e,0,Math.PI,d,u),!s)return;let c=[];for(let f=0;f<24;f++){let p=f/24*G,v=Math.cos(p)*a,m=Math.sin(p)*a;c.push(t+n[0]*v+e[0]*m,i+n[1]*v+e[1]*m,o+n[2]*v+e[2]*m)}this.face(c,l)}bow(t,i,o,a,n,e,s=40,r=zt){let l=this.lines,u=this.strong;s=Math.max(6,Math.ceil(s*e/Math.PI));let d=0,c,f,p;for(let v=-1;v<=s+1;v++){let m=n-e+2*e*v/s,b=Math.cos(m)*i,x=Math.sin(m)*i,w=this.put(t[0]+o[0]*b+a[0]*x,t[1]+o[1]*b+a[1]*x,t[2]+o[2]*b+a[2]*x);v>-1&&(d+=Math.hypot(w[0]-c,w[1]-f,w[2]-p)),c=w[0],f=w[1],p=w[2],l.push(w[0],w[1],w[2],d,this.width,r,u,v>=0&&v<=s?1:0)}}shows(t,i){let o=this.put(...t),a=this.eye,n=this.m,e=0;for(let s=0;s<3;s++)e+=(n[s*4]*i[0]+n[s*4+1]*i[1]+n[s*4+2]*i[2])*(a[s]-o[s]);return e>0}facing(t,i,o,a){let n=this.eye,e=this.m,s=this.put(...t),r=0,l=0;for(let d=0;d<3;d++){let c=n[d]-s[d];r+=(e[d*4]*o[0]+e[d*4+1]*o[1]+e[d*4+2]*o[2])*c,l+=(e[d*4]*a[0]+e[d*4+1]*a[1]+e[d*4+2]*a[2])*c}let u=Math.hypot(r,l)/this.scale/this.scale;return[Math.atan2(l,r),u>i?Math.acos(i/u):0]}bar(t,i,o,a,n,{slant:e=0,rings:s=[],light:r=.02}={}){let[l,u]=this.facing(t,o,a,n),d=Math.hypot(i[0]-t[0],i[1]-t[1],i[2]-t[2]),c=[0,1,2].map(v=>(i[v]-t[v])/d),f=[0,1,2].map(v=>a[v]+c[v]*e);if(e&&this.circle(...t,o,f,n,{fill:!0,light:r,line:!1}),u){let v=(b,x,w)=>[0,1,2].map(y=>b[y]+w[y]*Math.cos(x)*o+n[y]*Math.sin(x)*o),m=[v(t,l-u,f),v(i,l-u,a),v(i,l+u,a),v(t,l+u,f)];this.face(m.flat(),r),this.edge(...m[0],...m[1]),this.edge(...m[2],...m[3]),this.bow(t,o,f,n,l,u),s.forEach(b=>this.bow(b,o,a,n,l,u))}let p=this.shows(i,c);return this.circle(...i,o,a,n,{fill:!0,light:p?void 0:r}),p}dot(t,i,o,a){let n=this.lines,e=this.put(t,i,o),s=a*this.scale,r=this.strong;s<.2||(n.push(e[0]-s,e[1],e[2],-s,s,Rt,r,0),n.push(e[0]-s,e[1],e[2],-s,s,Rt,r,1),n.push(e[0]+s,e[1],e[2],s,s,Rt,r,1),n.push(e[0]+s,e[1],e[2],s,s,Rt,r,0))}draw(t){let{gl:i}=this,o={uPass:0,uPale:[.945,.933,.902],uGround:[.0196,.0196,.0196],uLine:this.width};this.nf&&(this.filler.use(t).set(o),i.bindVertexArray(this.vao),i.bindBuffer(i.ARRAY_BUFFER,this.faceBuf),i.bufferSubData(i.ARRAY_BUFFER,0,this.faces,0,this.nf*4),i.drawArrays(i.TRIANGLES,0,this.nf)),this.program.use(t).set(o),this.tubes.draw(),i.depthMask(!1),this.lines.draw(),i.depthMask(!0)}};function ve(h,t,i,o,a){let n=Math.max(4,h.total/(i-4)),e=Math.min(i,Math.ceil(h.total/n)+1),s={n:e,step:n,x:new Float32Array(e),y:new Float32Array(e),z:new Float32Array(e),px:new Float32Array(e),py:new Float32Array(e),shown:new Uint8Array(e).fill(1),under:new Uint8Array(e),paper:new Uint8Array(e),free:new Float32Array(e),deep:new Float32Array(e)},r=Math.min(e,Math.ceil(h.heroEnd/n)),l=t.top,u=h.bands.map((c,f)=>{let p=c.getBoundingClientRect();return{end:h.bandEnd[f],top:p.top+window.scrollY-l,bottom:p.bottom+window.scrollY-l,pale:Ye(c),sway:We[c.id]}});for(let c=0,f=0,p=0;c<e;c++){let v=Math.min(c*n,h.total);for(;f<h.lens.length-2&&h.lens[f+1]<v;)f++;for(;p<u.length-1&&v>u[p].end;)p++;let m=M((v-h.lens[f])/Math.max(1e-6,h.lens[f+1]-h.lens[f]),0,1);s.px[c]=E(h.xs[f],h.xs[f+1],m),s.py[c]=E(h.ys[f],h.ys[f+1],m),s.z[c]=E(h.zs[f],h.zs[f+1],m);let b=u[p],x=c<r;s.under[c]=x?0:1,s.deep[c]=F(0,240,h.heroEnd-v),s.paper[c]=b.pale?1:0;let w=Math.min(s.px[c],t.W-s.px[c])/Math.min(150,t.W*.2);s.free[c]=x?E(.3,1,F(0,1,w)):b.sway===void 0?.55:b.sway}o.forEach(c=>qe(s,c));let d=Xe(s,h);if(a){let c=Math.max(0,Math.floor(a.start/n)-ft),f=Math.min(e-1,Math.ceil(a.end/n)+ft);for(let p=c;p<=f;p++)s.under[p]=d[p]=0,p>=c+ft&&p<=f-ft&&(s.free[p]=0)}$e(s);for(let c=0;c<e;c++){let f=c<r?s.z[c]:(3+s.free[c]*(16+9*Math.sin(c*n*.011)))*F(-1,60,c-r);s.z[c]=d[c]?E(Math.max(2,f),-14,F(0,1,d[c])):f,d[c]&&c<r&&(s.under[c]=1)}Qt(s.z,5),Qt(s.z,5);for(let c=0;c<e;c++){let f=(t.D-s.z[c])/t.D,p=t.W/2,v=E(t.vh/2,s.py[c]-t.vh*.1,F(0,300,c*n-h.heroEnd));s.x[c]=p+(s.px[c]-p)*f,s.y[c]=v+(s.py[c]-v)*f}return s}var We={experience:0,projects:.3,capabilities:.14},ft=85;function Ye(h){let t=getComputedStyle(h).backgroundColor.match(/[\d.]+/g)||[0,0,0];return t[0]*.3+t[1]*.59+t[2]*.11>128}function qe(h,t){for(let i=Math.max(0,Math.ceil(t.start/h.step));i<=t.end/h.step&&i<h.n;i++)h.shown[i]=0,h.free[i]=0}function Xe(h,t){let{step:i,n:o}=h,a=200,n={},e=5,s=new Float32Array(o),r=Math.round(28/i);(t.textBoxes||[]).forEach(l=>{for(let u=Math.floor((l[1]-20)/a);u<=Math.floor((l[3]+20)/a);u++)(n[u]=n[u]||[]).push(l)});for(let l=0;l<o;l++){let u=n[Math.floor(h.py[l]/a)],d=h.px[l],c=h.py[l];if(!(!u||!u.some(f=>d>f[0]-e&&d<f[2]+e&&c>f[1]-e&&c<f[3]+e)))for(let f=-r;f<=r;f++)l+f>=0&&l+f<o&&(s[l+f]=Math.max(s[l+f],1-Math.abs(f)/(r+1)))}for(let l=0;l<o;l++)s[l]&&(h.free[l]=0);return s}function $e(h){let{free:t,n:i,step:o}=h,a=170,n=new Float32Array(i),e=0;for(let s=0;s<i;s++)e=t[s]===0||s===0?0:e+o,n[s]=e;e=1e4;for(let s=i-1;s>=0;s--)e=t[s]===0?0:e+o,n[s]=Math.min(n[s],e);Qt(t,20);for(let s=0;s<i;s++)t[s]*=F(0,a,n[s])}function Qt(h,t){let i=h.length,o=h.slice(),a=0,n=0;for(let e=-t;e<i;e++)e+t<i&&(a+=o[e+t],n++),e-t>0&&(a-=o[e-t-1],n--),e>=0&&(h[e]=a/n)}var pt=24*Math.PI/180,Zt=[.8137,-.5812,216.2],rt=168,Vt={yaw:.36,pitch:-.2},C=[1,0,0],_=[0,1,0],pe=[0,0,1],H=[-130,-190,103],N=[130,-190,103],$=[230,-50,50],j=[230,190,50],K=[-230,190,50],Q=[-230,-50,50],yt=[-80,-50,130],xt=[80,-50,130],wt=[80,190,130],bt=[-80,190,130],je=-120,R=h=>[h[0],h[1],je],Y=(...h)=>h.flat(),Ke=[Y(H,N,xt,yt),Y(Q,H,yt,bt,K),Y(yt,xt,wt,bt),Y(N,$,j,wt,xt),Y(H,N,R(N),R(H)),Y(H,Q,R(Q),R(H)),Y(N,$,R($),R(N)),Y(Q,K,R(K),R(Q)),Y($,j,R(j),R($)),Y(K,bt,wt,j,R(j),R(K)),Y(R(H),R(N),R($),R(j),R(K),R(Q))],Qe=[[H,N],[N,$],[$,j],[j,wt],[wt,bt],[bt,K],[K,Q],[Q,H],[H,yt],[N,xt],[yt,xt],[yt,bt],[xt,wt],...[H,N,$,j,K,Q].map(h=>[h,R(h)]),...[H,N,$,j,K,Q].map((h,t,i)=>[R(h),R(i[(t+1)%6])])].map(h=>h.flat()),Ze=[-196,189,196,189,178,262,112,356,68,356,-178,262],we=[{x:0,y:250,r:56,hub:16},{x:-150,y:230,r:34,hub:10},{x:150,y:230,r:34,hub:10},{x:90,y:330,r:22,hub:6}],Jt=(h,t,i,o,a=18)=>{let n=[];for(let e=0;e<=a;e++){let s=e/a,r=1-s;for(let l=0;l<3;l++)n.push(r*r*r*h[l]+3*r*r*s*t[l]+3*r*s*s*i[l]+s*s*s*o[l])}return n},Je=[Jt([-226,10,-10],[-290,10,-10],[-300,60,30],[-342,60,50]),Jt([-226,50,-40],[-280,50,-40],[-288,90,10],[-342,92,40]),Jt([-226,90,-70],[-270,90,-70],[-276,120,-20],[-342,122,24])],Ut={case:{away:[0,0,0],from:0,to:.01},intake:{away:[0,-170,-20],from:.34,to:.74},fan:{away:[0,-250,120],from:.42,to:.84},hoses:{away:[-190,10,40],from:.36,to:.76},gauge:{away:[190,30,90],from:.5,to:.88}};[-1,1].forEach(h=>[0,1,2,3].forEach(t=>{Ut["cyl"+h+t]={away:[h*Math.sin(pt)*230,-Math.cos(pt)*230,0],from:.1+t*.05+(h>0?.03:0),to:.5+t*.05}}));we.forEach((h,t)=>{Ut["pulley"+t]={away:[h.x*.3,20,230+t*30],from:.2+t*.04,to:.58+t*.04}});var ti=[["fan",32,-382,30],["hoses",-334,60,50],["cyl10",214,-176,60],["gauge",306,84,62],["pulley3",104,348,rt]],Ot=class{constructor(t){this.labels=t,this.yaw=Vt.yaw,this.pitch=Vt.pitch,this.vyaw=this.vpitch=0,this.held=!1,this.idle=0,this.run=0,this.turned=0,this.built=0,this.time=0,this.body=new Array(12).fill(0),this.m=new Array(12).fill(0),this.on=!1}place(t,i){this.box=t,this.k=t.w/760,this.cx=t.x+t.w/2,this.cy=t.y+t.h/2,this.top=t.y-200,this.bottom=t.y+t.h+120,this.ends=this.labels.map(o=>{if(!o.getClientRects().length)return null;let a=o.getBoundingClientRect();return{l:a.left-i.left,r:a.right-i.left,t:a.top-i.top,b:a.bottom-i.top}})}grab(t,i){this.vyaw=t,this.vpitch=i,this.turn(t,i),this.idle=0}turn(t,i){this.yaw=M(this.yaw+t,-1.35,1.35),this.pitch=M(this.pitch+i,-.85,.5)}update(t,i,o,a,n){if(!this.held){this.turn(this.vyaw,this.vpitch),this.vyaw*=Math.exp(-t*4),this.vpitch*=Math.exp(-t*4),this.idle+=t;let x=F(1.6,4,this.idle)*(1-Math.exp(-t*1.4));this.yaw+=(Vt.yaw-this.yaw)*x,this.pitch+=(Vt.pitch-this.pitch)*x}let e=a>.995?1:0;this.run+=(e-this.run)*(1-Math.exp(-t*(e?1.3:5))),this.turned+=t*this.run,this.built=o,this.time=i;let{run:s,k:r,body:l}=this,u=1-o,d=this.yaw-n.x*.12+Math.sin(i*.35)*.045+u*.7,c=this.pitch+n.y*.08-u*.14,f=Math.cos(d),p=Math.sin(d),v=Math.cos(c),m=Math.sin(c),b=[f,0,p,m*p,v,-m*f,-v*p,m,v*f];for(let x=0;x<3;x++)for(let w=0;w<3;w++)l[x*4+w]=b[x*3+w]*r;l[3]=this.cx+Math.sin(i*61)*.45*s,l[7]=this.cy+Math.sin(i*47)*.7*s,l[11]=0}part(t,i){let o=Ut[i],a=1-le((this.built-o.from)/Math.max(.001,o.to-o.from)),{body:n,m:e}=this;for(let s=0;s<12;s++)e[s]=n[s];for(let s=0;s<3;s++)e[s*4+3]+=(n[s*4]*o.away[0]+n[s*4+1]*o.away[1]+n[s*4+2]*o.away[2])*a;return t.move(e),t.strong=1,a}guide(t,i,o,a,n,e){if(o<.03)return;let s=Ut[i].away;t.strong=Math.min(1,o*3)*.6,t.edge(a,n,e,a-s[0]*o,n-s[1]*o,e-s[2]*o,Nt),t.strong=1}draw(t){let i=this.turned,o;this.part(t,"case"),Ke.forEach(e=>t.face(e)),Qe.forEach(e=>t.edge(...e)),ii(t,Ze,58,74);for(let e of[-1,1]){let s=[.8825,0,-.4706*e];for(let r of[-30,170])t.circle(e*210,r,61.5,5,s,_,{n:14});for(let r=-90;r<=20;r+=22)t.edge(e*230.5,-20,r,e*230.5,160,r)}t.circle(0,70,130.5,44,C,_,{n:48}),t.circle(0,70,130.5,37,C,_,{n:44});for(let e of[-1,1])for(let s=0;s<4;s++){let r="cyl"+e+s,l=[e*Math.sin(pt),-Math.cos(pt),0],u=[Math.cos(pt),e*Math.sin(pt),0],d=(s%2?33:-39)*-e,c=s<2?40:-50,f=(g,L=0)=>[e*150+u[0]*(d+L)+l[0]*g,-120+u[1]*(d+L)+l[1]*g];o=this.part(t,r);let p=f(0),v=[Zt[0]*e,Zt[1]],m=v[0]*l[0]+v[1]*l[1],b=(Zt[2]-v[0]*p[0]-v[1]*p[1])/m+1.5,x=-(v[0]*u[0]+v[1]*u[1])/m,w=f(b),y=f(140);if(t.bar([...w,c],[...y,c],31,u,pe,{slant:x,rings:[128,100,92,84].map(g=>[...f(g),c])})&&t.circle(...f(140.5),c,11,u,pe,{n:18}),s<2){let g=f(b+27);t.circle(...g,c+32,12,u,l,{fill:!0,light:.02,n:24}),t.circle(...g,c+32.5,6.5,u,l,{n:18})}this.guide(t,r,o,...w,c)}o=this.part(t,"intake"),xe(t,-22,-212,-40,22,-190,40),xe(t,-50,-290,-75,50,-210,75);for(let e of[-270,-250,-230]){t.edge(-35,e,75.5,35,e,75.5);for(let s of[-1,1])t.edge(s*50.5,e,-60,s*50.5,e,60)}this.guide(t,"intake",o,0,-190,0),o=this.part(t,"fan"),t.curve([0,-350,0,0,-290,0],7),oi(t,0,-350,-24,30,27,44),t.circle(0,-350,8,27,C,_,{fill:!0});for(let e=0;e<8;e++){let s=e/8*G+i*11,r=Math.cos(s),l=Math.sin(s);t.edge(r*5,-350+l*5,14,r*25,-350+l*25,14)}t.dot(0,-350,16,5),this.guide(t,"fan",o,0,-306,0),this.part(t,"hoses"),Je.forEach((e,s)=>{t.curve(e,9);let r=e.length/3-1,[l,u,d]=[e[r*3],e[r*3+1],e[r*3+2]];t.circle(l,u,d,9,[.25,0,.97],_,{fill:!0,n:20});for(let c=0;c<3;c++){let f=(1-(c/3+s*.13+i*.34+this.time*.04)%1)*r,p=Math.min(r-1,f|0),v=f-p,m=b=>E(e[p*3+b],e[p*3+3+b],v);t.dot(m(0),m(1),m(2)+9.5,4.2*F(0,.8,f)*F(r,r-.8,f))}}),o=this.part(t,"gauge"),t.curve([228,60,10,280,60,36],7),t.bar([280,60,40],[280,60,62],40,C,_),t.circle(280,60,62.5,34,C,_,{n:44});for(let e=0;e<=8;e++){let s=Math.PI*(.8+e/8*1.4),r=Math.cos(s),l=Math.sin(s),u=e%4?28:24;t.edge(280+r*u,60+l*u,63,280+r*32,60+l*32,63)}let a=Math.PI*(.8+1.4*(.12+this.run*(.52+.04*Math.sin(this.time*7.3)+.02*Math.sin(this.time*17))));t.width*=1.5,t.edge(280-Math.cos(a)*6,60-Math.sin(a)*6,66,280+Math.cos(a)*27,60+Math.sin(a)*27,66,jt),t.width/=1.5,this.guide(t,"gauge",o,240,60,30),we.forEach((e,s)=>{o=this.part(t,"pulley"+s);let r=e.r-2.6,l=i*340/e.r;t.curve([e.x,e.y,74,e.x,e.y,rt-11],5),t.bar([e.x,e.y,rt-11],[e.x,e.y,rt+11],r,C,_),t.circle(e.x,e.y,rt+11.5,e.hub,C,_,{n:24});let u=e.r>40?5:3,d=(r+e.hub)/2;for(let c=0;c<u;c++){let f=l+c/u*G;t.circle(e.x+Math.cos(f)*d,e.y+Math.sin(f)*d,rt+11.5,(r-e.hub)*.2,C,_,{n:14})}this.guide(t,"pulley"+s,o,e.x,e.y,rt-11)});let n=F(.94,1,this.built);n>0&&ti.forEach(([e,s,r,l],u)=>{let d=this.ends[u];if(!d)return;this.part(t,e);let c=t.put(s,r,l).slice();t.strong=n,t.move(ei),t.dot(c[0],c[1],c[2],2.6),t.edge(M(c[0],d.l+8,d.r-8),M(c[1],d.t,d.b),0,c[0],c[1],c[2],Nt)})}belt(t,i,o,a){let{body:n,box:e,k:s,i0:r,i1:l}=this,u=t.at,d=(c,f)=>{let p=(i.px[c]-e.x)/s-380,v=(i.py[c]-e.y)/s-410;for(let m=0;m<3;m++)f[m]=n[m*4]*p+n[m*4+1]*v+n[m*4+2]*rt+n[m*4+3];return f};for(let c=Math.max(o,r);c<=Math.min(a,l);c++){let f=t.o(c),p=d(c,ye);u[f]=p[0],u[f+1]=p[1],u[f+2]=p[2]}for(let[c,f]of[[r,-1],[l,1]]){let p=d(c,ye),v=[p[0]-i.x[c],p[1]-i.y[c],p[2]-i.z[c]];for(let m=1;m<ft;m++){let b=c+f*m,x=1-F(0,ft,m);if(b<o||b>a)continue;let w=t.o(b);for(let y=0;y<3;y++)u[w+y]+=v[y]*x}}}},ei=[1,0,0,0,0,1,0,0,0,0,1,0],ye=[0,0,0];function xe(h,t,i,o,a,n,e){let s=r=>[r&1?a:t,r&2?n:i,r&4?e:o];[[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]].forEach(r=>h.face(r.flatMap(s))),[[0,1],[1,3],[3,2],[2,0],[4,5],[5,7],[7,6],[6,4],[0,4],[1,5],[2,6],[3,7]].forEach(([r,l])=>h.edge(...s(r),...s(l)))}function ii(h,t,i,o){let a=t.length/2,n=r=>Array.from({length:a},(l,u)=>[t[u*2],t[u*2+1],r]),e=n(i),s=n(o);h.face(s.flat()),h.outline(s.flat()),h.outline(e.flat());for(let r=0;r<a;r++){let l=(r+1)%a;h.face([...e[r],...e[l],...s[l],...s[r]]),h.edge(...e[r],...s[r])}}function oi(h,t,i,o,a,n,e){let s=(u,d,c)=>[t+Math.cos(d)*u,i+Math.sin(d)*u,c],[r,l]=h.facing([t,i,a],e,C,_);for(let u=0;u<20;u++){let d=u/20*G,c=(u+1)/20*G;h.face([...s(n,d,a),...s(e,d,a),...s(e,c,a),...s(n,c,a)]),h.face([...s(e,d,o),...s(e,d,a),...s(e,c,a),...s(e,c,o)],.02)}if(h.circle(t,i,a,n,C,_),h.circle(t,i,a,e,C,_,{n:48}),l){h.bow([t,i,o],e,C,_,r,l,48);for(let u of[r-l,r+l])h.edge(...s(e,u,o),...s(e,u,a))}}var si=11,gt=1500,ai=.4,Gt=class{constructor(t,i){this.line=new st(t,gt,i),this.a=[0,0],this.b=[0,0],this.ox=this.oy=this.k=0,this.mx=this.my=this.vx=this.vy=0,this.on=!1}place(t,i){let o=t.pts[0],a=t.pts[t.pts.length-1];this.a=o,this.b=a,this.ex=i.W/2,this.ey=i.H-i.vh/2,this.D=i.D,this.R=Math.abs(a[1]-o[1])*.1,this.top=o[1]-40,this.bottom=a[1]+260,this.line.fill(gt,1)}pull(t,i,o){this.ox=t,this.oy=i,this.k=o}update(t,i){let{a:o,b:a,R:n,ox:e,oy:s,k:r}=this,l=a[0]+e,u=a[1]+s,d=this.line.at,c=Math.max(1,Math.ceil(t/.008)),f=t/c;for(let x=0;x<c;x++)this.vx+=((e*.5-this.mx)*150-this.vx*4.2)*f,this.vy+=((s*.5-this.my)*190-this.vy*4.6)*f,this.mx+=this.vx*f,this.my+=this.vy*f;let p=(this.mx-e*.5)*(1-r*.6)+Math.sin(i*.8)*2.2*(1-r),v=(this.my-s*.5)*(1-r*.6),m=n*Math.pow(1-r,.75)+.4,b=3;for(let x=0;x<gt;x++){let w=x/(gt-1),y=M((w-.07)/.86,0,1),g=4*w*(1-w),L=m*F(0,.09,y)*F(1,.91,y),tt=y*si*G+Math.PI/2,O=this.line.o(x),B=E(o[0],l,w)+p*g,et=E(o[1],u,w)+v*g,it=(b+L)/this.D;d[O]=B-(B-this.ex)*it+Math.cos(tt)*L,d[O+1]=et-(et-this.ey)*it+Math.sin(tt)*L*ai*(1-r),d[O+2]=b+L+Math.sin(tt)*L,d[O+3]=w*1e3}this.line.moved(0,gt-1)}draw(t,i,o){o>.001&&this.line.draw(0,gt-1,t,i,o>.998?1e9:o*1e3)}};var ht=3,Wt=class{build(t){this.g=t;let i=this.m=Math.ceil(t.n/ht)+1,o=this.born;["ox","oy","oz","vx","vy","vz"].forEach(a=>{this[a]=new Float32Array(i)}),this.free=new Float32Array(i).map((a,n)=>t.free[Math.min(t.n-1,n*ht)]),this.born=new Float32Array(i).fill(-1),o&&this.born.set(o.subarray(0,i)),this.live=0,this.tip=0}passed(t,i){let{born:o,g:a,m:n}=this,e=Math.min(n,Math.floor(t/(a.step*ht)));for(let s=e-1;s>=0&&o[s]<0;s--)o[s]=this.old?i:i-99;for(let s=e;s<n&&o[s]>=0;s++)o[s]=-1;this.tip=t,this.old=!0}step(t,i,o,a,n){let{ox:e,oy:s,oz:r,vx:l,vy:u,vz:d,free:c,g:f}=this,p=ht*f.step,v=760*760/(p*p),m=Math.max(1,Math.ceil(t/.008)),b=t/m,x=70;i=Math.max(1,Math.floor(i/ht)),o=Math.min(this.m-2,Math.ceil(o/ht)),this.live=0;for(let w=0;w<m;w++){for(let y=i;y<=o;y++){if(c[y]<.01){e[y]=s[y]=r[y]=l[y]=u[y]=d[y]=0;continue}let g=v*(e[y-1]-2*e[y]+e[y+1])-30*e[y]-2.2*l[y],L=v*(s[y-1]-2*s[y]+s[y+1])-30*s[y]-2.2*u[y],tt=v*(r[y-1]-2*r[y]+r[y+1])-30*r[y]-2.2*d[y];if(a){let O=Math.min(f.n-1,y*ht),B=n.seen(f.x[O]+e[y],f.y[O]+s[y],f.z[O]),et=B[0]-a.x,it=B[1]-a.y,Lt=Math.hypot(et,it);if(Lt<x){let Xt=(1-Lt/x)*c[y];g+=(a.vx*15+et/(Lt+6)*2600)*Xt,L+=(a.vy*15+it/(Lt+6)*2600)*Xt,tt-=Math.hypot(a.vx,a.vy)*9*Xt}}l[y]=M(l[y]+g*b,-1600,1600),u[y]=M(u[y]+L*b,-1600,1600),d[y]=M(d[y]+tt*b,-1600,1600)}for(let y=i;y<=o;y++)e[y]=M(e[y]+l[y]*b,-80,80),s[y]=M(s[y]+u[y]*b,-80,80),r[y]=M(r[y]+d[y]*b,-90,90)}for(let w=i;w<=o;w++)this.live=Math.max(this.live,Math.abs(l[w])+Math.abs(u[w])+Math.abs(d[w]))}write(t,i,o,a){let{ox:n,oy:e,oz:s,free:r,born:l,g:u}=this,d=t.at,c=m=>{let b=(a-l[m])/.26;return l[m]<0||b>14?0:b*Math.exp(1-b)*r[m]},f=-1,p=0,v=0;for(let m=i;m<=o;m++){let b=m/ht,x=Math.min(this.m-2,b|0),w=b-x,y=t.o(m),g=m*u.step,L=E(r[x],r[x+1],w),tt=E(n[x],n[x+1],w),O=E(e[x],e[x+1],w),B=E(s[x],s[x+1],w);if(L>.01){x!==f&&(f=x,p=c(x),v=c(x+1));let et=E(p,v,w)*F(0,150,this.tip-g),it=L*3.2;tt+=Math.sin(g*.017+1.3)*16*et+Math.sin(a*.62+g*.006)*it,O+=(Math.sin(g*.0135)+.35*Math.sin(g*.029+4))*20*et+Math.sin(a*.5+g*.0085+1.3)*it,B+=Math.sin(g*.012+2.1)*70*et+Math.sin(a*.44+g*.0075)*it*3.4}B<0&&u.z[m]>1.5&&(B=E(Math.max(1.5-u.z[m],B),B,u.deep[m])),d[y]=u.x[m]+tt,d[y+1]=u.y[m]+O,d[y+2]=u.z[m]+B}}};var Ae=document.documentElement,mt=document.querySelector("main"),ut=window.portfolioThread,re=window.matchMedia("(hover: none)").matches,ni=window.matchMedia("(prefers-reduced-motion: reduce)").matches,qt=h=>document.getElementById(h),A,U,Ft,dt,lt,Tt,T,Z,J=null,k=null,Mt=new Wt,Et=0,Me=0,ct=0,oe=0,se=0,Yt=null,ae="";function ri(h){let t=Math.round;return[h.total,h.heroEnd,mt.clientWidth,mt.scrollHeight,window.innerHeight].map(t).join()+h.figs.map(i=>i.id+[i.start,i.end,i.pts[0][0],i.pts[0][1]].map(t)).join(";")+(h.textBoxes||[]).map(i=>i.map(t).join()).join(";")}function hi(h){let t=ri(h);if(J=h,t===ae)return;ae=t,A.layout();let{figSpin:i,engine:o,coil:a}=J.figById,n=(J.gaps||[]).slice(),e=mt.getBoundingClientRect();if(Ft.draw(["heroL1","heroL2"].map(qt),e,ut.ascentOf,A.dpr),dt.on=!!i,i&&(dt.place(i,M(A.W*.104,90,190),A.W),n.push({start:i.start+7,end:E(i.start,i.end,Dt)})),lt.place(document.querySelector(".skillmap__lines"),A),Z.on=!!a,T.on=!!o,a&&(Z.place(a,A),n.push({start:a.start+7,end:J.total+99})),k=ve(J,A,U.max,n,o),o){let s=qt("engine").getBoundingClientRect();T.place({x:s.left-e.left,y:s.top-e.top,w:s.width,h:s.height},e),T.i0=Math.ceil(o.start/k.step),T.i1=Math.floor(o.end/k.step)}U.plan(k),Mt.build(k),q()}var P={x:0,y:0,vx:0,vy:0,seen:-1e9};function ci(){re||window.addEventListener("pointermove",h=>{let t=performance.now(),i=Math.max(8,t-P.seen)/1e3;i<.2&&(P.vx=E(P.vx,(h.clientX-P.x)/i,.5),P.vy=E(P.vy,(h.clientY-P.y)/i,.5)),P.x=h.clientX,P.y=h.clientY,P.seen=t,A.look.tx=(h.clientX/window.innerWidth-.5)*2,A.look.ty=(h.clientY/window.innerHeight-.5)*2,q()},{passive:!0})}function li(h){let t=0,i=0;h.setAttribute("data-cursor","Drag"),h.addEventListener("pointerdown",a=>{a.button||(T.held=!0,T.vyaw=T.vpitch=0,t=a.clientX,i=a.clientY,h.setPointerCapture(a.pointerId),h.classList.add("is-held"))}),h.addEventListener("pointermove",a=>{T.held&&(T.grab((a.clientX-t)*.008,a.pointerType==="touch"?0:(a.clientY-i)*.006),t=a.clientX,i=a.clientY)});let o=()=>{T.held=!1,h.classList.remove("is-held")};h.addEventListener("pointerup",o),h.addEventListener("pointercancel",o)}function fi(){document.querySelectorAll(".skill").forEach(h=>h.addEventListener("pointerenter",()=>{if(!lt.on)return;let t=(h.querySelector(".skill__dot")||h).getBoundingClientRect(),i=mt.getBoundingClientRect();lt.pluck(t.left+t.width/2-i.left,t.top+t.height/2-i.top),q()}))}var q=()=>{se=12},be=-1,te=0,At={x:0,y:0,on:!1},V={uFocus:[.01,.006],uInk:[1,.231,.071],uName:0},ee=h=>M((Et-h.start)/Math.max(1,h.end-h.start),0,1);function Ee(h){let t=M((h-oe)/1e3,.001,.05);if(oe=h,ct+=t,Yt&&(hi(Yt),Yt=null),!J||!k)return!1;let i=window.scrollY,o=A.look,a=1-Math.exp(-t*5);i!==be&&(be=i,q()),o.x+=(o.tx-o.x)*a,o.y+=(o.ty-o.y)*a,(Math.abs(o.tx-o.x)+Math.abs(o.ty-o.y)>.002||Mt.live>.6)&&q();let n=i-A.top-80,e=n+A.vh+160,s=Math.min(k.n-1,Math.ceil(Et/k.step)+1),r=-1,l=-1,u=!1;for(let g=0;g<=s;g+=8)k.py[g]>n&&k.py[g]<e&&(r<0&&(r=g),l=g,u=u||k.free[g]>.05);let d=g=>g.on&&g.top<e&&g.bottom>n,c=d(dt),f=d(lt),p=d(T),v=d(Z);if((u||c||f||p||v)&&q(),se<=0)return!1;se--,A.aim(i);let m=!re&&performance.now()-P.seen<400,b={x:P.x-A.left,y:P.y+i-A.top,vx:P.vx,vy:P.vy};if(r>=0&&(r=Math.max(0,r-8),l=Math.min(s,l+8),Mt.passed(Et,ct),Mt.step(t,r,l,m?b:null,A),P.vx*=Math.exp(-t*9),P.vy*=Math.exp(-t*9),Mt.write(U,r,l,ct)),p){let g=T.box.y+A.top-A.vh*.92,L=M((i-g)/(A.vh*.66),0,1);T.update(t,ct,L,ee(J.figById.engine),o),r>=0&&T.belt(U,k,r,l),T.wrap.classList.toggle("is-built",L>.97)}r>=0&&U.moved(r,l),v&&Z.update(t,ct),f&&m&&At.on&&lt.brush(At.x,At.y,b.x,b.y,A),At.x=b.x,At.y=b.y,At.on=m,te+=((p?120*T.k:0)-te)*a,A.clear(),Ft.bind(),Object.assign(V,{uEye:A.eye,uView:A.view,uFall:[.26-o.x*.2,.44-o.y*.18],uRadius:ce.radius,uDrawn:Et,uShade:.62,uNameBox:Ft.box,uFocal:te});let x=c?Math.min(1,ee(J.figById.figSpin)*1.15):0,w=v?ee(J.figById.coil):0,{gl:y}=A;return y.blendEquation(y.MAX),c&&dt.draw(2,V,x,ct,b),v&&Z.draw(2,V,w),r>=0&&U.draw(r,l,2,V),y.blendEquation(y.FUNC_ADD),p&&(Tt.start(A.eye),T.draw(Tt),Tt.draw(V)),r>=0&&(U.draw(r,l,1,V),U.draw(r,l,0,V)),v&&(Z.draw(1,V,w),Z.draw(0,V,w)),c&&dt.draw(0,V,x,ct,b),f&&lt.draw(V,Me,t,ct),!0}var D={n:0,sum:0,level:0},ne=/[?&]3d\b/.test(location.search);function ui(h){if(h>250)return;if(D.n++,D.sum+=h,D.n>20&&D.sum/D.n>90&&!ne){Pt();return}if(D.n<70)return;let t=D.sum/D.n;if(D.n=D.sum=0,!(t<27)){if(D.level++,D.level===1)A.sharp=1.25;else if(D.level===2)A.sharp=1;else if(t>50&&!ne){Pt();return}A.layout()}}var he=!1,ie=0;function Re(h){if(!he)return;let t;try{t=Ee(h)}catch(i){console.error(i),Pt();return}t&&ie&&ui(h-ie),ie=h,requestAnimationFrame(Re)}function Pt(){he=!1,Ae.classList.remove("has-stage"),A.canvas.remove(),ut.detach()}var ce={};function ge(){let h=mt.clientWidth;ce.radius=M(h*78e-5,.95,1.35)}function di(){if(!ut||!mt||!qt("heroL1")||ni){ut&&ut.skip();return}let h=/[?&]still\b/.test(location.search);try{A=new St(mt,{touch:re,anyway:ne||h});let i=A.gl;U=new st(i,9e3),Ft=new It(i),dt=new kt(i),lt=new Bt(i,U),Z=new Gt(i,U),Tt=new Ht(i)}catch{ut.skip();return}let t=document.querySelector(".engine-wrap");if(T=new Ot(Array.from(t.querySelectorAll(".ecall"))),T.wrap=t,ge(),qt("thread").after(A.canvas),Ae.classList.add("has-stage"),ci(),li(t),fi(),window.addEventListener("resize",()=>{ge(),ae=""}),A.canvas.addEventListener("webglcontextlost",Pt),ut.attach({plan(i){Yt=i,q()},drawn(i){Et=i,q()},half(i){Me=i,q()},pull(i,o,a){Z.pull(i,o,a),q()}}),h){window.stage3d={stage:A,thread:U,fibres:dt,strings:lt,pen:Tt,engine:T,coil:Z,name:Ft,motion:Mt,ptr:P,frame:Ee,wake:q,stop:Pt,shared:V,size:ce,get geo(){return k},get T(){return J},setDrawn(i){Et=i}};return}he=!0,requestAnimationFrame(i=>{oe=i,Re(i)})}di();
