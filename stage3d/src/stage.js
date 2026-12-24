import {
  DirectionalLight, HemisphereLight, PCFShadowMap, PerspectiveCamera, Scene, ShaderChunk, SRGBColorSpace, Vector3, WebGLRenderer
} from 'three';
import './room.js';
import { clamp } from './util.js';

// Smoother, wider shadow edges than the stock five taps.
ShaderChunk.shadowmap_pars_fragment = ShaderChunk.shadowmap_pars_fragment.replace(
  /shadow = \(\s*texture\( shadowMap, vec3\( shadowCoord\.xy \+ vogelDiskSample\( 0, 5, phi \)[\s\S]*?\* 0\.2;/,
  `shadow = 0.0;
   for ( int i = 0; i < 16; i ++ ) shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, 16, phi ) * radius, shadowCoord.z ) );
   shadow *= 0.0625;`);

/* One canvas for the whole page. World units are CSS pixels of <main>: x to the right, y up (so page
   y is negative) and z towards the reader. The plane z = 0 lines up exactly with the page, and the
   view shifts like a window as you scroll or move the pointer, so things in front of the page and
   behind it slide past each other while whatever touches it stays put. */
export class Stage {
  constructor(main, { touch, anyway }) {
    this.main = main;
    this.touch = touch;
    const c = this.canvas = document.createElement('canvas');
    c.className = 'stage3d'; c.setAttribute('aria-hidden', 'true');
    // without a graphics card this would crawl, so the browser is asked to refuse and the page stays flat
    const r = this.renderer = new WebGLRenderer({ canvas: c, alpha: true, antialias: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !anyway });
    r.outputColorSpace = SRGBColorSpace;
    r.setClearColor(0x000000, 0);
    r.shadowMap.enabled = true;
    r.shadowMap.type = PCFShadowMap;
    r.localClippingEnabled = true;                     // the needle goes under the page too
    this.scene = new Scene();
    this.cam = new PerspectiveCamera();
    this.cam.matrixAutoUpdate = true;
    this.look = { x: 0, y: 0, tx: 0, ty: 0 };

    this.key = new DirectionalLight(0xffffff, 2.1);
    this.key.castShadow = true;
    const sh = this.key.shadow, size = touch ? 1024 : 2048;
    sh.mapSize.set(size, size);
    sh.radius = touch ? 2.2 : 4;
    sh.bias = -0.0006; sh.normalBias = 1.2;
    this.dir = new Vector3(-0.42, 0.72, 1).normalize();
    this.scene.add(this.key, this.key.target);
    this.scene.add(new HemisphereLight(0xffffff, 0x8a8178, 0.8));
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
    this.D = Math.max(1150, this.vh * 1.45);
    // A little spare height above and below. Touch scrolling runs ahead of scripts, so phones get more.
    const over = Math.round(this.vh * (this.touch ? 0.3 : 0.08));
    this.CH = Math.min(this.H, this.vh + over * 2); this.over = over;
    const dpr = Math.min(window.devicePixelRatio || 1, this.sharp || (this.touch ? 2 : 1.75)), key = [this.W, this.CH, dpr].join();
    if (key !== this.sized) { this.sized = key; this.renderer.setPixelRatio(dpr); this.renderer.setSize(this.W, this.CH, true); }
    const sh = this.key.shadow.camera, hw = this.W / 2 + 60, hh = this.CH / 2 + 160;
    sh.left = -hw; sh.right = hw; sh.top = hh; sh.bottom = -hh; sh.near = 200; sh.far = 2800;
    sh.updateProjectionMatrix();
  }

  view(scrollY) {
    const { W, vh, D, cam } = this;
    const y0 = clamp(scrollY - this.top - this.over, 0, this.H - this.CH);
    this.y0 = y0;
    this.canvas.style.transform = `translate3d(0,${y0}px,0)`;
    const cx = W / 2 + this.look.x * W * 0.12, cy = -(scrollY - this.top + vh / 2) + this.look.y * vh * 0.14;
    const near = 200, far = D + 1400, k = near / D;
    cam.position.set(cx, cy, D);
    cam.projectionMatrix.makePerspective((0 - cx) * k, (W - cx) * k, (-y0 - cy) * k, (-(y0 + this.CH) - cy) * k, near, far, this.renderer.coordinateSystem);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    // shadow frustum follows the view in whole shadow texels, so edges don't crawl
    const mid = new Vector3(W / 2, -(y0 + this.CH / 2), 0);
    const step = (this.CH + 320) / this.key.shadow.mapSize.y;
    mid.y = Math.round(mid.y / step) * step;
    this.key.target.position.copy(mid);
    this.key.position.copy(mid).addScaledVector(this.dir, 1500);
  }

  // cheaper shadows, for slower machines
  softer() {
    const sh = this.key.shadow; sh.mapSize.set(1024, 1024); sh.radius = 2.2;
    if (sh.map) { sh.map.dispose(); sh.map = null; }
  }

  // Build the shaders of everything in the scene, in the background where the browser can.
  warm() { return this.renderer.compileAsync(this.scene, this.cam).catch(() => {}); }

  // a point in the scene, as a place on the page
  project(v) {
    v.applyMatrix4(this.cam.matrixWorldInverse).applyMatrix4(this.cam.projectionMatrix);
    v.x = (v.x + 1) / 2 * this.W; v.y = this.y0 + (1 - v.y) / 2 * this.CH;
    return v;
  }

  render() { this.renderer.render(this.scene, this.cam); }
}
