// Turns text into flat 3D shapes that stay sharp at any size.
// Every edge carries a half pixel of soft fringe, so no multisampling is needed.
import earcut from './vendor/earcut.js';

const nums = s => s.trim().split(/[ ,]+/).map(Number);

// "M..L..Q..Z" -> closed rings of points, curves cut finely enough for a big zoom
export function rings(d, k = 1, ox = 0, oy = 0, flip = -1, tol = .035) {
  const out = []; let ring, x = 0, y = 0;
  const put = (a, b) => { ring.push([ox + a * k, oy + b * k * flip]); x = a; y = b; };
  for (const [, c, a] of d.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
    const n = a ? nums(a) : [];
    if (c === 'M') { ring = []; out.push(ring); put(n[0], n[1]); }
    else if (c === 'L') put(n[0], n[1]);
    else if (c === 'Q') {
      const x0 = x, y0 = y, [x1, y1, x2, y2] = n, m = Math.max(1, Math.ceil(Math.sqrt(Math.hypot(x0 - 2 * x1 + x2, y0 - 2 * y1 + y2) * k / (4 * tol))));
      for (let i = 1; i <= m; i++) { const t = i / m, u = 1 - t; put(u * u * x0 + 2 * u * t * x1 + t * t * x2, u * u * y0 + 2 * u * t * y1 + t * t * y2); }
    }
  }
  for (const r of out) { const a = r[0], b = r[r.length - 1]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-4) r.pop(); }
  return out.filter(r => r.length > 2);
}
const area = r => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return s / 2; };
const inside = (p, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };

export class Shapes {
  constructor() { this.v = []; this.i = []; this.parts = 0; }
  // rings of one part (a word, an icon). All of one part moves together.
  add(rs, part) {
    const big = rs.reduce((a, r) => Math.abs(area(r)) > Math.abs(area(a)) ? r : a), sign = Math.sign(area(big));
    const outer = [], holes = [];
    for (const r of rs) (Math.sign(area(r)) === sign ? outer : holes).push(r);
    for (const r of outer) if (area(r) < 0) r.reverse();
    for (const r of holes) if (area(r) > 0) r.reverse();
    for (const o of outer) {
      const mine = holes.filter(h => inside(h[0], o)), flat = [], starts = [], ids = [];
      for (const r of [o, ...mine]) {
        if (r !== o) starts.push(flat.length / 2);
        const base = this.v.length / 6, n = r.length;
        for (let i = 0; i < n; i++) {
          const a = r[(i + n - 1) % n], p = r[i], b = r[(i + 1) % n];
          let ax = p[1] - a[1], ay = a[0] - p[0], bx = b[1] - p[1], by = p[0] - b[0]; const la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by) || 1; ax /= la; ay /= la; bx /= lb; by /= lb;
          const q = Math.max(1 + ax * bx + ay * by, .3), nx = (ax + bx) / q, ny = (ay + by) / q;
          this.v.push(p[0], p[1], nx, ny, 0, part, p[0], p[1], nx, ny, 1, part); flat.push(p[0], p[1]); ids.push(base + i * 2);
        }
        for (let i = 0; i < n; i++) { const a = base + i * 2, b = base + ((i + 1) % n) * 2; this.i.push(a, a + 1, b, b, a + 1, b + 1); }
      }
      for (const t of earcut(flat, starts)) this.i.push(ids[t]);
    }
    this.parts = Math.max(this.parts, part + 1);
  }
}

// one line of text at x = 0, baseline y = 0. Returns the words with their own left edge and width.
export function setLine(font, text, size, track = -.041, wordSpace = -.07) {
  const k = size / 1000, words = []; let x = 0, w = null;
  for (let i = 0; i < text.length; i++) {
    const c = text[i], g = font.glyphs[c]; if (!g) continue;
    if (c === ' ') { x += (g[0] + (track + wordSpace) * 1000) * k; w = null; continue; }
    if (!w) { w = { x, rings: [], text: '' }; words.push(w); }
    if (g[1]) w.rings.push(...rings(g[1], k, x, 0)); w.text += c;
    x += (g[0] + (font.kern[c + text[i + 1]] || 0) + track * 1000) * k; w.end = x - track * size;
  }
  return { words, width: x - track * size };
}
