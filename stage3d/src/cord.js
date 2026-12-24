import {
  BufferAttribute, BufferGeometry, Color, DataTexture, FloatType, Mesh, MeshDepthMaterial,
  MeshStandardMaterial, NearestFilter, RGBAFormat
} from 'three';

/* A three-ply twisted cord.
   The centre line lives in a small data texture and the vertex shader sweeps the plies round it,
   so moving the cord means rewriting a few hundred numbers instead of rebuilding a mesh.

   Three texels per sample:
     0  centre x, y, z        · length along the cord in space (sets the twist)
     1  a normal x, y, z      · length along the page's thread (sets how much is drawn)
     2  thickness · on paper (1 = clipped where it dips under the page) · unused · unused */
const TEX_W = 2048;
const PLIES = 3;
const SEG = 4;                       // steps across each ply
const RING = PLIES * (SEG + 1);      // vertices per sample

const PLY = /* glsl */`
  const float PLY_D = 0.46;          // ply centre, as a share of the cord's radius
  const float PLY_R = 0.54;          // ply radius
`;

const VERT_HEAD = /* glsl */`
  uniform highp sampler2D uData;
  uniform float uRadius, uPitch, uDrawn, uFlow;
  varying vec4 vCord;                // angle across the ply, twist length, drawn length, on paper
  varying vec3 vRun;                 // the way the ply runs
  varying float vHeight;
  ${PLY}
  vec4 cordAt(int i, int k) { return texelFetch(uData, ivec2(i & 2047, (i >> 11) * 3 + k), 0); }
`;

const VERT_BODY = /* glsl */`
  int ci = int(position.x);
  vec4 c0 = cordAt(ci, 0), c1 = cordAt(ci, 1), c2 = cordAt(ci, 2);
  vec3 cT = cordAt(ci + 1, 0).xyz - cordAt(max(ci - 1, 0), 0).xyz;
  cT = normalize(cT + vec3(1e-5, 0.0, 0.0));
  vec3 cN = normalize(c1.xyz - cT * dot(c1.xyz, cT) + vec3(0.0, 1e-6, 0.0)), cB = cross(cT, cN);
  float cR = uRadius * c2.x;
  float cPhi = position.y * 2.0943951 + (c0.w - uFlow) * 6.2831853 / uPitch;
  float ca = position.z, cs = sin(ca);
  float cP = PLY_D * cos(ca) + sqrt(PLY_R * PLY_R - PLY_D * PLY_D * cs * cs);
  vec3 eC = cos(cPhi) * cN + sin(cPhi) * cB;
  vec3 eT = cos(cPhi) * cB - sin(cPhi) * cN;
  vec3 eP = cos(ca) * eC + sin(ca) * eT;
  vec3 cRun = normalize(cT + eT * (PLY_D * uRadius * 6.2831853 / uPitch));
  vec3 cNorm = (cP * eP - PLY_D * eC) / PLY_R;
  cNorm = normalize(cNorm - cRun * dot(cNorm, cRun));
  vec3 cordPos = c0.xyz + eP * cP * cR;
  vCord = vec4(ca, c0.w - uFlow, c1.w, c2.y);
  vHeight = cordPos.z;
`;

const FRAG_HEAD = /* glsl */`
  uniform float uRadius, uPitch, uDrawn;
  varying vec4 vCord;
  varying vec3 vRun;
  varying float vHeight;
`;
const CLIP = /* glsl */`
  if (vCord.z > uDrawn) discard;
  if (vCord.w > 0.5 && vHeight < 0.0) discard;      // the page hides what has gone under it
`;
const NOISE = /* glsl */`
  float cHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float cNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(cHash(i), cHash(i + vec2(1, 0)), f.x), mix(cHash(i + vec2(0, 1)), cHash(i + vec2(1, 1)), f.x), f.y);
  }
  // the fine yarns inside a ply, twisted the opposite way to the cord
  float cYarn(float a, float s) {
    float q = a * 2.6 - s / uPitch * 5.0;
    return 0.62 * cNoise(vec2(q * 2.4, s * 0.05)) + 0.38 * cNoise(vec2(q * 6.5, s * 0.11 + 9.0));
  }
`;

