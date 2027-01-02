// The three small working pictures inside the projects. Each one is drawn from a clock that only runs while it is on the screen.
const NS = 'http://www.w3.org/2000/svg', svg = (tag, set, into) => { const e = document.createElementNS(NS, tag); for (const k in set) e.setAttribute(k, set[k]); into.append(e); return e; };
const clamp = t => Math.min(1, Math.max(0, t)), ease = t => 1 - Math.pow(1 - clamp(t), 3), put = (e, text) => { if (e.textContent !== text) e.textContent = text; };
const wave = (a, b, flat) => { const d = (b[0] - a[0]) * flat; return `M${a[0].toFixed(1)} ${a[1].toFixed(1)}C${(a[0] + d).toFixed(1)} ${a[1].toFixed(1)} ${(b[0] - d).toFixed(1)} ${b[1].toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`; };

/* ---------- Lumida: the real site, running in the card. Lumida lets only rohanchauhan.in show it, so anywhere else the still picture stays.
   The site pauses its own 3D whenever it is off the screen. ---------- */
export function lumida(root) {
  const may = /(^|\.)rohanchauhan\.in$/.test(location.hostname); let site = null, going = false;
  // Chrome passes zoom on to the site inside, which then draws only the pixels that are shown; the others get a plain scale
  const zoom = !!navigator.userAgentData, fit = () => { if (!site) return; const k = root.clientWidth / 1380; if (zoom) site.style.zoom = k; else site.style.transform = `scale(${k})`; };
  return {
    size: fit, finish() {},
    run() {
      if (going || !may) return; going = true;
      site = document.createElement('iframe'); site.className = 'live__site'; site.title = 'Lumida, live'; site.tabIndex = -1; site.setAttribute('aria-hidden', 'true'); site.setAttribute('sandbox', 'allow-scripts allow-same-origin');
      site.addEventListener('load', () => setTimeout(() => site.classList.add('on'), 600)); site.src = root.dataset.site; fit(); root.querySelector('.live__still').after(site);
    },
  };
}

/* ---------- Distiller: change one line, and the repeated calls move over ---------- */
const STEPS = [0, 2.6, 5.2, 7.8];
export function distiller(root) {
  const $ = s => root.querySelector(s), box = $('.flow'), lines = $('.flow svg'), sw = $('.switch'), steps = [...root.querySelectorAll('.steps li')], S = { t: 0, on: false, since: 0, own: 0, auto: true };
  const toGate = svg('path', {}, lines), toBig = svg('path', {}, lines), toOwn = svg('path', { class: 'own', pathLength: 1 }, lines), dots = [], spots = {}, N = 15;
  for (let i = 0; i < N; i++) dots.push({ at: i / N * 2, same: i % 5 !== 1 && i % 5 !== 4, own: false, el: svg('circle', { r: 5 }, lines) }); dots.forEach(d => d.el.setAttribute('class', d.same ? 'same' : 'new'));
  const shadow = dots.filter(d => d.same).map(d => ({ d, el: svg('circle', { r: 5, class: 'ghost' }, lines) }));
  const along = (p, t) => { const i = clamp(t) * 40, a = Math.floor(i), b = Math.min(40, a + 1), f = i - a; return [p[a][0] + (p[b][0] - p[a][0]) * f, p[a][1] + (p[b][1] - p[a][1]) * f]; };
  function set(on) { S.on = on; S.since = 0; root.classList.toggle('changed', on); sw.setAttribute('aria-pressed', on); put($('.switch b'), on ? 'Change it back' : 'Change the line'); }
  sw.addEventListener('click', () => { S.auto = false; set(!S.on); draw(0); });
  function draw(dt) {
    const step = S.on ? STEPS.filter(v => S.since >= v).length : 0; let own = 0;
    for (const d of dots) { const was = d.at; d.at += dt * .42; if (was < 1 && d.at >= 1) d.own = step === 4 && d.same; if (d.at >= 2) { d.at -= 2; d.own = false; } const p = d.at < 1 ? along(spots.gate, d.at) : along(d.own ? spots.own : spots.big, d.at - 1); d.x = p[0]; d.y = p[1]; d.el.setAttribute('transform', `translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})`); if (d.own) own++; }
    // while it is being tested, the small model gets a copy of each repeated call, and the large one still answers
    for (const g of shadow) { const on = step === 3 && g.d.at > 1; if (g.on !== on) { g.on = on; g.el.style.opacity = on ? 1 : 0; } if (on) { const p = along(spots.own, g.d.at - 1); g.el.setAttribute('transform', `translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})`); } }
    S.own += ((step === 4 ? .6 : 0) - S.own) * (1 - Math.exp(-.9 * dt)); $('.big u').style.transform = `scaleX(${(1 - S.own).toFixed(4)})`; $('.mine u').style.transform = `scaleX(${S.own.toFixed(4)})`;
    steps.forEach((e, i) => { const k = !S.on ? 0 : i === 3 ? +(step === 4) : clamp((S.since - STEPS[i]) / 2.6); if (e.k !== k) { e.k = k; e.firstElementChild.style.transform = `scaleX(${k.toFixed(4)})`; } e.classList.toggle('now', step === i + 1); });
    if (S.step !== step) { S.step = step; root.classList.toggle('tests', step >= 3); root.classList.toggle('routes', step === 4); }
  }
  return {
    size() {
      const r = box.getBoundingClientRect(), k = box.offsetWidth / (r.width || 1), at = (s, side) => { const q = $(s).getBoundingClientRect(); return [((side ? q.right : q.left) - r.left) * k, (q.top + q.height / 2 - r.top) * k]; };
      lines.setAttribute('viewBox', `0 0 ${box.offsetWidth} ${box.offsetHeight}`); const a = at('.app', 1), g0 = at('.gate', 0), g1 = at('.gate', 1), g = [(g0[0] + g1[0]) / 2, g0[1]];
      toGate.setAttribute('d', `M${a}L${g}`); toBig.setAttribute('d', wave(g, at('.big', 0), .55)); toOwn.setAttribute('d', wave(g, at('.mine', 0), .55));
      for (const [n, p] of [['gate', toGate], ['big', toBig], ['own', toOwn]]) { const l = p.getTotalLength(); spots[n] = Array.from({ length: 41 }, (_, i) => { const q = p.getPointAtLength(l * i / 40); return [q.x, q.y]; }); } draw(0);
    },
    run(dt) { S.t += dt; if (S.auto && !S.on && S.t > 2.4) { S.auto = false; set(true); } if (S.on) S.since += dt; draw(dt); },
    finish() { S.auto = false; set(true); S.since = 99; for (let i = 0; i < 400; i++) draw(.03); },
  };
}

