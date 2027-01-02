// Finds the lines the browser made of a text and wraps each one, so a block can uncover them one by one.
export function splitLines(el, block = false) {
  const text = el.dataset.text || (el.dataset.text = el.textContent.trim().replace(/\s+/g, ' ')), rows = []; let top = null;
  el.textContent = '';
  const words = text.split(' ').map((w, i) => { if (i) el.append(' '); const s = document.createElement('span'); s.textContent = w; el.append(s); return s; });
  for (const w of words) { const t = w.offsetTop; if (top === null || Math.abs(t - top) > 3) { rows.push([]); top = t; } rows[rows.length - 1].push(w.textContent); }
  el.textContent = '';
  return rows.map((r, i) => {
    const l = document.createElement('span'), b = document.createElement('b'); l.className = 'l'; l.style.setProperty('--n', i); b.textContent = r.join(' ') + (i < rows.length - 1 ? ' ' : ''); l.append(b);
    if (block) { const k = document.createElement('i'); l.append(k); l.block = k; l.word = b; }
    el.append(l); return l;
  });
}