function sweep(shader, uniforms, isDepth) {
  Object.assign(shader.uniforms, uniforms);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\n' + VERT_HEAD)
    .replace('#include <begin_vertex>', (isDepth ? VERT_BODY : '') + '\nvec3 transformed = cordPos;');
  if (!isDepth) {
    shader.vertexShader = shader.vertexShader
      .replace('#include <beginnormal_vertex>', VERT_BODY + '\nvec3 objectNormal = cNorm;\nvRun = normalize(normalMatrix * cRun);');
  }
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\n' + FRAG_HEAD + (isDepth ? '' : NOISE))
    .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + CLIP);
}

export class Cord {
  constructor({ max, radius, pitch = radius * 6.4, color = '#FF3B12', sheen = 0.5 }) {
    this.max = max;
    this.count = 0;
    this.radius = radius;
    const rows = Math.ceil((max + 2) / TEX_W) * 3;
    this.data = new Float32Array(TEX_W * rows * 4);
    this.tex = new DataTexture(this.data, TEX_W, rows, RGBAFormat, FloatType);
    this.tex.minFilter = this.tex.magFilter = NearestFilter;
    this.tex.generateMipmaps = false;
    this.uniforms = {
      uData: { value: this.tex }, uRadius: { value: radius }, uPitch: { value: pitch },
      uDrawn: { value: 1e9 }, uFlow: { value: 0 }, uSheen: { value: sheen }
    };

    const pos = new Float32Array(max * RING * 3);
    const idx = new Uint32Array((max - 1) * PLIES * SEG * 6);
    let p = 0, q = 0;
    for (let i = 0; i < max; i++) {
      for (let k = 0; k < PLIES; k++) for (let j = 0; j <= SEG; j++) {
        pos[p++] = i; pos[p++] = k; pos[p++] = (j / SEG * 2 - 1) * Math.PI / 3;
      }
    }
    for (let i = 0; i < max - 1; i++) {
      for (let k = 0; k < PLIES; k++) for (let j = 0; j < SEG; j++) {
        const a = i * RING + k * (SEG + 1) + j, b = a + 1, c = a + RING, d = c + 1;
        idx[q++] = a; idx[q++] = b; idx[q++] = c; idx[q++] = c; idx[q++] = b; idx[q++] = d;
      }
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(pos, 3));
    geo.setIndex(new BufferAttribute(idx, 1));

    const mat = new MeshStandardMaterial({ color: new Color(color), roughness: 0.82, metalness: 0 });
    mat.onBeforeCompile = (sh) => {
      sweep(sh, this.uniforms, false);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <color_fragment>', /* glsl */`
          float cEdge = abs(vCord.x) / 1.0471976;
          float cFib = cYarn(vCord.x, vCord.y);
          float cAo = mix(0.30, 1.0, smoothstep(1.0, 0.42, cEdge));
          diffuseColor.rgb *= cAo * (0.80 + 0.40 * cFib);`)
        .replace('#include <normal_fragment_maps>', /* glsl */`
          {
            float e = 0.09;
            float g = cYarn(vCord.x + e, vCord.y) - cYarn(vCord.x - e, vCord.y);
            normal = normalize(normal - normalize(cross(normal, vRun)) * g * 0.85);
          }`)
        // wool has no shine: a white highlight would wash the orange out to pink
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor = diffuseColor.rgb * 0.05; material.specularF90 = 0.04; material.specularColorBlended = material.specularColor;')
        .replace('#include <opaque_fragment>', /* glsl */`
          // loose fibres catch the light at the edges, which is what makes yarn look soft
          float cRim = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.2);
          outgoingLight += diffuse * cRim * uSheen * (0.35 + 0.65 * cFib);
          #include <opaque_fragment>`)
        .replace('uniform float uRadius', 'uniform float uSheen, uRadius');
    };
    const depth = new MeshDepthMaterial();
    depth.onBeforeCompile = (sh) => sweep(sh, this.uniforms, true);

