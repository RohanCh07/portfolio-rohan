/* The name in the hero is ordinary text. This is a picture of its letters, laid over them exactly, so
   the thread knows where it is behind a letter and where its shadow falls on one. */
export class Name {
  constructor(gl) {
    this.gl = gl;
    this.canvas = document.createElement('canvas');
    this.pen = this.canvas.getContext('2d', { willReadFrequently: true });
    this.tex = gl.createTexture();
    this.box = [0, 0, 1, 1];
    this.letters = []; this.lines = [];
  }

  // lines: the elements that hold the name, one per line
  draw(lines, mainRect, ascentOf, dpr) {
    const list = this.letters = lines.flatMap((el) => lettersOf(el, mainRect, ascentOf(el)));
    if (!list.length) return;
    this.lines = lines.map((el) => { const l = list.filter((q) => q.el === el); return [l[0].x, l[0].y - l[0].size * 0.72, l[l.length - 1].x + l[l.length - 1].w, l[0].y]; });      // left, top, right and foot of each
    const pad = 40;
    const x0 = Math.floor(Math.min(...list.map((l) => l.x)) - pad), y0 = Math.floor(Math.min(...list.map((l) => l.y - l.size)) - pad);
    const x1 = Math.ceil(Math.max(...list.map((l) => l.x + l.w)) + pad), y1 = Math.ceil(Math.max(...list.map((l) => l.y)) + l0(list) + pad);
    const { canvas, pen, gl } = this, w = x1 - x0, h = y1 - y0;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    this.box = [x0, y0, w, h]; this.dpr = dpr;
    pen.fillStyle = '#000'; pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.setTransform(dpr, 0, 0, dpr, -x0 * dpr, -y0 * dpr);
    pen.fillStyle = '#fff'; pen.textBaseline = 'alphabetic';
    list.forEach((l) => { pen.font = l.font; pen.fillText(l.ch, l.x, l.y); });
    pen.setTransform(1, 0, 0, 1, 0, 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, canvas);
    gl.generateMipmap(gl.TEXTURE_2D);                  // the blurred copies make soft shadows
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.top = Math.min(...list.map((l) => l.y - l.size * 0.72)); this.bottom = Math.max(...list.map((l) => l.y));
  }

  bind() { const { gl } = this; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex); }
}

const l0 = (list) => Math.max(...list.map((l) => l.size)) * 0.25;

// Every letter with its place on the page, ignoring any slide the text is still doing.
function lettersOf(el, mainRect, ascent) {
  const cs = getComputedStyle(el), size = parseFloat(cs.fontSize), range = document.createRange(), out = [];
  let x = 0, y = 0, n = el;
  while (n) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
  const now = el.getBoundingClientRect(), dx = now.left + window.scrollX - x, dy = now.top + window.scrollY - y;
  const text = el.firstChild, upper = cs.textTransform === 'uppercase';
  for (let i = 0; i < text.data.length; i++) {
    if (!text.data[i].trim()) continue;
    range.setStart(text, i); range.setEnd(text, i + 1);
    const r = range.getBoundingClientRect();
    out.push({
      el, ch: upper ? text.data[i].toUpperCase() : text.data[i], font: `${cs.fontWeight} ${size}px ${cs.fontFamily}`, size,
      x: r.left - dx - mainRect.left, y: r.top - dy + ascent * size - mainRect.top, w: r.width
    });
  }
  return out;
}
