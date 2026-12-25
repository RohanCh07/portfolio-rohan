import { clamp } from './util.js';

/* One canvas for the whole page. It follows the screen as you scroll, and its picture lines up with
   the page exactly at z = 0. The reader's eye moves with the scroll and the pointer, so what is in
   front of the page and what is behind it slide past each other while whatever touches it stays put. */
export class Stage {
  constructor(main, { touch, anyway }) {
    this.main = main;
    this.touch = touch;
    const c = this.canvas = document.createElement('canvas');
    c.className = 'stage3d'; c.setAttribute('aria-hidden', 'true');
    // without a graphics card this would crawl, so the browser is asked to refuse and the page stays flat
    const gl = this.gl = c.getContext('webgl2', {
      alpha: true, antialias: false, depth: true, stencil: false, premultipliedAlpha: true,
      powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !anyway
    });
    if (!gl) throw new Error('no WebGL 2 here');
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    gl.clearColor(0, 0, 0, 0);
    this.look = { x: 0, y: 0, tx: 0, ty: 0 };          // where the pointer is, -1 to 1, and where it is heading
    this.eye = [0, 0, 1000];
    this.view = [1, 1, 0, 1];
    this.sharp = 2;
  }

  layout() {
    const r = this.main.getBoundingClientRect();
    this.top = r.top + window.scrollY;
    this.left = r.left + window.scrollX;
    this.W = this.main.clientWidth;
    this.H = this.main.scrollHeight;
    // phones resize the window as their toolbar hides; keep the taller size so the canvas holds still
    this.vh = this.touch && this.lastW === this.W ? Math.max(this.vh, window.innerHeight) : window.innerHeight;
    this.lastW = this.W;
    this.D = Math.max(1000, this.vh * 1.3);
    // A little spare height above and below. Touch scrolling runs ahead of scripts, so phones get more.
    const over = this.over = Math.round(this.vh * (this.touch ? 0.3 : 0.08));
    this.CH = Math.min(this.H, this.vh + over * 2);
    const dpr = this.dpr = Math.min(window.devicePixelRatio || 1, this.sharp);
    const w = Math.round(this.W * dpr), h = Math.round(this.CH * dpr), c = this.canvas;
    if (c.width !== w || c.height !== h) {
      c.width = w; c.height = h; c.style.width = this.W + 'px'; c.style.height = this.CH + 'px';
    }
  }

  // Aim at the part of the page that is on screen.
  aim(scrollY) {
    const { W, vh, look } = this;
    const y0 = this.y0 = clamp(scrollY - this.top - this.over, 0, this.H - this.CH);
    this.canvas.style.transform = `translate3d(0,${y0}px,0)`;
    this.eye[0] = W / 2 + look.x * W * 0.13;
    this.eye[1] = scrollY - this.top + vh / 2 + look.y * vh * 0.15;
    this.eye[2] = this.D;
    this.view[0] = W; this.view[1] = this.CH; this.view[2] = y0; this.view[3] = this.dpr;
  }

  clear() {
    const { gl, canvas } = this;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.depthMask(true); gl.colorMask(true, true, true, true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  }

  // The point z in front of the page that is seen against the spot x, y on it.
  under(x, y, z) { const [ex, ey, d] = this.eye, k = (d - z) / d; return [ex + (x - ex) * k, ey + (y - ey) * k, z]; }

  // Where a point in space is seen against the page.
  seen(x, y, z) {
    const [ex, ey, d] = this.eye, k = d / (d - z);
    return [ex + (x - ex) * k, ey + (y - ey) * k, k];
  }
}