/* ---------- Bear Docs: an invoice is read, checked, and one line does not add up ---------- */
export function beardocs(root) {
  const $ = s => root.querySelector(s), paper = $('.bill'), scan = $('.scan'), fields = [...root.querySelectorAll('.f')], checks = [...root.querySelectorAll('.checks li')], note = $('.find'), S = { t: 0, said: '', busy: 0, end: 0 }, END = 4.6;
  const say = (top, text, why, mode) => { if (S.said === text) return; S.said = text; put($('.find .m'), top); put($('.find__say'), text); put($('.find__why'), why); note.dataset.mode = mode; };
  function draw() {
    const k = clamp((S.t - .5) / 2), y = S.h * k; scan.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`; scan.style.opacity = k > 0 && k < 1 ? 1 : 0;
    fields.forEach(f => { const on = k >= 1 || (k > 0 && y > f.y); if (f.on !== on) { f.on = on; f.classList.toggle('read', on); } }); checks.forEach((c, i) => { const on = S.t > 2.75 + i * .4; if (c.on !== on) { c.on = on; c.classList.toggle('done', on); } });
    const bad = S.t > 3.55; if (S.bad !== bad) { S.bad = bad; root.classList.toggle('caught', bad); }
    if (S.end) return; if (bad) say('SE/25-26/1741', 'Line 3: 6 × 720 is 4,320, not 4,400.', 'The invoice asks for 80 rupees too much, before tax.', 'ask'); else if (k >= 1) say('SE/25-26/1741', 'Checking the numbers.', 'Sums, tax and GST numbers.', 'wait'); else say('SE/25-26/1741', 'Reading the invoice.', 'Every value is taken off the page.', 'wait');
  }
  function answer(fix) { if (S.end) return; S.end = 1; S.t = Math.max(S.t, END); draw(); root.classList.toggle('fixed', fix); put($('.amount'), fix ? '4,320.00' : '4,400.00'); say('SE/25-26/1741', fix ? 'Corrected to 4,320.' : 'Left as printed.', fix ? 'The old value is kept too. Ready for Excel, CSV or JSON.' : 'It stays marked, so nobody misses it later.', 'done'); }
  function again() { S.end = 0; S.t = 0; root.classList.remove('fixed'); put($('.amount'), '4,400.00'); draw(); }
  $('.yes').addEventListener('click', () => answer(true)); $('.no').addEventListener('click', () => answer(false)); $('.again').addEventListener('click', () => { again(); });
  return {
    size() { S.h = paper.offsetHeight; for (const f of fields) { let y = 0, e = f; while (e && e !== paper) { y += e.offsetTop; e = e.offsetParent; } f.y = y; } draw(); },
    run(dt) { if (S.t < END) { S.t += dt; draw(); } }, finish() { S.t = END; draw(); },
  };
}
