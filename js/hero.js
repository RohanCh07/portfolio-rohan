// First screen: the name stands in front of the funnel of light. Scrolling takes you through the letters, round the
// funnel, and into the light that grows at its tip. Behind that light the film is already waiting.
import { setLine, rings, Shapes } from './letters.js';
import { makeSpace, orbit } from './space.js';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ramp = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
const MARK = ['M3 0L17 0Q20 0 20 3L20 41Q20 44 17 44L3 44Q0 44 0 41L0 3Q0 0 3 0Z', null, 'M24 31L31 31L44 44L24 44Z'];
const bowl = () => { const r = [[24, 0], [30, 0]]; for (let i = 1; i < 60; i++) { const a = -Math.PI / 2 + Math.PI * i / 60; r.push([30 + 14 * Math.cos(a), 14 + 14 * Math.sin(a)]); } r.push([30, 28], [24, 28]); return r; };
export const markRings = () => [rings(MARK[0], 1, 0, 0, 1)[0], bowl(), rings(MARK[2], 1, 0, 0, 1)[0]];

const SIZE = 200, NAME = 'Rohan';

// Where things stand for a window of w by h. The same numbers place the letters without 3D (site.css, .fly__name and .fly__say).
// size: letter size of the name. y: where it stands. tag, gap: the line below.
export function place(w, h) {
  const small = w <= 760, u = small ? w / 390 : Math.min(w, 2100) / 1536;
  if (small) return { u, size: 124 * u, y: h * .46, tag: 23 * u, gap: 44 * u, yaw: -9, pitch: 12.45, near: 1 };
  const size = Math.min(372 * u, h * .455);
  return { u, size, y: h * .525, tag: size * .113, gap: size * .22, yaw: -15, pitch: 12.45, near: 1 };
}
// The movement, in screens of scroll: .4 is the middle of the letters, 1.5 is all light.
export const PACE = .80;
// One pixel of the sky covers this many css pixels. The light lines are one such pixel thin.
const GRID = 1.333, GAIN = 1;

export function makeHero(canvas, font, count, line) {
  let shapes, cap;
  const build = () => {
    const f = font, t = f.track ?? -.05, air = f.air ?? .02; shapes = new Shapes(); cap = f.cap || .7;
    const add = (text, part, track, gap) => { const rs = setLine(f, text, SIZE, track, gap).words.flatMap(w => w.rings), xs = rs.flat().map(p => p[0]), a = (Math.min(...xs) + Math.max(...xs)) / 2; shapes.add(rs.map(r => r.map(p => [p[0] - a, p[1]])), part); };
    add(NAME, 0, t, air); add(line, 1, t * .4, air);
  };
  build();
  const space = makeSpace(canvas, { shapes, count });
  if (!space) return null;
  let view = { w: 1536, h: 864, dpr: 1 }, at = place(1536, 864);

  return {
    space,
    size(w, h, dpr) { view = { w, h, dpr }; at = place(w, h); canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); },
    // v: scroll in screens. time: seconds. open: 0 to 1, the opening. mouse: -1 to 1. rush: how fast the page moves.
    draw({ v = 0, time = 0, open = 1, mx = 0, my = 0, rush = 0, phase = time, bare = false }) {
      const { w, h, dpr } = view, cw = canvas.width, ch = canvas.height, s = v / PACE, o = Math.pow(1 - open, 2);
      // At rest the camera stands low and looks past the hole, so the far side lies flat across the screen.
      // Then it stays outside: it rises a little, leans over, and the funnel slides to the middle
      const go = ramp(.15, 1.75, s), lean = ramp(.1, 1.95, s), mid = ramp(.2, 1.35, s), el = lerp(15.4, 31, go) + my * .8 * (1 - go) + o * 7;
      const cam = orbit({ az: mx * 1.6 * (1 - go) - o * 18 + 34 * lean, el, dist: lerp(12, 8.1, ramp(0, 1.9, s)) + o * 3, ty: lerp(0, -1.0, mid), yaw: at.yaw * (1 - mid), pitch: lerp(at.pitch + my * .8 + o * 7, el, mid), roll: lerp(1, 17, lean) });
      const k = h / 864 * (w > 760 ? Math.max(1, lerp(1, w / h / 1.78, mid)) : lerp(1, .78, mid)), focal = lerp(918 * at.near, 1180, mid) * k * dpr * (1 + .55 * Math.pow(clamp((s - 1.45) / .5), 2)), cx = cw * .5, cy = ch * lerp(.5, .455, mid);
      const surf = [lerp(1, .95, mid), lerp(1.68, 1.35, mid), lerp(2.11, 1.4, mid), lerp(1.48, 2, mid)];
      // the light at the tip of the funnel
      const tip = lerp(.9, 2.05, ramp(.55, 1.2, s)), q = [-cam.eye[0], -tip - .2 - cam.eye[1], -cam.eye[2]], dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], gd = dt(q, cam.fwd);
      const gx = cx + dt(q, cam.right) * focal / gd, gy = cy - dt(q, cam.up) * focal / gd, grow = clamp((s - .86) / 1.02), R = 864 * k * dpr * lerp(.085, .165, grow) * (1 + 5.4 * Math.pow(clamp((s - 1.5) / .42), 2.2));

      // the name and its line grow as one, and turn to glass before they leave
      const e = Math.exp(2.45 * s) * lerp(.94, 1, 1 - Math.pow(1 - clamp((open - .15) / .85), 3)), a = (1 - ramp(.36, 1.0, s)) * ramp(.15, .7, open), show = ramp(0, .6, open), S = at.size / SIZE * dpr, T = at.tag / SIZE * dpr, oy = ch * .45;
      const put = (y, z, f) => [cw / 2 + mx * 5 * dpr * (1 - go), oy + (y * dpr + my * 3 * dpr - oy) * e, z * e, a * f], t2 = ramp(.35, .9, open);
      const words = bare || a <= .002 ? null : [put(at.y, S, 1), put(at.y + at.gap, T, t2)];
      const white = ramp(1.74, 1.90, s);
      if (white < 1) space.draw({
        ...cam, cx, cy, focal, surf, px: dpr, grid: GRID, phase: phase * .14 + s * 1.1, tip, both: ramp(.3, .8, s), hot: ramp(.6, 1.4, s), near: lerp(2.9, 1.1, go), fade: 11, haze: lerp(.0, .10, go), grain: lerp(.032, .040, go),
        stars: 1 - ramp(.5, 1.4, s), shift: [-mx * .004 + s * .02, my * .004 + s * .03], stretch: lerp(1, .8, go) + rush * 1.0 + o * 1.5, thin: ramp(.35, 1.0, s), gain: lerp(GAIN, .86, go), light: show * (1 - ramp(1.66, 1.88, s)),
        glow: [gx, gy, R, 1.25 * Math.pow(grow, 1.55) * (1 + 3 * ramp(1.5, 1.85, s))], dim: show, white, words,
        rest: [cw * .5, (at.y + at.size * (w > 760 ? .215 : .42)) * dpr, at.size * (w > 760 ? 1.0 : 1.7) * dpr, at.size * (w > 760 ? .23 : .52) * dpr], calm: 1 - ramp(.02, .3, v),
      });
      else { const g = clamp((v - 1.5) / .44), d = Math.hypot(cw, ch) / 2, r = d * 1.02 * Math.pow(g, 1.35), soft = d * lerp(.30, .95, g); space.clear(cw / 2, ch * .52, r - soft * (1 - g), soft); }
      return { x: gx / dpr, y: gy / dpr, e, a };
    },
  };
}