    this.mesh = new Mesh(geo, mat);
    this.mesh.customDepthMaterial = depth;
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
  }

  // where sample i's three texels start in the data array
  at(i) { return ((i >> 11) * 3 * TEX_W + (i & 2047)) * 4; }

  point(i, x, y, z, drawn, thick = 1, paper = 0) {
    const o = this.at(i), d = this.data, row = TEX_W * 4;
    d[o] = x; d[o + 1] = y; d[o + 2] = z;
    d[o + row + 3] = drawn;
    d[o + row * 2] = thick; d[o + row * 2 + 1] = paper;
  }

  // Lengths and twist-free normals for samples a..b, after their points have been written.
  settle(count, a = 0, b = count - 1) {
    const d = this.data, row = TEX_W * 4;
    this.count = count;
    let o = this.at(a), nx, ny, nz, len = a ? d[o + 3] : 0;
    if (a) { nx = d[o + row]; ny = d[o + row + 1]; nz = d[o + row + 2]; }
    let tx = 0, ty = 0, tz = 0;
    for (let i = a; i <= b; i++) {
      o = this.at(i);
      const p = this.at(Math.max(i - 1, 0)), q = this.at(Math.min(i + 1, count - 1));
      let ux = d[q] - d[p], uy = d[q + 1] - d[p + 1], uz = d[q + 2] - d[p + 2];
      const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
      if (i > a) len += Math.hypot(d[o] - d[p], d[o + 1] - d[p + 1], d[o + 2] - d[p + 2]);
      if (nx === undefined) {
        // any direction square to the first tangent will do
        nx = -uy; ny = ux; nz = 0;
        if (Math.hypot(nx, ny) < 0.05) { nx = 1; ny = 0; }
      } else if (i > a) {
        // carry the normal along with the smallest turn between the two tangents
        const vx = ty * uz - tz * uy, vy = tz * ux - tx * uz, vz = tx * uy - ty * ux, c = tx * ux + ty * uy + tz * uz;
        if (c > -0.999) {
          const k = 1 / (1 + c), dt = vx * nx + vy * ny + vz * nz;
          const cx = vy * nz - vz * ny, cy = vz * nx - vx * nz, cz = vx * ny - vy * nx;
          nx = nx * c + cx + vx * dt * k; ny = ny * c + cy + vy * dt * k; nz = nz * c + cz + vz * dt * k;
        }
      }
      const dt2 = nx * ux + ny * uy + nz * uz; nx -= ux * dt2; ny -= uy * dt2; nz -= uz * dt2;
      const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      d[o + 3] = len; d[o + row] = nx; d[o + row + 1] = ny; d[o + row + 2] = nz;
      tx = ux; ty = uy; tz = uz;
    }
    // one spare sample past the end so the last ring still has a direction
    if (b === count - 1 && count < this.max + 1) {
      const e = this.at(count), l = this.at(count - 1), m = this.at(count - 2);
      for (let k = 0; k < 3; k++) d[e + k] = d[l + k] * 2 - d[m + k];
    }
    this.tex.needsUpdate = true;
  }

  show(first, last) {
    first = Math.max(0, first | 0); last = Math.min(this.count - 1, last | 0);
    this.mesh.visible = last > first;
    if (last > first) this.mesh.geometry.setDrawRange(first * PLIES * SEG * 6, (last - first) * PLIES * SEG * 6);
  }

  set drawn(v) { this.uniforms.uDrawn.value = v; }

  resize(r) {
    this.radius = r; this.uniforms.uRadius.value = r; this.uniforms.uPitch.value = r * 6.4;
  }
}
