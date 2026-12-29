/* Rohan Chauhan — portfolio
   theme · menu · reveals · project filter · fitted names · the scroll thread */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  var year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- theme: always the black / ivory look ---------- */
  delete root.dataset.theme;
  try { localStorage.removeItem('theme'); } catch (e) {}

  /* ---------- mobile menu ---------- */
  var header = $('#header');
  var menuBtn = $('#menuButton');
  function setMenu(open) {
    header.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.textContent = open ? 'Close' : 'Menu';
    document.body.style.overflow = open ? 'hidden' : '';
  }
  menuBtn.addEventListener('click', function () { setMenu(!header.classList.contains('is-open')); });
  $$('.nav a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  /* ---------- reveals ---------- */
  var revealEls = $$('.reveal, .project, .arc');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.05 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  var navLinks = $$('.nav a');
  if ('IntersectionObserver' in window) {
    var navIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) navLinks.forEach(function (a) { a.classList.toggle('is-current', a.getAttribute('href') === '#' + en.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['home', 'intro', 'capabilities', 'projects', 'experience', 'about', 'contact'].forEach(function (id) {
      var el = document.getElementById(id); if (el) navIO.observe(el);
    });
  }

  /* ---------- giant project names fill the width ---------- */
  function fitNames() {
    $$('.project:not([hidden]) .project__name').forEach(function (h) {
      var lines = $$('.fit', h);
      var avail = h.clientWidth;
      if (!avail) return;
      h.style.setProperty('--fs', '100px');
      var widest = 0;
      lines.forEach(function (l) { widest = Math.max(widest, l.scrollWidth); });
      if (!widest) return;
      var size = 100 * avail * 0.99 / widest;
      var cap = window.innerHeight * (lines.length > 1 ? 0.22 : 0.34);
      h.style.setProperty('--fs', Math.max(30, Math.min(size, cap, 360)).toFixed(1) + 'px');
    });
  }

  /* ---------- light/dark alternation of visible bands ---------- */
  function retone() {
    $$('.band').filter(function (b) { return !b.hidden; }).forEach(function (b, i) {
      var ink = b.dataset.tone ? b.dataset.tone === 'ink' : i % 2 === 0;
      b.classList.toggle('tone-ink', ink);
      b.classList.toggle('tone-paper', !ink);
    });
  }

  /* ---------- the thread ---------- */
  var main = $('main');
  var svg = $('#thread');
  var NS = 'http://www.w3.org/2000/svg';
  var PROJECT_PATTERNS = [
    '0.3,0 0.16,0.24 0.24,0.5,n 0.52,0.6 0.8,0.52 0.84,0.8 0.7,1',
    '0.7,0 0.84,0.22 0.76,0.48,n 0.48,0.42 0.2,0.5 0.16,0.8 0.3,1'
  ];
  var T = null; // current thread state

  function mk(name, attrs) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }

  // Smooth curve through points (Catmull-Rom → cubic Bézier). Points flagged "m" start a new
  // run, so the thread can hand over to a drawing and pick up after it.
  // Returns the path data plus samples computed with plain maths — measuring a long SVG path
  // with getPointAtLength() thousands of times freezes the page, so we never do that.
  function curve(pts) {
    var runs = [[]];
    pts.forEach(function (p) {
      if (p.flag.indexOf('m') !== -1 && runs[runs.length - 1].length) runs.push([]);
      runs[runs.length - 1].push(p);
    });
    // Each run becomes its own <path>: browsers restart the dash pattern at every "M" inside a
    // single path, which made the stretch after a break draw far ahead of the tip.
    var d = [], lens = [], xs = [], ys = [], total = 0, pieces = [], gaps = [], runStart = 0;
    runs.filter(function (r) { return r.length > 1; }).forEach(function (run) {
      if (d.length) {
        pieces.push({ d: d.join(' '), start: runStart, end: total });
        // a break hands the thread over to a drawing (the capabilities circle): give that drawing
        // its own stretch of scroll, as long as the half-circle it draws, so the thread never waits
        var gx = xs[xs.length - 1], gy = ys[ys.length - 1], q = run[0];
        var gl = Math.hypot(q.x - gx, q.y - gy) * Math.PI / 2, g0 = total;
        for (var gk = 1; gk <= 24; gk++) { lens.push(g0 + gl * gk / 24); xs.push(gx + (q.x - gx) * gk / 24); ys.push(gy + (q.y - gy) * gk / 24); }
        total += gl; gaps.push({ start: g0, end: total });
      }
      runStart = total;
      d = [];
      d.push('M' + run[0].x.toFixed(1) + ' ' + run[0].y.toFixed(1));
      if (!lens.length) { lens.push(total); xs.push(run[0].x); ys.push(run[0].y); }
      run[0].len = total;
      for (var i = 0; i < run.length - 1; i++) {
        var p0 = run[i - 1] || run[i], p1 = run[i], p2 = run[i + 1], p3 = run[i + 2] || p2;
        var c1x = p1.x + (p2.x - p0.x) / 6, c1y = p1.y + (p2.y - p0.y) / 6;
        var c2x = p2.x - (p3.x - p1.x) / 6, c2y = p2.y - (p3.y - p1.y) / 6;
        if (p2.ctrl) {                       // rounded corner (quadratic as cubic)
          c1x = p1.x + (p2.ctrl.x - p1.x) * 2 / 3; c1y = p1.y + (p2.ctrl.y - p1.y) * 2 / 3;
          c2x = p2.x + (p2.ctrl.x - p2.x) * 2 / 3; c2y = p2.y + (p2.ctrl.y - p2.y) * 2 / 3;
        } else if (p1.line && p2.line) {     // straight trace
          c1x = p1.x + (p2.x - p1.x) / 3; c1y = p1.y + (p2.y - p1.y) / 3;
          c2x = p1.x + (p2.x - p1.x) * 2 / 3; c2y = p1.y + (p2.y - p1.y) * 2 / 3;
        } else {
          if (p1.line && p0 !== p1) { c1x = p1.x + (p1.x - p0.x) * 0.33 * Math.min(1, Math.hypot(p2.x - p1.x, p2.y - p1.y) / (Math.hypot(p1.x - p0.x, p1.y - p0.y) || 1)); c1y = p1.y + (p1.y - p0.y) * 0.33 * Math.min(1, Math.hypot(p2.x - p1.x, p2.y - p1.y) / (Math.hypot(p1.x - p0.x, p1.y - p0.y) || 1)); }
          if (p2.line && p3 !== p2) { c2x = p2.x - (p3.x - p2.x) * 0.33 * Math.min(1, Math.hypot(p2.x - p1.x, p2.y - p1.y) / (Math.hypot(p3.x - p2.x, p3.y - p2.y) || 1)); c2y = p2.y - (p3.y - p2.y) * 0.33 * Math.min(1, Math.hypot(p2.x - p1.x, p2.y - p1.y) / (Math.hypot(p3.x - p2.x, p3.y - p2.y) || 1)); }
        }
        d.push('C' + c1x.toFixed(1) + ' ' + c1y.toFixed(1) + ' ' + c2x.toFixed(1) + ' ' + c2y.toFixed(1) + ' ' + p2.x.toFixed(1) + ' ' + p2.y.toFixed(1));
        var px = p1.x, py = p1.y, N = 20;
        for (var k = 1; k <= N; k++) {
          var t = k / N, u = 1 - t;
          var x = u * u * u * p1.x + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * p2.x;
          var y = u * u * u * p1.y + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * p2.y;
          total += Math.sqrt((x - px) * (x - px) + (y - py) * (y - py));
          lens.push(total); xs.push(x); ys.push(y);
          px = x; py = y;
        }
        p2.len = total;
      }
    });
    if (d.length) pieces.push({ d: d.join(' '), start: runStart, end: total });
    return { pieces: pieces, lens: lens, xs: xs, ys: ys, total: total, gaps: gaps };
  }

  // the experience road is drawn behind the thread, so it lives in the section and is laid over the map box
  function placeRoad() {
    var map = $('#xpMap'), road = $('.xroad');
    if (!map || !road) return;
    var br = road.parentElement.getBoundingClientRect(), mr = map.getBoundingClientRect();
    road.style.left = (mr.left - br.left) + 'px'; road.style.top = (mr.top - br.top) + 'px';
    road.style.width = mr.width + 'px'; road.style.height = mr.height + 'px';
  }
  // the plug sits exactly on the end of the coiled cable, whatever the size of the coil
  function placePlug() {
    var c = document.getElementById('coil'), pl = document.getElementById('plug');
    if (!c || !pl || !c.getClientRects().length) return;
    var p = c.querySelector('path'), q = p.getPointAtLength(p.getTotalLength());
    var vb = c.viewBox.baseVal, r = c.getBoundingClientRect(), w = pl.parentElement.getBoundingClientRect();
    pl.style.left = (r.left - w.left + q.x / vb.width * r.width) + 'px';
    pl.style.top = (r.top - w.top + q.y / vb.height * r.height) + 'px';
  }
  // an element's box as laid out, ignoring transforms (case studies: reveal slides must not move the anchors)
  function layoutBox(el) {
    var x = 0, y = 0, n = el;
    while (n) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    return { left: x - window.scrollX, top: y - window.scrollY, width: el.offsetWidth, height: el.offsetHeight };
  }
  // the box the letters of an element actually fill (cap tops to baselines), in main's coordinates,
  // measured where they rest even while they are still sliding in
  function letterBlock(el, mRect) {
    if (!el || !el.getClientRects().length) return null;
    var cs = getComputedStyle(el), fs = parseFloat(cs.fontSize) || 16, asc = ascentOf(cs);
    var b = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity, fs: fs };
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n, rg = document.createRange();
    while ((n = walker.nextNode())) {
      if (!n.data.trim()) continue;
      var host = n.parentElement, lb = layoutBox(host), gr = host.getBoundingClientRect();
      var dx = gr.left - lb.left, dy = gr.top - lb.top;      // how far it is still sliding
      rg.selectNodeContents(n);
      Array.prototype.forEach.call(rg.getClientRects(), function (r) {
        var base = r.top - dy + asc * fs;
        b.left = Math.min(b.left, r.left - dx); b.right = Math.max(b.right, r.right - dx);
        b.top = Math.min(b.top, base - 0.7 * fs); b.bottom = Math.max(b.bottom, base);
      });
    }
    if (!isFinite(b.left)) return null;
    b.left -= mRect.left; b.right -= mRect.left; b.top -= mRect.top; b.bottom -= mRect.top;
    return b;
  }
  function buildThread() {
    if (!svg || !main) return;
    placeRoad(); placePlug();
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var mRect = main.getBoundingClientRect();
    var W = main.clientWidth, H = main.scrollHeight;
    svg.setAttribute('width', W); svg.setAttribute('height', H);
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);

    var pts = [], projIdx = 0, figs = [], wraps = [];
    var bandEls = $$('.band').filter(function (b) { return !b.hidden; });
    bandEls.forEach(function (band, bandIdx) {
      var r = band.getBoundingClientRect();
      var top = r.top - mRect.top, h = r.height;
      // the hero keeps its wide route on a phone held sideways
      var narrow = window.innerWidth <= 1100 && !(band.id === 'home' && window.innerWidth > window.innerHeight * 1.2);
      var spec = (narrow && band.dataset.threadMobile) || band.dataset.thread || PROJECT_PATTERNS[projIdx++ % 2];
      spec.trim().split(/\s+/).forEach(function (tok) {
        var pt;
        if (tok.indexOf('g:') === 0) {
          // g:figureId — the thread itself traces this figure's outline (one continuous stroke)
          var fsvg = document.getElementById(tok.slice(2));
          if (!fsvg || !fsvg.getClientRects().length) return;
          var fpath = fsvg.querySelector('path'), FL = fpath.getTotalLength(), ctm = fpath.getScreenCTM();
          var nS = Math.max(40, Math.round(FL / 3)), fi = figs.length;
          figs.push({ id: fsvg.id });
          for (var ks = 0; ks <= nS; ks++) {
            var q = fpath.getPointAtLength(FL * ks / nS);
            pts.push({ x: ctm.a * q.x + ctm.c * q.y + ctm.e - mRect.left, y: ctm.b * q.x + ctm.d * q.y + ctm.f - mRect.top, flag: '', band: bandIdx, fig: fi });
          }
          return;
        }
        if (tok.indexOf('w:') === 0) {
          // w:elementId:turns[:l] — the thread is wound round the word like twine round a plank:
          // straight passes cross the front of the letters, the passes between run behind them,
          // and it bends tightly over the top and bottom edges. Winds rightwards, or leftwards with l.
          // Whole turns end back at the top edge, half turns at the bottom.
          var wb = tok.split(':'), wel = document.getElementById(wb[1]), turns = parseFloat(wb[2]) || 3, dir = wb[3] === 'l' ? -1 : 1;
          var box = letterBlock(wel, mRect);
          if (!box) return;
          var fsW = box.fs, wTop = box.top - fsW * 0.015, wBot = box.bottom + fsW * 0.015, edge = fsW * 0.045;
          var pad = fsW * 0.04, wl = box.left - pad, wr = box.right + pad;
          var nStr = Math.round(turns * 2), pitch = (wr - wl) / nStr, wi = wraps.length;
          wraps.push({ el: wb[1] }); wel.setAttribute('data-wound', '');
          var xAt = function (k) { return dir > 0 ? wl + pitch * k : wr - pitch * k; };
          var bend = pitch * 0.07;
          // where it goes over an edge the thread bends round in a small arc, not a point
          var over = function (k, atTop, frontAfter) {
            var x = xAt(k), y = atTop ? wTop : wBot, s2 = atTop ? -1 : 1, ends = k === 0 || k === nStr;
            if (ends) { pts.push({ x: x, y: y + s2 * edge, flag: '', band: bandIdx, wrap: wi, z: 0 }); return; }
            var back = -dir;                                           // the side the last pass came from
            pts.push({ x: x + back * bend, y: y + s2 * edge * 0.55, flag: '', band: bandIdx, wrap: wi, z: frontAfter ? -0.5 : 0.5 });
            pts.push({ x: x, y: y + s2 * edge, flag: '', band: bandIdx, wrap: wi, z: 0 });
            pts.push({ x: x - back * bend, y: y + s2 * edge * 0.55, flag: '', band: bandIdx, wrap: wi, z: frontAfter ? 0.5 : -0.5 });
          };
          for (var ks2 = 0; ks2 < nStr; ks2++) {
            var down = ks2 % 2 === 0, z2 = down ? 1 : -1;              // down the front, up the back
            var xa = xAt(ks2), xb = xAt(ks2 + 1);
            var ya = down ? wTop : wBot, yb = down ? wBot : wTop;
            over(ks2, down, down);
            for (var kk = 0; kk <= 10; kk++) {
              var f2 = 0.12 + 0.76 * kk / 10;
              pts.push({ x: xa + (xb - xa) * f2, y: ya + (yb - ya) * f2, flag: '', band: bandIdx, wrap: wi, z: z2 });
            }
          }
          over(nStr, nStr % 2 === 0, false);
          return;
        }
        if (tok.indexOf('a:') === 0) {
          // a:elementId:fx,fy[,flag] — a point relative to an element's box
          var bits = tok.split(':'), target = document.getElementById(bits[1]);
          if (!target || !target.getClientRects().length) return;
          var er = root.classList.contains('study-page') ? layoutBox(target) : target.getBoundingClientRect(), q = bits[2].split(',');
          pt = { x: er.left - mRect.left + parseFloat(q[0]) * er.width, y: er.top - mRect.top + parseFloat(q[1]) * er.height, flag: q[2] || '' };
        } else {
          var p = tok.split(',');
          pt = { x: parseFloat(p[0]) * W, y: top + parseFloat(p[1]) * h, flag: p[2] || '' };
        }
        // 'o': from here to the next point the thread passes in front of that word's letters
        if (pt.flag === 'o') { pt.flag = ''; pt.over = (target.closest('[data-wound]') || target).id; }
        var last = pts[pts.length - 1];
        if (last && Math.abs(last.y - pt.y) < 2 && Math.abs(last.x - pt.x) < 2) return; // band seams
        pt.band = bandIdx;
        pts.push(pt);
      });
    });
    if (pts.length < 2) return;

    // Rounded right-angle routing: points flagged 'r' become rounded corners and points flagged
    // 'l' are straight-line ends, so a stretch of thread can run like a circuit trace.
    var routed = [];
    for (var ri = 0; ri < pts.length; ri++) {
      var V = pts[ri];
      if (V.flag.indexOf('r') !== -1 && pts[ri - 1] && pts[ri + 1]) {
        var A = pts[ri - 1], B = pts[ri + 1];
        var la = Math.hypot(A.x - V.x, A.y - V.y), lb = Math.hypot(B.x - V.x, B.y - V.y);
        var rad = Math.min(44, la / 2, lb / 2);
        routed.push({ x: V.x + (A.x - V.x) / (la || 1) * rad, y: V.y + (A.y - V.y) / (la || 1) * rad, flag: '', band: V.band, line: true });
        routed.push({ x: V.x + (B.x - V.x) / (lb || 1) * rad, y: V.y + (B.y - V.y) / (lb || 1) * rad, flag: '', band: V.band, line: true, ctrl: { x: V.x, y: V.y } });
      } else {
        if (V.flag.indexOf('l') !== -1) V.line = true;
        routed.push(V);
      }
    }
    pts = routed;

    // A real thread doesn't run in straight diagonals. Between anchors that are far apart,
    // add soft side-to-side bends that fade out at each anchor, so the line meanders.
    var vhNow = window.innerHeight, dense = [], seed = 0.7;
    var isStudy = root.classList.contains('study-page');
    for (var pi = 0; pi < pts.length; pi++) {
      var a = pts[pi], b = pts[pi + 1];
      dense.push(a);
      if (!b || (b.flag && b.flag.indexOf('m') !== -1) || (a.line && b.line) || a.fig != null || b.fig != null || a.wrap != null || b.wrap != null) continue;
      var dy = b.y - a.y, steps = Math.floor(Math.abs(dy) / (vhNow * 0.38));
      for (var k = 1; k < steps; k++) {
        var tt = k / steps, env = Math.sin(Math.PI * tt);
        var wobble = Math.sin(seed + (a.y + dy * tt) / (vhNow * 0.55)) * W * (isStudy ? 0.012 : 0.075) * env;   // case studies: stay in the margin
        var nx = a.x + (b.x - a.x) * tt + wobble;
        dense.push({ x: Math.max(W * 0.05, Math.min(W * 0.95, nx)), y: a.y + dy * tt, flag: '', band: a.band });
      }
      seed += 1.3;
    }
    pts = dense;

    var geo = curve(pts);
    var total = geo.total || 1, lens = geo.lens, xs = geo.xs, ys = geo.ys, step = 0;
    // one <path> per piece; pathLength makes each piece's dash units match our computed lengths
    var pieces = geo.pieces.map(function (pc) {
      var L = Math.max(0.01, pc.end - pc.start);
      var el = mk('path', { 'class': 'thread__path', d: pc.d, pathLength: L.toFixed(2) });
      el.style.strokeDasharray = L + ' ' + L;
      el.style.strokeDashoffset = reduceMotion ? 0 : L;
      svg.appendChild(el);
      return { el: el, start: pc.start, end: pc.end, len: L };
    });
    var path = pieces[0].el;

    // Scroll → length. Each section's stretch gets its own map from page height to length: the
    // thread's real height, blended with an even spread and forced to keep going down. Loops,
    // horizontal runs and the circle then draw at a steady pace as you scroll, and the tip stays
    // right with the screen line instead of racing ahead and waiting.
    var maxY = new Array(ys.length);
    var bStarts = [];
    pts.forEach(function (p) { if (p.len != null && (bStarts.length === 0 || p.band !== bStarts[bStarts.length - 1].band)) bStarts.push({ band: p.band, len: p.len }); });
    var idxAt = function (L) { var lo = 0, hi = lens.length - 1; while (lo < hi) { var md = (lo + hi) >> 1; if (lens[md] < L) lo = md + 1; else hi = md; } return lo; };
    var floorY = -Infinity;
    for (var bs = 0; bs < bStarts.length; bs++) {
      var ia = idxAt(bStarts[bs].len), ib = bs + 1 < bStarts.length ? idxAt(bStarts[bs + 1].len) : lens.length - 1;
      if (bs === 0) ia = 0;
      if (ib <= ia) { for (var z = ia; z <= ib; z++) maxY[z] = Math.max(floorY, ys[z]); continue; }
      var r0 = Math.max(floorY, ys[ia]), n1 = ys[ib];
      if (n1 <= r0 + 1) n1 = r0 + 1;
      var cnt = ib - ia, stepMin = (n1 - r0) / cnt * 0.35, last = r0, tmp = [r0];
      for (var k2 = 1; k2 <= cnt; k2++) {
        var lin = r0 + (n1 - r0) * k2 / cnt;
        last = Math.max(last + stepMin, 0.55 * ys[ia + k2] + 0.45 * lin);
        tmp.push(last);
      }
      var sc = (n1 - r0) / ((tmp[cnt] - r0) || 1);
      for (var k3 = 0; k3 <= cnt; k3++) maxY[ia + k3] = r0 + (tmp[k3] - r0) * sc;
      floorY = maxY[ib];
    }
    for (var zf = 0; zf < maxY.length; zf++) if (maxY[zf] == null) maxY[zf] = zf ? maxY[zf - 1] : ys[0];

    var nodes = [];
    pts.forEach(function (p) {
      if (!p.flag || (isStudy && !/[ne]/.test(p.flag))) return;   // case studies: knots only where asked
      // length along the path nearest to this point
      var best = 0, bd = Infinity;
      for (var i = 0; i < xs.length; i++) {
        var dd = (xs[i] - p.x) * (xs[i] - p.x) + (ys[i] - p.y) * (ys[i] - p.y);
        if (dd < bd) { bd = dd; best = i; }
      }
      var g = mk('g', { opacity: reduceMotion ? 1 : 0 });
      g.style.transition = 'opacity .4s';
      if (p.flag === 'e') {
        g.appendChild(mk('circle', { 'class': 'thread__node', cx: p.x, cy: p.y, r: 9 }));
        g.appendChild(mk('circle', { 'class': 'thread__core', cx: p.x, cy: p.y, r: 3.5 }));
        var t = mk('text', { 'class': 'thread__label', x: p.x, y: p.y + 30, 'text-anchor': 'middle' });
        t.textContent = '200 OK';
        g.appendChild(t);
      } else {
        g.appendChild(mk('circle', { 'class': 'thread__node', cx: p.x, cy: p.y, r: 7 }));
        g.appendChild(mk('circle', { 'class': 'thread__core', cx: p.x, cy: p.y, r: 2.6 }));
      }
      svg.appendChild(g);
      nodes.push({ el: g, at: lens[best] });
    });

    var ring = mk('circle', { 'class': 'thread__ring', r: 11, opacity: 0 });
    svg.appendChild(ring);
    var head = mk('circle', { 'class': 'thread__head', r: 4, opacity: 0 });
    svg.appendChild(head);

    // where each section's stretch of thread ends, so it can draw one section at a time
    var bandEnd = bandEls.map(function () { return 0; });
    pts.forEach(function (p) { if (p.len != null) bandEnd[p.band] = Math.max(bandEnd[p.band], p.len); });
    for (var bi = 1; bi < bandEnd.length; bi++) bandEnd[bi] = Math.max(bandEnd[bi], bandEnd[bi - 1]);
    // each traced figure: where it starts and ends along the thread, and its vertical extent
    figs.forEach(function (f, fi) {
      var fp = pts.filter(function (q) { return q.fig === fi && q.len != null; });
      if (!fp.length) return;
      f.start = fp[0].len; f.end = fp[fp.length - 1].len;
      f.top = Math.min.apply(null, fp.map(function (q) { return q.y; }));
      f.bottom = Math.max.apply(null, fp.map(function (q) { return q.y; }));
      f.pts = pts.filter(function (q) { return q.fig === fi; }).map(function (q) { return [q.x, q.y]; });
    });
    // the line shown while the plug is being pulled (the coil straightening out)
    var pullPath = mk('path', { 'class': 'thread__pull', d: '', opacity: 0 });
    svg.appendChild(pullPath);
    var figById = {};
    figs.forEach(function (f) { if (f.start != null) figById[f.id] = f; });
    // the hero's stretch is drawn on its own when the page opens
    var heroEnd = bandEnd[0] || 0, front = [];
    $$('.thread-front').forEach(function (n) { n.remove(); });
    // a wound stretch: the thread itself sits behind the letters (so they hide the back passes),
    // and a copy in a layer above them shows only the front passes, with a soft shadow on the letters
    // stretches flagged 'o' work the same way, without the shadow
    var overs = {};
    pts.forEach(function (p, i) {
      var nx = pts[i + 1];
      if (!p.over || p.len == null || !nx || nx.len == null) return;
      var run = [];
      for (var oi = idxAt(p.len); oi < xs.length && lens[oi] <= nx.len; oi++) run.push({ x: xs[oi], y: ys[oi], len: lens[oi] });
      (overs[p.over] = overs[p.over] || []).push(run);
    });
    Object.keys(overs).forEach(function (id) { wraps.push({ el: id, runs: overs[id] }); });
    wraps.forEach(function (wr, wi) {
      var wel = document.getElementById(wr.el), host = wel && (wel.closest('.band__inner') || wel.parentElement);
      var wp = wr.runs ? [].concat.apply([], wr.runs) : pts.filter(function (q) { return q.wrap === wi; });
      if (!host || wp.length < 2) return;
      var hr = host.getBoundingClientRect();
      if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
      var fsvg = mk('svg', { 'class': 'thread-front', width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true' });
      fsvg.style.left = (mRect.left - hr.left) + 'px'; fsvg.style.top = (mRect.top - hr.top) + 'px';
      var defs = mk('defs', {}), mid = 'threadFront' + wi, fid = 'threadShade' + wi;
      var fmask = mk('mask', { id: mid, maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: W, height: H });
      fmask.appendChild(mk('rect', { x: 0, y: 0, width: W, height: H, fill: 'black' }));
      // one white stroke along each front pass (fading in where it comes round the edge)
      var run = [];
      var flush = function () {
        if (run.length > 1) fmask.appendChild(mk('path', { d: 'M' + run.map(function (q) { return q.x.toFixed(1) + ' ' + q.y.toFixed(1); }).join(' L'), fill: 'none', style: 'stroke:#fff;stroke-width:9px;stroke-linecap:round', 'stroke-width': 9 }));
        run = [];
      };
      if (wr.runs) wr.runs.forEach(function (rn) { run = rn; flush(); });
      else { wp.forEach(function (q) { if (q.z > 0.02) run.push(q); else flush(); }); flush(); }
      var blur = mk('filter', { id: fid, x: '-10%', y: '-10%', width: '120%', height: '120%' });
      blur.appendChild(mk('feGaussianBlur', { stdDeviation: 2.2 }));
      defs.appendChild(fmask); defs.appendChild(blur); fsvg.appendChild(defs);
      var shade = mk('g', { 'class': 'thread-front__shade', mask: 'url(#' + mid + ')', filter: 'url(#' + fid + ')', transform: 'translate(3 5)' });
      var fg = mk('g', { 'class': 'thread-front__ink', mask: 'url(#' + mid + ')' });
      var wStart = wp[0].len || 0, wEnd = wp[wp.length - 1].len || 0;
      pieces.forEach(function (pc) {
        if (pc.end < wStart || pc.start > wEnd) return;
        (wr.runs ? [fg] : [shade, fg]).forEach(function (g) {
          var c = mk('path', { d: pc.el.getAttribute('d'), pathLength: pc.len.toFixed(2) });
          c.style.strokeDasharray = pc.len + ' ' + pc.len; c.style.strokeDashoffset = pc.el.style.strokeDashoffset;
          g.appendChild(c); front.push({ el: c, start: pc.start, len: pc.len });
        });
      });
      if (!wr.runs) fsvg.appendChild(shade);
      fsvg.appendChild(fg);
      host.appendChild(fsvg);
    });
    // the thread never runs across text: everything it draws sits in one group, masked wherever
    // there are words on the page (see maskText), so it seems to pass behind them
    var tdefs = mk('defs', {}), tmask = mk('mask', { id: 'threadText', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: W, height: H });
    var tg = mk('g', { mask: 'url(#threadText)' });
    while (svg.firstChild) tg.appendChild(svg.firstChild);
    tdefs.appendChild(tmask); svg.appendChild(tdefs); svg.appendChild(tg);
    T = { textMask: tmask, heroEnd: heroEnd, front: front, gaps: geo.gaps, path: path, total: total, lens: lens, maxY: maxY, xs: xs, ys: ys, step: step, nodes: nodes, head: head, ring: ring,
          bands: bandEls, bandEnd: bandEnd, figs: figs.filter(function (f) { return f.start != null; }), figById: figById, pull: pullPath, pieces: pieces, mainTop: mRect.top + window.scrollY };
    if (threadNow > total) threadNow = total;
    if (reduceMotion) threadNow = total;                         // no drawing animation: show it all
    threadGoal = Math.min(threadGoal, total);
    paintThread(threadNow);
    drawThread();
    maskText();
  }

  /* ---------- keep the thread off text ----------
     Every run of words in the page (headings, paragraphs, labels, the words on cards and stickers)
     gets a box in the thread's mask, so the thread is hidden wherever it would cross text. Boxes
     hug the letters (cap height to descenders), not the whole line box. Cards, stickers and other
     shapes are not masked: the thread may still cross them. */
  var ascents = {};
  function ascentOf(cs) {
    // how far the top of a font's text box sits above its baseline, as a share of the font size
    ascents = ascents || {};
    var key = cs.fontFamily + '|' + cs.fontWeight;
    if (ascents[key] != null) return ascents[key];
    var box = document.createElement('span'), probe = document.createElement('span');
    box.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;white-space:nowrap;line-height:normal;font-size:100px';
    box.style.fontFamily = cs.fontFamily; box.style.fontWeight = cs.fontWeight;
    box.textContent = 'Hg';
    probe.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
    box.appendChild(probe); document.body.appendChild(box);
    var rg = document.createRange(); rg.selectNodeContents(box.firstChild);
    var a = (probe.getBoundingClientRect().top - rg.getBoundingClientRect().top) / 100;
    box.remove();
    return (ascents[key] = a > 0 && a < 2 ? a : 0.9);
  }
  function maskText() {
    if (!T || !T.textMask || !main) return;
    var m = T.textMask, mRect = main.getBoundingClientRect();
    var W = main.clientWidth, H = main.scrollHeight;
    while (m.firstChild) m.removeChild(m.firstChild);
    m.appendChild(mk('rect', { x: 0, y: 0, width: W, height: H, fill: 'white' }));
    var pinned = new Map(), styles = new Map();
    // text in fixed or sticky boxes moves against the page as it scrolls, so it can't be masked here
    function movesWithScroll(el) {
      if (!el || el === main) return false;
      if (pinned.has(el)) return pinned.get(el);
      var pos = getComputedStyle(el).position;
      var v = pos === 'fixed' || pos === 'sticky' || movesWithScroll(el.parentElement);
      pinned.set(el, v); return v;
    }
    var walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (!n.data.trim()) return NodeFilter.FILTER_REJECT;
        var el = n.parentElement;
        if (!el || el.closest('.thread, .thread-front, [data-wound]')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var PAD = 3, n, rg = document.createRange();
    while ((n = walker.nextNode())) {
      var el = n.parentElement;
      if (movesWithScroll(el)) continue;
      var cs = styles.get(el); if (!cs) { cs = getComputedStyle(el); styles.set(el, cs); }
      if (cs.visibility === 'hidden') continue;
      rg.selectNodeContents(n);
      var rects = rg.getClientRects();
      if (!rects.length) continue;
      var inSvg = el instanceof SVGElement, fs = parseFloat(cs.fontSize) || 16;
      var asc = inSvg ? 0 : ascentOf(cs), caps = cs.textTransform === 'uppercase';
      for (var i = 0; i < rects.length; i++) {
        var r = rects[i];
        if (r.width < 1 || r.height < 1) continue;
        var top = r.top, bottom = r.bottom;
        if (!inSvg) {
          var base = r.top + asc * fs;
          top = Math.max(r.top, base - 0.78 * fs);
          bottom = Math.min(r.bottom, base + (caps ? 0.05 : 0.24) * fs);
        }
        m.appendChild(mk('rect', { x: (r.left - mRect.left - PAD).toFixed(1), y: (top - mRect.top - PAD).toFixed(1), width: (r.width + PAD * 2).toFixed(1), height: (bottom - top + PAD * 2).toFixed(1), fill: 'black' }));
      }
    }
  }
  // words that slide or drop into place (reveals, the board's papers) are masked again once they settle
  var maskTo = null;
  function maskSoon() { clearTimeout(maskTo); maskTo = setTimeout(maskText, 160); }
  document.addEventListener('transitionend', function (e) { if (/translate|transform|rotate|scale|top|left|margin/.test(e.propertyName)) maskSoon(); }, true);
  document.addEventListener('animationend', maskSoon, true);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(maskSoon);

  // The thread is pulled by the scroll: it is drawn exactly down to a line two-thirds of the way
  // down the screen, so its tip is always in view and stops the moment you stop.
  // (Lenis already smooths the scroll, so this needs no extra easing.)
  var READ = 0.68;
  var threadNow = 0, threadGoal = 0, intro = null;
  var easeInOut = function (t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };
  function lengthAtScreenLine() {
    var readY = window.scrollY + window.innerHeight * READ - T.mainTop;
    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) return T.total;
    var M = T.maxY, n = M.length - 1;
    if (readY <= M[0]) return 0;
    if (readY >= M[n]) return T.total;
    var lo = 0, hi = n;
    while (lo < hi) { var mid = (lo + hi) >> 1; if (M[mid] > readY) hi = mid; else lo = mid + 1; }
    var y0 = M[lo - 1], y1 = M[lo];
    return T.lens[lo - 1] + (T.lens[lo] - T.lens[lo - 1]) * (readY - y0) / Math.max(0.0001, y1 - y0);
  }
  // The tip follows the scroll, but never faster than a pen could move: long horizontal runs
  // (like the route around the capabilities heading) draw across instead of appearing at once.
  var PEN_SPEED = 2.1;                                           // px per millisecond
  var stepping = false, lastStep = 0, pulling = false;
  function drawThread() {
    if (!T || reduceMotion) return;
    if (!root.classList.contains('is-loaded')) return;          // wait for the opening signature
    threadGoal = Math.max(lengthAtScreenLine(), heroDrawn && T.heroEnd ? T.heroEnd : 0);
    if (intro || pulling) return;                                // opening glide / plug being pulled
    if (!heroDrawn && !reduceMotion) return;                     // nothing until the opening draw starts from the RC dot
    threadNow = threadGoal;
    paintThread(threadNow);
    drawSkillmap();
  }
  function stepThread(now) {
    if (!T || pulling) { stepping = false; return; }
    var dt = Math.min(48, Math.max(1, now - lastStep)); lastStep = now;
    var diff = threadGoal - threadNow;
    // pen speed for ordinary gaps (e.g. a long horizontal run); big jumps (nav links, back to top) catch up fast
    var maxStep = PEN_SPEED * dt + Math.max(0, Math.abs(diff) - window.innerHeight * 1.6) * 0.18;
    threadNow = Math.abs(diff) <= maxStep ? threadGoal : threadNow + (diff > 0 ? maxStep : -maxStep);
    paintThread(threadNow);
    drawSkillmap();
    if (threadNow !== threadGoal) requestAnimationFrame(stepThread); else stepping = false;
  }
  // once, after the signature: glide the hero's stretch in, then hand over to the scroll
  var heroDrawn = false, introBoost = 0, introGuard = null;
  // The opening: the page stays put while the thread draws down from the RC dot (3 s on its own).
  // Scrolling during it doesn't move the page; it pushes the thread down faster instead.
  // Once the thread reaches the end of the first screen, normal scrolling takes over.
  function introInput(on) {
    var lastY = null;
    var wheel = function (e) { e.preventDefault(); if (e.deltaY > 0) introBoost += Math.min(400, e.deltaY) * 2.2; };
    var tStart = function (e) { lastY = e.touches[0].clientY; };
    var tMove = function (e) { e.preventDefault(); var y = e.touches[0].clientY; if (lastY !== null && lastY > y) introBoost += (lastY - y) * 3; lastY = y; };
    var key = function (e) { if (['ArrowDown', 'PageDown', ' ', 'End', 'Spacebar'].indexOf(e.key) !== -1) { e.preventDefault(); introBoost += 450; } };
    if (on) {
      introGuard = { wheel: wheel, tStart: tStart, tMove: tMove, key: key };
      window.addEventListener('wheel', wheel, { passive: false });
      window.addEventListener('touchstart', tStart, { passive: true });
      window.addEventListener('touchmove', tMove, { passive: false });
      window.addEventListener('keydown', key);
    } else if (introGuard) {
      window.removeEventListener('wheel', introGuard.wheel, { passive: false });
      window.removeEventListener('touchstart', introGuard.tStart, { passive: true });
      window.removeEventListener('touchmove', introGuard.tMove, { passive: false });
      window.removeEventListener('keydown', introGuard.key);
      introGuard = null;
    }
  }
  function endIntro() { intro = null; heroDrawn = true; introInput(false); unlockScroll(); drawThread(); }
  function introThread() {
    if (!T || reduceMotion) { heroDrawn = true; introInput(false); unlockScroll(); return; }
    intro = { start: performance.now(), dur: 3000 };
    (function frame(now) {
      if (!T) { endIntro(); return; }
      var end = T.heroEnd || lengthAtScreenLine();
      var k = Math.min(1, (now - intro.start) / intro.dur);
      threadNow = Math.min(end, Math.max(threadNow, end * k + introBoost));
      paintThread(threadNow);
      if (threadNow < end - 0.5) requestAnimationFrame(frame);
      else endIntro();
    })(intro.start);
  }
  function paintThread(drawn) {
    setDrawn(drawn);
    T.nodes.forEach(function (n) { n.el.setAttribute('opacity', drawn >= n.at ? 1 : 0); });
    var inGap = (T.gaps || []).some(function (g) { return drawn > g.start + 1 && drawn < g.end - 1; });
    var live = drawn > 4 && drawn < T.total - 4 && !inGap;
    if (live) {
      var lo2 = 0, hi2 = T.lens.length - 1;
      while (lo2 < hi2) { var md = (lo2 + hi2) >> 1; if (T.lens[md] < drawn) lo2 = md + 1; else hi2 = md; }
      T.head.setAttribute('cx', T.xs[lo2].toFixed(1)); T.head.setAttribute('cy', T.ys[lo2].toFixed(1));
      T.ring.setAttribute('cx', T.xs[lo2].toFixed(1)); T.ring.setAttribute('cy', T.ys[lo2].toFixed(1));
    }
    T.head.setAttribute('opacity', live ? 1 : 0);
    T.ring.setAttribute('opacity', live ? 0.55 : 0);
    figureUi(drawn);
  }
  // how much of each piece is drawn, given how far along the whole thread the tip is
  function setDrawn(drawn) {
    T.pieces.concat(T.front || []).forEach(function (pc) {
      var v = Math.max(0, Math.min(pc.len, drawn - pc.start));
      pc.el.style.strokeDashoffset = (pc.len - v).toFixed(1);
    });
  }
  function figProgress(id, drawn) {
    var f = T && T.figById[id];
    if (!f) return reduceMotion ? 1 : null;
    return Math.max(0, Math.min(1, (drawn - f.start) / Math.max(1, f.end - f.start)));
  }
  function figureUi(drawn) {
    var sp = figProgress('figSpiral', drawn);
    if (sp != null) { toggleOn('#spiralIn', sp > 0); toggleOn('#spiralOut', sp > 0.92); }
    var co = figProgress('coil', drawn);
    var plugEl = document.getElementById('plug');
    if (plugEl) plugEl.classList.toggle('is-ready', reduceMotion || drawn >= T.total - 6 || (co != null && co > 0.985));
  }
  function toggleOn(sel, on) { var el = $(sel); if (el) el.classList.toggle('is-on', on); }

  /* skills map: two halves draw down both sides together from where the thread arrives at the top,
     each tip level with the thread's screen line, and they meet at the bottom just before the
     thread carries on. Skills on both sides appear as their half reaches them. */
  var skillmap = $('#skillmap');
  var skillItems = skillmap ? $$('.skill', skillmap) : [];
  var skillNodes = skillmap ? $$('.skillmap__node, .skillmap__group', skillmap) : [];
  var halves = skillmap ? $$('.skillmap__lines path', skillmap) : [];
  // Measured in their real lengths (not pathLength + fixed-width stroke, which some Chrome
  // versions dash differently), so "fully drawn" really is fully drawn everywhere.
  var halfLen = halves.map(function (p) {
    p.removeAttribute('pathLength'); p.removeAttribute('vector-effect');
    var L = p.getTotalLength() || 1;
    p.style.strokeDasharray = L + ' ' + L;
    p.style.strokeDashoffset = reduceMotion ? 0 : L;
    return L;
  });
  function setHalves(frac) {
    halves.forEach(function (p, i) { p.style.strokeDashoffset = (halfLen[i] * (1 - frac)).toFixed(2); });
  }
  var CY = 350, CR = 330, CH = 700;
  function drawSkillmap() {
    if (!skillmap) return;
    if (reduceMotion || window.innerWidth <= 1100) {
      setHalves(1);
      skillItems.concat(skillNodes).forEach(function (el) { el.classList.add('is-on'); });
      return;
    }
    if (!root.classList.contains('is-loaded')) return;
    var g = T && T.gaps && T.gaps[0];
    if (!g) return;
    var frac = Math.max(0, Math.min(1, (threadNow - g.start) / Math.max(1, g.end - g.start)));
    setHalves(frac);
    skillNodes.forEach(function (el) { el.classList.toggle('is-on', frac > 0.03); });
    skillItems.forEach(function (li) { li.classList.toggle('is-on', frac >= parseFloat(li.getAttribute('data-t')) - 0.01); });
  }
  function drawFigures() {}

  /* ---------- contact: pull the plug — the coil straightens out, then the message pop-up opens ---------- */
  (function () {
    var plug = document.getElementById('plug'), form = document.getElementById('msgForm');
    var backdrop = document.getElementById('msgBackdrop');
    if (!plug || !form) return;
    // the pop-up sits at the top level so nothing in the contact section can cover it
    if (backdrop) document.body.appendChild(backdrop);
    document.body.appendChild(form);
    var PULL = 190;                                // how far you pull for the coil to go fully straight
    var dragging = false, sx = 0, sy = 0, dx = 0, dy = 0, k = 0, anim = null, opened = false;
    var ease = function (t) { return 1 - Math.pow(1 - t, 3); };

    function coil() { return T && T.figById && T.figById.coil && T.figById.coil.pts; }
    // Draw the coil bent toward a straight line from its top to the plug: k = 0 is the coil, 1 is taut.
    function drawPull(ox, oy, kk) {
      var P = coil(); if (!P) return;
      var n = P.length, top = P[0], end = P[n - 1];
      var ex = end[0] + ox, ey = end[1] + oy, out = [];
      for (var i = 0; i < n; i++) {
        var u = i / (n - 1);
        var bx = P[i][0] + ox * u, by = P[i][1] + oy * u;          // bend with the hand
        var lx = top[0] + (ex - top[0]) * u, ly = top[1] + (ey - top[1]) * u;   // the taut line
        out.push((bx + (lx - bx) * kk).toFixed(1) + ' ' + (by + (ly - by) * kk).toFixed(1));
      }
      T.pull.setAttribute('d', 'M' + out.join(' L'));
      plug.style.transform = 'translate(' + ox.toFixed(1) + 'px,' + oy.toFixed(1) + 'px)';
    }
    function beginPull() {
      var f = T && T.figById && T.figById.coil; if (!f) return false;
      pulling = true;
      setDrawn(f.start);                                            // hide the drawn coil; the pull line replaces it
      T.pull.setAttribute('opacity', 1);
      return true;
    }
    function endPull() {
      pulling = false;
      T.pull.setAttribute('opacity', 0);
      plug.style.transform = '';
      paintThread(threadNow);
    }
    function tween(from, to, ms, done) {
      if (anim) cancelAnimationFrame(anim.raf);
      var t0 = performance.now();
      anim = {};
      (function frame(now) {
        var t = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - t, 3);
        var v = {}; for (var key in from) v[key] = from[key] + (to[key] - from[key]) * e;
        drawPull(v.x, v.y, v.k);
        if (t < 1) anim.raf = requestAnimationFrame(frame); else { anim = null; if (done) done(); }
      })(t0);
    }
    function openForm() {
      if (opened) return; opened = true;
      backdrop.hidden = false; form.hidden = false; plug.setAttribute('aria-expanded', 'true');
      if (lenis) lenis.stop();
      var first = form.querySelector('input'); if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 200);
    }
    function closeForm() {
      if (!opened) return; opened = false;
      backdrop.hidden = true; form.hidden = true; plug.setAttribute('aria-expanded', 'false');
      if (lenis) lenis.start();
      // the cable springs back into its coil
      if (pulling) tween({ x: dx, y: dy, k: k }, { x: 0, y: 0, k: 0 }, 650, function () { dx = dy = k = 0; endPull(); plug.focus({ preventScroll: true }); });
      else plug.focus({ preventScroll: true });
    }
    // pull to straighten; past the end of the pull it snaps taut and the pop-up opens
    function untangleAndOpen() {
      if (!pulling && !beginPull()) { openForm(); return; }
      var ty = Math.max(dy, PULL), tx = dx;
      tween({ x: dx, y: dy, k: k }, { x: tx, y: ty, k: 1 }, 520, function () { dx = tx; dy = ty; k = 1; openForm(); });
    }

    plug.addEventListener('pointerdown', function (e) {
      if (!plug.classList.contains('is-ready') || opened) return;
      if (!beginPull()) return;
      dragging = true; sx = e.clientX; sy = e.clientY; dx = dy = k = 0;
      plug.setPointerCapture(e.pointerId); plug.classList.add('is-dragging');
      if (lenis) lenis.stop();
    });
    plug.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      dx = (e.clientX - sx) * 0.7; dy = Math.max(0, e.clientY - sy);
      dy = Math.min(dy, PULL * 1.25);
      k = ease(Math.min(1, Math.hypot(dx, dy) / PULL));
      drawPull(dx, dy, k);
    });
    function release() {
      if (!dragging) return;
      dragging = false; plug.classList.remove('is-dragging');
      if (lenis && !opened) lenis.start();
      var moved = Math.hypot(dx, dy);
      if (moved < 6 || k > 0.82) { untangleAndOpen(); return; }      // a tap, or pulled far enough
      tween({ x: dx, y: dy, k: k }, { x: 0, y: 0, k: 0 }, 620, function () { dx = dy = k = 0; endPull(); });
    }
    plug.addEventListener('pointerup', release);
    plug.addEventListener('pointercancel', release);
    plug.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); untangleAndOpen(); } });
    form.querySelector('.msg__close').addEventListener('click', closeForm);
    backdrop.addEventListener('click', closeForm);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && opened) closeForm(); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var note = form.querySelector('.msg__note');
      var fe = form.elements, name = fe['name'].value.trim(), email = fe['email'].value.trim(), msg = fe['message'].value.trim();
      if (!name || !msg || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { note.textContent = 'Add your name, a valid email and a message.'; return; }
      var subject = 'Portfolio message from ' + name;
      var body = msg + '\n\n— ' + name + ' (' + email + ')';
      window.location.href = 'mailto:chauhanrohan223@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      note.textContent = 'Your email app should open with the message ready to send.';
    });
  })();

  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { drawThread(); drawSkillmap(); drawFigures(); ticking = false; });
  }, { passive: true });

  var resizeTimer, lastW = window.innerWidth;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (window.innerWidth !== lastW) { lastW = window.innerWidth; fitNames(); if (window.innerWidth > 760) setMenu(false); }
      buildThread(); drawParallax();
    }, 160);
  });
  $$('.notes').forEach(function (d) { d.addEventListener('toggle', buildThread); });

  /* ---------- project filter ---------- */
  var projects = $$('.project');
  var buttons = $$('.filter');
  var status = $('#filterStatus');
  $$('[data-count]').forEach(function (s) {
    var c = s.dataset.count;
    s.textContent = projects.filter(function (p) { return c === 'all' || p.dataset.cat === c; }).length;
  });
  function applyFilter(cat) {
    var n = 0;
    projects.forEach(function (p) {
      var show = cat === 'all' || p.dataset.cat === cat;
      p.hidden = !show;
      if (show) { n++; $('.project__num', p).textContent = String(n).padStart(2, '0'); }
    });
    buttons.forEach(function (b) {
      var on = b.dataset.filter === cat;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    if (status) status.textContent = 'Showing ' + n + (cat === 'all' ? '' : ' ' + cat) + (n === 1 ? ' project' : ' projects');
    retone(); fitNames(); buildThread(); collectFloaters(); drawParallax();
    var first = projects.filter(function (p) { return !p.hidden; })[0];
    if (first) scrollToY(first.getBoundingClientRect().top + window.scrollY);
  }
  buttons.forEach(function (b) { b.addEventListener('click', function () { applyFilter(b.dataset.filter); }); });

  /* ---------- smooth, weighted scrolling ---------- */
  var lenis = null;
  if (!reduceMotion && typeof window.Lenis === 'function') {
    // low lerp + reduced wheel step = a slower, heavier glide
    lenis = new window.Lenis({ duration: 1.05, wheelMultiplier: 0.9, touchMultiplier: 1, smoothWheel: true, syncTouch: false });
    var rafLoop = function (t) { lenis.raf(t); requestAnimationFrame(rafLoop); };
    requestAnimationFrame(rafLoop);
    root.style.scrollBehavior = 'auto';
  }
  function scrollToY(y) {
    if (lenis) lenis.scrollTo(y, { duration: 1.2 });
    else window.scrollTo({ top: y, behavior: reduceMotion ? 'auto' : 'smooth' });
  }
  // in-page links glide instead of jumping
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      var target = id === '#top' ? document.body : document.querySelector(id);
      if (!target || !lenis) return;
      e.preventDefault();
      scrollToY(id === '#top' ? 0 : target.getBoundingClientRect().top + window.scrollY);
      history.replaceState(null, '', id);
    });
  });

  /* ---------- project scenes: each project pins while its pieces arrive ---------- */
  var scenesOn = !reduceMotion;
  if (scenesOn) root.classList.add('scenes');
  var scenes = [];
  var clamp01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var easeOut = function (t) { return 1 - Math.pow(1 - t, 3); };
  function toPx(v) {
    v = String(v).trim();
    var n = parseFloat(v) || 0;
    if (/vw$/.test(v)) return n * window.innerWidth / 100;
    if (/vh$/.test(v)) return n * window.innerHeight / 100;
    return n;
  }
  function collectFloaters() {
    scenes = [];
    $$('.project:not([hidden]):not(.project--world)').forEach(function (proj) {
      var parts = [], k = { sketch: 0, card: 0, note: 0 };
      $$('.project__stage > *', proj).forEach(function (el) {
        var part = { el: el, kind: 'card', from: [0, 110], a0: 0, a1: 1, fade: true };
        if (el.classList.contains('project__name')) { part.kind = 'name'; part.a0 = 0; part.a1 = 0.2; }
        else if (el.classList.contains('sketch')) {
          part.kind = 'sketch'; part.fade = false;
          part.a0 = 0.06 + 0.07 * k.sketch++; part.a1 = part.a0 + 0.38;
          part.from = el.dataset.from ? el.dataset.from.split(',') : [0, 0];
          part.strokes = $$('path, rect, circle, ellipse', el);
          part.strokes.forEach(function (n) { n.setAttribute('pathLength', '1'); n.style.strokeDasharray = '1 1'; });
        }
        else if (el.classList.contains('callout') || el.classList.contains('sketch-note')) {
          part.kind = 'note'; part.from = [0, 36]; part.a0 = 0.38 + 0.06 * k.note++; part.a1 = part.a0 + 0.16;
        }
        else { part.a0 = 0.2 + 0.09 * k.card++; part.a1 = part.a0 + 0.22; }
        parts.push(part);
      });
      scenes.push({ host: proj, parts: parts });
    });
  }
  function settle(part) {   // final resting state (phones, reduced motion)
    var el = part.el;
    el.style.removeProperty('--px'); el.style.removeProperty('--py'); el.style.opacity = '';
    if (part.kind === 'name') el.style.removeProperty('--reveal');
    if (part.strokes) part.strokes.forEach(function (n) { n.style.strokeDashoffset = 0; });
  }
  function drawParallax() {
    var narrow = window.innerWidth <= 760;
    var vh = window.innerHeight;
    scenes.forEach(function (sc) {
      if (!scenesOn || narrow) { sc.parts.forEach(settle); return; }
      var r = sc.host.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      var travel = Math.max(1, r.height - vh);
      var p = clamp01(-r.top / travel);              // 0 = just pinned, 1 = about to leave
      var lift = p > 0.86 ? -(p - 0.86) / 0.14 * 70 : 0;
      sc.parts.forEach(function (part) {
        var t = easeOut(clamp01((p - part.a0) / (part.a1 - part.a0)));
        var el = part.el;
        if (part.kind === 'name') {
          el.style.setProperty('--reveal', t.toFixed(3));
          el.style.setProperty('--py', (lift * 0.4).toFixed(1) + 'px');
          return;
        }
        var fx = toPx(part.from[0]) * (1 - t), fy = toPx(part.from[1]) * (1 - t);
        el.style.setProperty('--px', fx.toFixed(1) + 'px');
        el.style.setProperty('--py', (fy + lift).toFixed(1) + 'px');
        if (part.strokes) {
          var d = easeOut(clamp01((p - part.a0) / (part.a1 - part.a0) * 1.15));
          part.strokes.forEach(function (n) { n.style.strokeDashoffset = (1 - d).toFixed(3); });
          el.style.opacity = Math.min(1, t * 4).toFixed(2);
        } else if (part.fade) {
          el.style.opacity = t.toFixed(3);
        }
      });
    });
  }
  window.addEventListener('scroll', function () { requestAnimationFrame(drawParallax); }, { passive: true });

  /* ---------- skills ticker lives on the first screen only; the menu slides up once it has scrolled away ---------- */
  var tickerEl = $('.ticker'), headerEl = $('#header');
  if (headerEl && (tickerEl || document.body.classList.contains('home'))) {
    var tickerCheck = function () { headerEl.classList.toggle('is-past-ticker', window.scrollY > (tickerEl ? tickerEl.offsetHeight : 24)); };
    window.addEventListener('scroll', tickerCheck, { passive: true }); tickerCheck();
  }


  /* ---------- project worlds: ink drawings draw themselves in as they scroll into view ---------- */
  (function () {
    var items = $$('.project--world .wi');
    if (!items.length) return;
    items.forEach(function (it) {
      $$('.ink-art path, .ink-art rect, .ink-art circle, .ink-art ellipse', it).forEach(function (n) {
        if (n.classList.contains('dash') || n.classList.contains('ink') || n.classList.contains('ink-hot')) return;
        if (reduceMotion) return;
        n.setAttribute('pathLength', '1'); n.style.strokeDasharray = '1 1'; n.style.strokeDashoffset = '1';
      });
    });
    var show = function (it) { it.classList.add('is-drawn'); $$('[pathLength]', it).forEach(function (n) { n.style.strokeDashoffset = '0'; }); };
    if (reduceMotion || !('IntersectionObserver' in window)) { items.forEach(show); return; }
    var wio = new IntersectionObserver(function (es) {
      es.forEach(function (en, i) { if (en.isIntersecting) { var it = en.target; setTimeout(function () { show(it); }, 120 * (items.indexOf(it) % 6)); wio.unobserve(it); } });
    }, { rootMargin: '0px 0px -15% 0px' });
    items.forEach(function (it) { wio.observe(it); });
  })();

  /* ---------- experience odometer: years on the road since April 2024, counted up once in view ---------- */
  (function () {
    var odo = document.getElementById('odo');
    if (!odo) return;
    var yrs = (Date.now() - new Date(2024, 3, 1).getTime()) / (365.25 * 864e5);
    var cells = $$('b', odo).filter(function (b) { return b.textContent !== '.'; });
    var paint = function (v) {
      var str = v.toFixed(2); if (str.length < 5) str = '0' + str;
      var d = str.replace('.', '');
      cells.forEach(function (c, i) { c.textContent = d[i] || '0'; });
    };
    if (reduceMotion || !('IntersectionObserver' in window)) { paint(yrs); return; }
    var oio = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return; oio.disconnect();
      var t0 = performance.now();
      (function f(now) { var k = Math.min(1, (now - t0) / 1400); paint(yrs * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); })(t0);
    });
    oio.observe(odo);
  })();

  /* ---------- re-route the thread whenever the page's height changes (late images, fonts, open notes) ---------- */
  if ('ResizeObserver' in window && main) {
    var lastH = 0, lastW = 0, rto = 0;
    new ResizeObserver(function () {
      // height (late images, fonts) or width (the scrollbar appearing once scrolling unlocks)
      var h = main.scrollHeight, w = main.clientWidth;
      if (Math.abs(h - lastH) < 2 && Math.abs(w - lastW) < 1) return; lastH = h; lastW = w;
      clearTimeout(rto); rto = setTimeout(function () { if (booted) { buildThread(); } }, 180);
    }).observe(main);
  }

  /* ---------- projects notice board: scale the board, drop papers in, filter ---------- */
  (function () {
    var board = $('#board'), stage = $('#boardStage');
    if (!board || !stage) return;
    var papers = $$('.pp', stage), pins = $$('.bpin', stage);
    var STAGE_W = 1400, STAGE_H = 1620;
    // Masonry: three equal columns, each paper goes into the shortest column, so the board is evenly filled.
    var COLS = 3, PAD_X = 64, PAD_TOP = 70, PAD_BOTTOM = 80, GAP_X = 46, GAP_Y = 64;
    function layout() {
      // narrower boards get two columns, so the text never shrinks below an easy reading size;
      // very wide boards get a fourth column, so the papers don't blow up on big screens
      var bw = board.clientWidth;
      COLS = bw < 1150 ? 2 : bw < 1750 ? 3 : 4; STAGE_W = COLS === 4 ? 1840 : COLS === 3 ? 1400 : 980;
      stage.style.width = STAGE_W + 'px';
      var colW = (STAGE_W - PAD_X * 2 - GAP_X * (COLS - 1)) / COLS, cols = [];
      for (var c = 0; c < COLS; c++) cols.push(PAD_TOP);
      papers.slice().sort(function (a, b) { return a.dataset.order - b.dataset.order; }).forEach(function (pp) {
        if (pp.classList.contains('pp--slot')) $('.pp__sheet', pp).style.minHeight = '';
        pp.style.width = colW + 'px';
        var c = 0; for (var j = 1; j < COLS; j++) if (cols[j] < cols[c] - 2) c = j;
        var x = PAD_X + c * (colW + GAP_X), y = cols[c] + (pp.classList.contains('pp--tag') ? 50 : 0);
        pp.style.left = x + 'px'; pp.style.top = y + 'px';
        var pin = pinFor(pp.dataset.order);
        if (pin) { pin.style.left = (x + colW / 2) + 'px'; pin.style.top = (pp.classList.contains('pp--tag') ? y - 64 : y - 4) + 'px'; }
        cols[c] = y + pp.offsetHeight + GAP_Y;
      });
      var bottom = Math.max.apply(null, cols) - GAP_Y;
      // the empty "next project" slot stretches to fill what is left of its column
      var slot = $('.pp--slot', stage);
      if (slot) { var sh = $('.pp__sheet', slot); sh.style.minHeight = ''; sh.style.minHeight = Math.max(sh.offsetHeight, bottom - parseFloat(slot.style.top)) + 'px'; }
      STAGE_H = bottom + PAD_BOTTOM;
      stage.style.height = STAGE_H + 'px';
    }
    function fit() {
      // the board is sized with zoom, not a transform: a scaled layer leaves stale, pixelated copies of
      // the papers (and their text) painted on the felt, while zoom lays the papers out at their real
      // size so the browser repaints them normally and text stays sharp
      stage.style.transform = ''; stage.style.zoom = ''; stage.style.marginLeft = '';
      if (window.innerWidth <= 900) { board.style.height = ''; return; }
      layout();
      // never scale the papers up past laptop size; on big screens the board is centered instead
      var k = Math.min(board.clientWidth / STAGE_W, 1.1);
      var dx = Math.max(0, (board.clientWidth - STAGE_W * k) / 2);
      stage.style.zoom = k.toFixed(4);
      stage.style.marginLeft = (dx / k).toFixed(1) + 'px';
      board.style.height = (STAGE_H * k) + 'px';
      if (typeof buildThread === 'function' && T) buildThread();
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    var pinFor = function (i) { return pins.filter(function (p) { return p.dataset.for === String(i); })[0]; };
    fit();
    window.addEventListener('resize', fit);
    function drop(pp) {
      if (pp.classList.contains('is-pinned')) return;
      pp.classList.add('is-pinned');
      var pin = pinFor(pp.dataset.order);
      setTimeout(function () {
        if (pin) pin.classList.add('is-in');
        pp.classList.add('is-thunk');
        setTimeout(function () { pp.classList.remove('is-thunk'); }, 450);
      }, 520);
    }
    if (reduceMotion || !('IntersectionObserver' in window)) { papers.forEach(drop); pins.forEach(function (p) { p.classList.add('is-in'); }); return; }
    var queue = [], busy = false;
    function next() { if (!queue.length) { busy = false; return; } busy = true; drop(queue.shift()); setTimeout(next, 170); }
    var bio = new IntersectionObserver(function (es) {
      es.filter(function (e) { return e.isIntersecting; })
        .sort(function (a, b) { return a.target.dataset.order - b.target.dataset.order; })
        .forEach(function (e) { bio.unobserve(e.target); queue.push(e.target); });
      if (!busy) next();
    }, { rootMargin: '0px 0px -18% 0px', threshold: 0.15 });
    papers.forEach(function (pp) { bio.observe(pp); });
    // filter tabs: other papers step back, nothing moves
    $$('.btab').forEach(function (b) {
      b.addEventListener('click', function () {
        var cat = b.dataset.cat;
        $$('.btab').forEach(function (x) { var on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', String(on)); });
        papers.forEach(function (pp) {
          var dim = cat !== 'all' && pp.dataset.cat && pp.dataset.cat !== cat;
          if (pp.classList.contains('pp--slot')) dim = cat !== 'all';
          pp.classList.toggle('is-dim', dim);
          var pin = pinFor(pp.dataset.order); if (pin) pin.classList.toggle('is-dim', dim);
        });
      });
    });
  })();

  /* ---------- filter pill: fade out before it slides over the next section ---------- */
  var fbar = $('.filterbar'), projWrap = $('#projects');
  if (fbar && projWrap) {
    var fbarCheck = function () { fbar.classList.toggle('is-gone', projWrap.getBoundingClientRect().bottom < window.innerHeight * 0.35); };
    window.addEventListener('scroll', fbarCheck, { passive: true }); fbarCheck();
  }

  /* ---------- opening: the name crashes in on orange, then snaps into place ---------- */
  var loaderDone = false, loaderWaiters = [];
  function afterLoader(fn) { if (loaderDone) fn(); else loaderWaiters.push(fn); }
  function releaseLoader() { if (loaderDone) return; loaderDone = true; loaderWaiters.splice(0).forEach(function (f) { f(); }); }
  var scrollLocked = false;
  function lockScroll() { scrollLocked = true; root.classList.add('is-locked'); if (lenis) lenis.stop(); }
  function unlockScroll() { if (!scrollLocked) return; scrollLocked = false; root.classList.remove('is-locked'); if (lenis) lenis.start(); setTimeout(function () { if (T) buildThread(); }, 60); }
  /* the headline's letters where they really sit on screen: used by the opening and by the stickers */
  function readLetters() {
    var title = $('#heroTitle'), cs = getComputedStyle(title), fs = parseFloat(cs.fontSize);
    var x = document.createElement('canvas').getContext('2d'), rg = document.createRange(), list = [];
    x.font = cs.fontWeight + ' ' + fs + 'px ' + cs.fontFamily;
    var asc = x.measureText('H').fontBoundingBoxAscent || fs * 0.88;
    $$('.line > span', title).forEach(function (sp) {
      var tn = sp.firstChild;
      for (var j = 0; j < tn.length; j++) {
        rg.setStart(tn, j); rg.setEnd(tn, j + 1);
        var b = rg.getBoundingClientRect(), ch = tn.data[j].toUpperCase(), m = x.measureText(ch);
        var l = b.left - m.actualBoundingBoxLeft, r = b.left + m.actualBoundingBoxRight, base = b.top + asc;
        var t = base - m.actualBoundingBoxAscent, bt = base + m.actualBoundingBoxDescent;
        // pen: where to put the glyph so that its ink is centred on (0, 0)
        list.push({ ch: ch, x: (l + r) / 2, y: (t + bt) / 2, w: r - l, h: bt - t, penX: b.left - (l + r) / 2, penY: base - (t + bt) / 2 });
      }
    });
    return { font: x.font, size: fs, list: list };
  }
  // a body in the letter's rough shape, centred like its ink
  function letterBody(M, L, x, y, opt) {
    var w = L.w, h = L.h, b;
    if (L.ch === 'A') {
      b = M.Bodies.fromVertices(x, y, [[{ x: -w * 0.18, y: -h / 2 }, { x: w * 0.18, y: -h / 2 }, { x: w / 2, y: h / 2 }, { x: -w / 2, y: h / 2 }]], opt);
      b.inkY = b.bounds.max.y - y - h / 2;                            // the centre of mass sits lower than the middle
      if (opt.isStatic) M.Body.setPosition(b, { x: x, y: y - b.inkY });
    } else {
      b = M.Bodies.rectangle(x, y, w, h, Object.assign({ chamfer: { radius: /[OC]/.test(L.ch) ? w * 0.34 : 3 } }, opt));
      b.inkY = 0;
    }
    return b;
  }

  (function runLoader() {
    var loader = $('#loader'), M = window.Matter;
    if (!loader) { releaseLoader(); return; }
    var cv = $('canvas', loader), g = cv && cv.getContext && cv.getContext('2d');
    // coming back from a project page, or landing on a section: straight to the page
    var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (!g || !M || !$('#heroTitle') || reduceMotion || location.hash || (nav && nav.type === 'back_forward')) { loader.hidden = true; releaseLoader(); return; }
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    lockScroll();
    root.classList.add('is-weaving');                                // the real name waits in place, hidden

    var SIG = getComputedStyle(root).getPropertyValue('--signal').trim() || '#ff3c14', INK = '#050505', IVORY = '#F1EEE6';
    var W = loader.clientWidth, H = loader.clientHeight, D = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * D; cv.height = H * D;
    var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
    var STEP = 1000 / 120, FALL = 1180, FLY = 560, LAG = 16;         // ms
    var BIG = W < 700 ? 1.75 : 1.15;                                 // the letters fall bigger than they end up
    var set = null, eng = null, pcs = [], clock = 0, sim = 0, prev = null, rate = 1, shake = 0, flying = false, revealed = false;

    function begin() {
      if (set) return;
      set = readLetters();
      eng = M.Engine.create({ positionIterations: 10, velocityIterations: 8 });
      eng.gravity.scale = 0.0052 * Math.max(0.55, H / 810);
      var T = 400, wall = { isStatic: true, friction: 0.4 };
      M.Composite.add(eng.world, [M.Bodies.rectangle(W / 2, H + T / 2, W * 3, T, { isStatic: true, friction: 0.9, label: 'floor' }), M.Bodies.rectangle(-T / 2, 0, T, H * 8, wall), M.Bodies.rectangle(W + T / 2, 0, T, H * 8, wall)]);
      // thrown in out of order, spread across the screen, each with its own tumble
      var order = [5, 9, 1, 11, 3, 7, 0, 10, 4, 6, 2, 8], n = set.list.length;
      set.list.forEach(function (L, i) {
        var k = order.indexOf(i), slot = (k * 0.382 + 0.12) % 1, spin = (k % 2 ? 1 : -1) * (0.25 + (k * 0.37) % 0.9);
        var F = { ch: L.ch, w: L.w * BIG, h: L.h * BIG };
        var b = letterBody(M, F, F.w * 0.6 + slot * (W - F.w * 1.2), F.h * 0.2 - k * F.h * 0.5, { restitution: 0.28, friction: 0.55, frictionAir: 0.004, density: 0.002 });
        M.Body.setAngle(b, spin); M.Body.setVelocity(b, { x: (0.5 - slot) * 3, y: H * 0.022 }); M.Body.setAngularVelocity(b, spin * 0.018);
        M.Composite.add(eng.world, b);
        pcs.push({ L: L, b: b, i: i, n: n });
      });
      M.Events.on(eng, 'collisionStart', function (e) {
        e.pairs.forEach(function (p) { var v = Math.max(p.bodyA.speed, p.bodyB.speed); if (v > 7) shake = Math.min(16, shake + v * 0.28); });
      });
    }
    function back(k) { var c = 1.35; k -= 1; return 1 + (c + 1) * k * k * k + c * k * k; }
    function place(p) {
      if (!flying) {
        var a = p.b.angle, c = Math.cos(a), s = Math.sin(a);
        return { x: p.b.position.x - s * p.b.inkY, y: p.b.position.y + c * p.b.inkY, a: a, s: BIG };
      }
      var k = clamp((clock - FALL - p.i * LAG) / FLY), e = back(k), q = clamp(k * 1.15), ea = 1 - Math.pow(1 - q, 3);
      return { x: p.from.x + (p.L.x - p.from.x) * e, y: p.from.y + (p.L.y - p.from.y) * e - Math.sin(Math.PI * k) * H * 0.06, a: p.from.a * (1 - ea), s: BIG + (1 - BIG) * ea + Math.sin(Math.PI * k) * 0.12 };
    }
    function letters(col) {
      g.fillStyle = col; g.font = set.font; g.textBaseline = 'alphabetic';
      pcs.forEach(function (p) {
        var q = p.at;
        g.save(); g.translate(q.x, q.y); g.rotate(q.a); g.scale(q.s, q.s); g.fillText(p.L.ch, p.L.penX, p.L.penY); g.restore();
      });
    }
    function draw() {
      g.setTransform(D, 0, 0, D, 0, 0);
      g.fillStyle = SIG; g.fillRect(0, 0, W, H);
      if (!set) return;
      pcs.forEach(function (p) { p.at = place(p); });
      var sx = Math.sin(clock * 0.09) * shake, sy = Math.cos(clock * 0.11) * shake;
      g.save(); g.translate(sx, sy); letters(INK); g.restore();
      // the orange is punched away from the middle of the heap, and the letters turn light as it passes them
      var k = clamp((clock - FALL - 30) / 520);
      if (k > 0) {
        var r = Math.hypot(W, H) * (1 - Math.pow(1 - k, 2.4));
        g.save(); g.beginPath(); g.arc(W / 2, H * 0.72, r, 0, 7); g.clip();
        g.fillStyle = INK; g.fillRect(0, 0, W, H); letters(IVORY); g.restore();
      }
    }
    if (document.fonts && document.fonts.load) document.fonts.load('800 100px "Archivo"').then(begin, begin); else begin();
    setTimeout(begin, 1500);
    // scrolling, tapping or pressing a key hurries it along
    var hurry = function () { rate = 3; }, inputs = ['wheel', 'pointerdown', 'touchmove', 'keydown'];
    inputs.forEach(function (n) { window.addEventListener(n, hurry, { passive: true }); });
    function frame(now) {
      if (prev !== null && set) clock += Math.min(50, now - prev) * rate;
      prev = now;
      while (set && !flying && sim < Math.min(clock, FALL)) { M.Engine.update(eng, STEP); sim += STEP; shake *= 0.93; }
      if (!flying && clock >= FALL) {
        pcs.forEach(function (p) { p.from = place(p); p.from.a = Math.atan2(Math.sin(p.from.a), Math.cos(p.from.a)); });
        flying = true; shake = 0;
      }
      draw();
      var end = FALL + FLY + pcs.length * LAG + 30;
      if (set && clock >= end && !revealed) {
        revealed = true; root.classList.add('is-woven'); releaseLoader(); loader.classList.add('is-leaving');
        inputs.forEach(function (n) { window.removeEventListener(n, hurry); });
        setTimeout(function () { loader.hidden = true; }, 320);
        return;
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  })();

  /* ---------- hero stickers: they drop onto the name, come to rest on its letters, and can be thrown ---------- */
  (function heroStickers() {
    var wrap = $('#heroStickers'), M = window.Matter, hero = $('#home');
    if (!wrap || !M || !hero) return;
    var els = $$('.sticker', wrap).filter(function (el) { return getComputedStyle(el).display !== 'none'; }), eng = null, bods = [], held = null, W = 0, H = 0, S = 1000 / 120, running = false, prev = 0, acc = 0, seen = true;
    // data-x: where each one is dropped, as a share of the width (most land beside ROHAN); data-r: its first tilt
    function build() {
      var hr = hero.getBoundingClientRect(), set = readLetters();
      W = hero.clientWidth; H = hr.height;
      eng = M.Engine.create({ enableSleeping: true, positionIterations: 10 });
      eng.gravity.scale = 0.0032 * Math.max(0.6, Math.min(1.1, H / 810));
      var st = { isStatic: true, friction: 0.8 }, T = 300, add = [], right = 0;
      set.list.forEach(function (L) { add.push(letterBody(M, L, L.x - hr.left, L.y - hr.top, st)); right = Math.max(right, L.x - hr.left + L.w / 2); });
      // the small print is solid too, so a sticker never comes to rest over it
      $$('.hero__lede, .hero__hint', hero).forEach(function (el) { var q = el.getBoundingClientRect(); add.push(M.Bodies.rectangle((q.left + q.right) / 2 - hr.left, (q.top + q.bottom) / 2 - hr.top, q.width + 12, q.height + 12, st)); });
      add.push(M.Bodies.rectangle(W / 2, H + T / 2, W * 3, T, st), M.Bodies.rectangle(-T / 2, H / 2, T, H * 6, st), M.Bodies.rectangle(W + T / 2, H / 2, T, H * 6, st));
      M.Composite.add(eng.world, add);
      bods = els.map(function (el, i) {
        var w = el.offsetWidth || parseFloat(getComputedStyle(el).width), h = el.offsetHeight || w, x = Math.max(w / 2 + 4, Math.min(right - w * 0.3, W - w / 2 - 4, el.dataset.x * W));
        var o = { restitution: 0.42, friction: 0.5, frictionAir: 0.008, density: 0.0012 };
        var b = el.dataset.round ? M.Bodies.circle(x, 0, w / 2, o) : M.Bodies.rectangle(x, 0, w, h, Object.assign({ chamfer: { radius: Math.min(h / 2 - 1, el.dataset.pill ? 99 : 8) } }, o));
        M.Body.setPosition(b, { x: x, y: -h - i * 150 }); M.Body.setAngle(b, +el.dataset.r);
        b.w = w; b.h = h;
        return b;
      });
      M.Composite.add(eng.world, bods);
    }
    function paint() {
      bods.forEach(function (b, i) { els[i].style.transform = 'translate3d(' + (b.position.x - b.w / 2).toFixed(2) + 'px,' + (b.position.y - b.h / 2).toFixed(2) + 'px,0) rotate(' + b.angle.toFixed(4) + 'rad)'; });
    }
    function settle() { for (var i = 0; i < 700; i++) M.Engine.update(eng, S); paint(); }
    function tick(now) {
      acc += Math.min(50, now - prev); prev = now;
      while (acc >= S) { M.Engine.update(eng, S); acc -= S; }
      paint();
      if (seen && (held || bods.some(function (b) { return !b.isSleeping; }))) requestAnimationFrame(tick); else running = false;
    }
    function run() { if (running || !eng || reduceMotion) return; running = true; prev = performance.now(); acc = 0; requestAnimationFrame(tick); }
    function at(e) { var r = hero.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    els.forEach(function (el, i) {
      el.addEventListener('pointerdown', function (e) {
        if (!eng || reduceMotion || e.button) return;
        e.preventDefault(); el.setPointerCapture(e.pointerId);
        var b = bods[i], p = at(e);
        M.Sleeping.set(b, false);
        held = M.Constraint.create({ pointA: p, bodyB: b, pointB: { x: p.x - b.position.x, y: p.y - b.position.y }, stiffness: 0.12, damping: 0.08, length: 0 });
        M.Composite.add(eng.world, held); el.classList.add('is-held'); run();
      });
      el.addEventListener('pointermove', function (e) { if (held && held.bodyB === bods[i]) held.pointA = at(e); });
      ['pointerup', 'pointercancel'].forEach(function (n) {
        el.addEventListener(n, function () {
          if (!held || held.bodyB !== bods[i]) return;
          M.Composite.remove(eng.world, held); held = null; el.classList.remove('is-held');
          bods.forEach(function (b) { M.Sleeping.set(b, false); });
        });
      });
    });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { seen = en[0].isIntersecting; if (seen) run(); }).observe(hero);
    var skip = !$('#loader') || $('#loader').hidden, lastW = 0, to = null;
    afterLoader(function () {
      var go = function () { build(); lastW = W; wrap.classList.add('is-in'); if (skip || reduceMotion) settle(); else { paint(); run(); } };
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(go); else go();
    });
    // a new width moves the letters: put the stickers back on them (phones change height while scrolling, so ignore that)
    window.addEventListener('resize', function () { clearTimeout(to); to = setTimeout(function () { if (eng && hero.clientWidth !== lastW) { build(); lastW = W; settle(); } }, 220); });
  })();


  /* ---------- cursor ---------- */
  var cur = $('#cursor');
  if (cur && window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduceMotion) {
    var cx = -100, cy = -100, tx = -100, ty = -100, moving = false;
    cur.classList.add('is-hidden');
    var follow = function () {
      cx += (tx - cx) * 0.2; cy += (ty - cy) * 0.2;
      cur.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
      if (Math.abs(tx - cx) > 0.1 || Math.abs(ty - cy) > 0.1) requestAnimationFrame(follow); else moving = false;
    };
    document.addEventListener('pointermove', function (e) {
      tx = e.clientX; ty = e.clientY;
      if (cur.classList.contains('is-hidden')) { cx = tx; cy = ty; cur.classList.remove('is-hidden'); }
      if (!moving) { moving = true; requestAnimationFrame(follow); }
    }, { passive: true });
    document.addEventListener('pointerleave', function () { cur.classList.add('is-hidden'); });
    document.addEventListener('pointerover', function (e) {
      var labelled = e.target.closest('[data-cursor]');
      var link = e.target.closest('a, button, summary, .filter');
      cur.classList.toggle('is-active', !!labelled);
      cur.classList.toggle('is-link', !labelled && !!link);
      cur.setAttribute('data-label', labelled ? labelled.getAttribute('data-cursor') : '');
    });
  }

  /* ---------- boot ---------- */
  var booted = false;
  function boot() {
    if (booted) return; booted = true;
    if (!reduceMotion) { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; window.scrollTo(0, 0); lockScroll(); introInput(true); }
    retone(); fitNames(); buildThread(); collectFloaters(); drawParallax();
    afterLoader(function () {
      introBoost = 0;                                            // scrolls made during the signature don't rush the thread
      if (!reduceMotion) setTimeout(function () { if (!heroDrawn) endIntro(); }, 7000);
      requestAnimationFrame(function () { root.classList.add('is-loaded');
        // the hero's small print sits below the reveal margin on short screens; show it with the headline
        $$('.hero .reveal').forEach(function (el, i) { setTimeout(function () { el.classList.add('is-in'); }, 700 + i * 120); }); setTimeout(buildThread, 1500); setTimeout(function () { introThread(); drawSkillmap(); drawFigures(); }, 1100); });
    });
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(boot); else boot();
  // the display font can finish loading after "ready" resolves; re-measure when it lands
  if (document.fonts && document.fonts.load) {
    var refit = function () { fitNames(); buildThread(); };
    Promise.all([document.fonts.load('900 100px "Archivo"'), document.fonts.load('800 100px "Archivo"')]).then(refit, function () {});
    if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', refit);
  }
  setTimeout(boot, 1500);
  window.addEventListener('load', function () { fitNames(); buildThread(); });
})();
