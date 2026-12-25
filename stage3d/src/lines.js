/* Everything in this layer is a line, drawn as a flat strip that faces the reader and is shaded to
   look round. That way a thread two pixels wide has clean edges on any screen, and going out of
   focus or throwing a soft shadow costs nothing extra.

   All positions are in the page's own CSS pixels: x to the right and y down from the corner of
   <main>, and z out of the page towards the reader. z = 0 is the page itself. */

// What a pass draws.
export const INK = 0, GAP = 1, SHADOW = 2;             // the line · the space it keeps clear in lines behind it · its shadow

export const LINE_VERT = /* glsl */`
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
    if (uPass == ${SHADOW}) {
      blur = 0.4 + max(0.0, p.z) * 0.07;
      a = vec3(a.xy + uFall * a.z, 0.0); b = vec3(b.xy + uFall * b.z, 0.0); p = vec3(p.xy + uFall * p.z, 0.0);
    }
    vec3 s = seen(p);
    vec2 d = seen(b).xy - seen(a).xy;
    float l = length(d);
    d = l > 1e-4 ? d / l : vec2(1.0, 0.0);
    vSide = vec2(-d.y, d.x);
    float w = radius * s.z, soft = 0.8 / uView.w + blur * s.z, reach = w + soft + (uPass == ${GAP} ? 1.2 : 0.0);
    vLine = vec3(side * reach, w, soft);
    vPage = s.xy + vSide * side * reach;
    gl_Position = onCanvas(vec3(vPage, s.z));
    if (uPass == ${INK}) gl_Position.z -= 0.0022;       // a shade nearer than the gap it has just cleared
  }
`;

export const LINE_FRAG = /* glsl */`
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
`;

// how much of a letter of the name covers a spot on the page (see name.js)
export const LETTER = /* glsl */`
  uniform sampler2D uName;
  uniform vec4 uNameBox;
  float letter(vec2 at, float blur) {
    vec2 q = (at - uNameBox.xy) / uNameBox.zw;
    return q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0 ? 0.0 : textureLod(uName, q, blur).r;
  }
`;
