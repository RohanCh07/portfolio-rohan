// The two small working pictures inside the project cards. Each one is drawn from a clock that only runs while its card is on top.
const NS = 'http://www.w3.org/2000/svg', svg = (tag, set, into) => { const e = document.createElementNS(NS, tag); for (const k in set) e.setAttribute(k, set[k]); into.append(e); return e; };
const clamp = t => Math.min(1, Math.max(0, t)), ease = t => 1 - Math.pow(1 - clamp(t), 3), put = (e, text) => { if (e.textContent !== text) e.textContent = text; };
const wave = (a, b, flat) => { const d = (b[0] - a[0]) * flat; return `M${a[0].toFixed(1)} ${a[1].toFixed(1)}C${(a[0] + d).toFixed(1)} ${a[1].toFixed(1)} ${(b[0] - d).toFixed(1)} ${b[1].toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`; };

/* ---------- Lumida: tables whose links nobody wrote down, and what is wrong in them ---------- */
// name, x and y as parts of the map, problems planted in it
const TABLES = [['customers', .1, .2, 3], ['addresses', .1, .83, 2], ['orders', .365, .5, 2], ['products', .365, .96, 0], ['payments', .635, .08, 2], ['shipments', .635, .5, 1], ['returns', .635, .9, 1], ['invoices', .9, .27, 1], ['refunds', .9, .71, 1]];
const LINKS = [[0, 2], [2, 4], [0, 1], [2, 5], [4, 7], [1, 2], [2, 3], [5, 6], [6, 8], [0, 4], [2, 6], [7, 8], [3, 6], [4, 8], [5, 7]];
const FOUND = [
  { at: [0], where: 'customers.email', say: '32 customers are in there twice.', why: 'Same address, typed with different capitals.' },
  { at: [2, 1], where: 'orders.address_id', say: '41 orders go to an address that is gone.', why: 'The address was deleted. The orders still point to it.' },
  { at: [4, 7], where: 'payments.amount', say: '7 payments are bigger than their invoice.', why: 'Nothing in the database says that is not allowed.' },
];
export function lumida(root, twin) {
  const $ = s => root.querySelector(s), map = $('.map'), lines = $('.map svg'), find = $('.find'), links = [], tables = [], S = { t: 0, n: 0, hot: -1, busy: 0, seen: '' }, END = 7.2;
  for (const [a, b] of LINKS) links.push({ a, b, el: svg('path', { pathLength: 1 }, lines) });
  TABLES.forEach(([name, x, y, bad], i) => {
    const el = document.createElement('span'); el.className = 'table'; el.style.left = `${x * 100}%`; el.style.top = `${y * 100}%`; el.innerHTML = `${name}${bad ? `<i>${bad}</i>` : ''}`; map.append(el); tables.push(el);
    el.addEventListener('pointerenter', () => { S.hot = i; light(); }); el.addEventListener('pointerleave', () => { S.hot = -1; light(); });
  });
  function light() {
    const on = S.hot >= 0 ? [S.hot] : S.t > 5.6 ? FOUND[S.n].at : [], near = new Set(on); links.forEach(l => { const hit = on.includes(l.a) || on.includes(l.b); l.el.classList.toggle('hot', hit); if (hit && S.hot >= 0) { near.add(l.a); near.add(l.b); } });
    map.classList.toggle('dim', on.length > 0); tables.forEach((e, i) => { e.classList.toggle('hot', on.includes(i)); e.classList.toggle('near', near.has(i)); });
  }
  function tell() { const f = FOUND[S.n]; $('.find .m').textContent = f.where; $('.find__say').textContent = f.say; $('.find__why').textContent = f.why; twin?.show(S.n); }
  function answer(yes) {
    if (S.busy) return; S.busy = 1; S.t = Math.max(S.t, END); draw(); $('.find__say').textContent = yes ? 'Confirmed.' : 'Dismissed.'; $('.find__why').textContent = yes ? 'Lumida will look for more like this one.' : 'Lumida won’t bring this up again.'; find.classList.add('told');
    setTimeout(() => { S.n = (S.n + 1) % FOUND.length; find.classList.remove('told'); tell(); light(); S.busy = 0; }, 1500);
  }
  $('.yes').addEventListener('click', () => answer(true)); $('.no').addEventListener('click', () => answer(false)); tell();
  function draw() {
    const drawn = links.map((l, i) => ease((S.t - .35 - i * .2) / .7)); links.forEach((l, i) => { if (l.now !== drawn[i]) { l.now = drawn[i]; l.el.style.strokeDashoffset = 1 - drawn[i]; l.el.style.opacity = drawn[i] ? 1 : 0; } });
    let bad = 0; tables.forEach((e, i) => { const on = S.t > 3.9 + i * .16; if (on) bad += TABLES[i][3]; if (e.bad !== on) { e.bad = on; e.classList.toggle('bad', on); } });
    put($('.links'), String(drawn.filter(v => v > .6).length)); put($('.bads'), String(bad)); const up = S.t > 5.6; if (S.up !== up) { S.up = up; find.classList.toggle('up', up); light(); }
  }
  return {
    size() { const w = map.clientWidth, h = map.clientHeight; lines.setAttribute('viewBox', `0 0 ${w} ${h}`); for (const l of links) { const p = TABLES[l.a], q = TABLES[l.b], a = [p[1] * w, p[2] * h], b = [q[1] * w, q[2] * h]; l.el.setAttribute('d', Math.abs(a[0] - b[0]) < 2 ? `M${a}L${b}` : wave(a, b, .5)); } },
    run(dt) { if (S.t < END) { S.t += dt; draw(); } }, reset() { if (S.t >= END || !S.t) return; S.t = 0; draw(); }, finish() { S.t = END; draw(); light(); }, show(n) { S.n = n; tell(); light(); },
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
    reset() { S.t = 0; S.auto = true; S.own = 0; set(false); draw(0); }, finish() { S.auto = false; set(true); S.since = 99; for (let i = 0; i < 400; i++) draw(.03); },
  };
}

