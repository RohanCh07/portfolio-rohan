import { ShaderChunk, Vector3 } from 'three';

/* The room the page is lit in: soft boxes in the dark, seen as reflections on the needle and the
   machined parts and as a little soft light on everything else. They are worked out in the shader,
   so nothing has to be rendered or downloaded for them before the page can open. */
const BOXES = [                                        // width, height, where it hangs, brightness
  [9, 5, [-5, 8, 5], 4.95], [3, 9, [9, 2, 3], 2.75], [8, 1.2, [0, -7, 6], 1.2], [2, 7, [-10, 0, -2], 1.9], [5, 5, [3, 5, -9], 1.4]
];

const f = (n) => n.toFixed(4), v3 = (v) => `vec3(${f(v.x)}, ${f(v.y)}, ${f(v.z)})`;
const boxes = BOXES.map(([w, h, pos, k]) => {
  const c = new Vector3(...pos), d = c.length(); c.normalize();
  const u = new Vector3(0, 1, 0).cross(c).normalize(), v = c.clone().cross(u);
  return { c: v3(c), u: v3(u), v: v3(v), hw: w / 2 / d, hh: h / 2 / d, k };
});

const GLSL = /* glsl */`
  // how much of a soft box is seen looking along d, blurred by s
  float roomBox(vec3 d, vec3 c, vec3 u, vec3 v, vec2 h, float s) {
    float away = dot(d, c);
    if (away < 0.04) return 0.0;
    vec2 m = smoothstep(vec2(-s), vec2(s), h - abs(vec2(dot(d, u), dot(d, v)) / away)) * h / max(h, vec2(s * 0.8));
    return m.x * m.y * smoothstep(0.04, 0.35, away);
  }
  vec3 roomReflection(vec3 view, vec3 n, float rough) {
    vec3 d = normalize(mix(reflect(-view, n), n, pow4(rough)));
    d = transformDirectionByInverseViewMatrix(d, viewMatrix);
    float s = 0.05 + 2.0 * rough * rough, sum = 0.0018;
    ${boxes.map((b) => `sum += ${f(b.k)} * roomBox(d, ${b.c}, ${b.u}, ${b.v}, vec2(${f(b.hw)}, ${f(b.hh)}), s);`).join('\n    ')}
    return vec3(sum);
  }
  vec3 roomLight(vec3 n) {
    n = transformNormalByInverseViewMatrix(n, viewMatrix);
    float sum = 0.0018;
    ${boxes.map((b) => `sum += ${f(b.k * 4 * b.hw * b.hh)} * max(0.0, dot(n, ${b.c}));`).join('\n    ')}
    return vec3(sum);
  }
`;

ShaderChunk.lights_physical_pars_fragment += GLSL;
ShaderChunk.lights_fragment_maps += /* glsl */`
  #ifdef RE_IndirectDiffuse
    irradiance += roomLight(geometryNormal);
  #endif
  #ifdef RE_IndirectSpecular
    radiance += roomReflection(geometryViewDir, geometryNormal, material.roughness);
    #ifdef USE_CLEARCOAT
      clearcoatRadiance += roomReflection(geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness);
    #endif
  #endif
`;
