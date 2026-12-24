import { ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, Path, Shape } from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GLYPHS } from './glyphs.js';

export const DEPTH = 0.19;           // how thick the letters are, in ems
const BEVEL = 0.008;

function outline(d, Kind) {
  const p = new Kind();
  for (const [, op, args] of d.matchAll(/([MLQ])([^MLQZ]*)/g)) {
    const n = args.trim().split(/\s+/).map((v) => v / 1000);
    if (op === 'M') p.moveTo(n[0], n[1]);
    else if (op === 'L') p.lineTo(n[0], n[1]);
    else p.quadraticCurveTo(n[0], n[1], n[2], n[3]);
  }
  p.closePath();
  return p;
}

// The faces are dead flat, so they stay one even colour like printed type; only the edges are rounded.
function flatFaces(geo) {
  const p = geo.attributes.position, n = geo.attributes.normal;
  for (let i = 0; i < p.count; i += 3) {
    const z = p.getZ(i), flat = Math.abs(z - p.getZ(i + 1)) < 1e-5 && Math.abs(z - p.getZ(i + 2)) < 1e-5;
    if (flat) for (let k = 0; k < 3; k++) n.setXYZ(i + k, 0, 0, z > -DEPTH / 2 ? 1 : -1);
  }
  return geo;
}

const cache = {};
function glyph(ch) {
  if (cache[ch]) return cache[ch];
  const parts = GLYPHS[ch].split('Z').filter(Boolean);
  const shape = outline(parts[0], Shape);
  shape.holes = parts.slice(1).map((d) => outline(d, Path));
  let geo = new ExtrudeGeometry(shape, {
    depth: DEPTH - BEVEL * 2, curveSegments: 10, bevelEnabled: true,
    bevelThickness: BEVEL, bevelSize: BEVEL, bevelOffset: -BEVEL, bevelSegments: 2
  });
  geo.translate(0, 0, BEVEL - DEPTH);      // the face sits on the page, the thickness goes back from it
  geo = flatFaces(toCreasedNormals(geo, 0.6));
  return (cache[ch] = geo);
}

// Where every letter of an element sits, in main's coordinates, ignoring any slide it is still doing.
export function measure(el, mainRect, ascent) {
  const out = [], cs = getComputedStyle(el), fs = parseFloat(cs.fontSize), rg = document.createRange();
  let x = 0, y = 0, n = el;
  while (n) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
  const now = el.getBoundingClientRect();
  const dx = now.left + window.scrollX - x, dy = now.top + window.scrollY - y;
  const text = el.firstChild;
  for (let i = 0; i < text.data.length; i++) {
    const ch = text.data[i].toUpperCase();
    if (!GLYPHS[ch]) continue;
    rg.setStart(text, i); rg.setEnd(text, i + 1);
    const r = rg.getBoundingClientRect();
    out.push({ ch, fs, x: r.left - dx - mainRect.left, y: r.top - dy + ascent * fs - mainRect.top });
  }
  return out;
}

export class Letters {
  constructor(text) {
    this.group = new Group();
    this.mat = new MeshStandardMaterial({ color: '#EAE8E1', roughness: 0.62, metalness: 0 })          // lit, this comes out as the page's #F1EEE6;
    this.items = [];
    text.toUpperCase().split('').filter((ch) => GLYPHS[ch]).forEach((ch, i) => this.item(i, ch));
  }

  item(i, ch) {
    let m = this.items[i];
    if (!m) { m = this.items[i] = new Mesh(glyph(ch), this.mat); m.castShadow = m.receiveShadow = true; this.group.add(m); }
    return m;
  }

  place(list) {
    list.forEach((l, i) => {
      const m = this.item(i, l.ch);
      m.scale.setScalar(l.fs);
      m.position.set(l.x, -l.y, 0);
      m.userData = l;
    });
    this.list = list;
    this.bottom = Math.max(...list.map((l) => l.y));
    this.top = Math.min(...list.map((l) => l.y - l.fs * 0.7));
    this.mask = null;
  }

  // A picture of the letters grown by `grow` px: where it is filled, the cord has a letter in its way.
  coverage(grow) {
    const x0 = Math.floor(Math.min(...this.list.map((l) => l.x)) - 20), x1 = Math.ceil(Math.max(...this.list.map((l) => l.x + l.fs)) + 20);
    const y0 = Math.floor(this.top - 20), y1 = Math.ceil(this.bottom + 20);
    const c = document.createElement('canvas'); c.width = x1 - x0; c.height = y1 - y0;
    const g = c.getContext('2d', { willReadFrequently: true });
    this.list.forEach((l) => {
      const k = l.fs / 1000;
      g.setTransform(k, 0, 0, -k, l.x - x0, l.y - y0);
      const p = new Path2D(GLYPHS[l.ch]);
      g.fill(p); g.lineJoin = 'round'; g.lineWidth = grow * 2 / k; g.stroke(p);
    });
    const px = g.getImageData(0, 0, c.width, c.height).data, w = c.width, h = c.height;
    return (x, y) => { x = Math.round(x - x0); y = Math.round(y - y0); return x >= 0 && y >= 0 && x < w && y < h && px[(y * w + x) * 4 + 3] > 100; };
  }
}