/* ---------- Bear Docs: an invoice is read, checked, and one line does not add up ---------- */
export function beardocs(root, twin) {
  const $ = s => root.querySelector(s), paper = $('.bill'), scan = $('.scan'), fields = [...root.querySelectorAll('.f')], checks = [...root.querySelectorAll('.checks li')], note = $('.find'), S = { t: 0, said: '', busy: 0, end: 0 }, END = 4.6;
  const say = (top, text, why, mode) => { if (S.said === text) return; S.said = text; put($('.find .m'), top); put($('.find__say'), text); put($('.find__why'), why); note.dataset.mode = mode; };
  function draw() {
    const k = clamp((S.t - .5) / 2), y = S.h * k; scan.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`; scan.style.opacity = k > 0 && k < 1 ? 1 : 0;
    fields.forEach(f => { const on = k >= 1 || (k > 0 && y > f.y); if (f.on !== on) { f.on = on; f.classList.toggle('read', on); } }); checks.forEach((c, i) => { const on = S.t > 2.75 + i * .4; if (c.on !== on) { c.on = on; c.classList.toggle('done', on); } });
    const bad = S.t > 3.55; if (S.bad !== bad) { S.bad = bad; root.classList.toggle('caught', bad); }
    if (S.end) return; if (bad) say('SE/25-26/1741', 'Line 3: 6 × 720 is 4,320, not 4,400.', 'The invoice asks for 80 rupees too much, before tax.', 'ask'); else if (k >= 1) say('SE/25-26/1741', 'Checking the numbers.', 'Sums, tax and GST numbers.', 'wait'); else say('SE/25-26/1741', 'Reading the invoice.', 'Every value is taken off the page.', 'wait');
  }
  function answer(fix) { if (S.end) return; S.end = 1; S.t = Math.max(S.t, END); draw(); root.classList.toggle('fixed', fix); put($('.amount'), fix ? '4,320.00' : '4,400.00'); say('SE/25-26/1741', fix ? 'Corrected to 4,320.' : 'Left as printed.', fix ? 'The old value is kept too. Ready for Excel, CSV or JSON.' : 'It stays marked, so nobody misses it later.', 'done'); twin?.show(fix); }
  function again() { S.end = 0; S.t = 0; root.classList.remove('fixed'); put($('.amount'), '4,400.00'); draw(); }
  $('.yes').addEventListener('click', () => answer(true)); $('.no').addEventListener('click', () => answer(false)); $('.again').addEventListener('click', () => { again(); twin?.show(null); });
  return {
    size() { S.h = paper.offsetHeight; for (const f of fields) { let y = 0, e = f; while (e && e !== paper) { y += e.offsetTop; e = e.offsetParent; } f.y = y; } draw(); },
    run(dt) { if (S.t < END) { S.t += dt; draw(); } }, reset() { if (S.t >= END || !S.t) return; S.t = 0; draw(); }, finish() { S.t = END; draw(); }, show(fix) { S.end = 0; S.said = ''; S.t = END; draw(); if (fix !== null) answer(fix); else { root.classList.remove('fixed'); put($('.amount'), '4,400.00'); } },
  };
}
