import { Vector3 } from 'three';
import { clamp } from './util.js';

/* The engine's labels are ordinary page text. A dashed line runs from each to the part it names. */
const NS = 'http://www.w3.org/2000/svg';
const NAMES = ['model', 'queues', 'schemas', 'health', 'retries'];

export class Leads {
  constructor(wrap) {
    this.wrap = wrap;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'eleads'); svg.setAttribute('aria-hidden', 'true');
    this.lines = NAMES.map(() => {
      const l = document.createElementNS(NS, 'line'), c = document.createElementNS(NS, 'circle');
      c.setAttribute('r', 3.5); svg.append(l, c); return [l, c];
    });
    wrap.prepend(svg);
    this.v = new Vector3();
  }

  measure(mr) {
    const wr = this.wrap.getBoundingClientRect();
    this.x = wr.left - mr.left; this.y = wr.top - mr.top;
    this.boxes = Array.from(this.wrap.querySelectorAll('.ecall')).map((e) => (e.getClientRects().length ? { x: e.offsetLeft, y: e.offsetTop, w: e.offsetWidth, h: e.offsetHeight } : null));
  }

  draw(on, engine, stage) {
    this.wrap.classList.toggle('is-built', on);
    if (!on) return;
    NAMES.forEach((n, i) => {
      const b = this.boxes[i], [l, c] = this.lines[i];
      l.style.display = c.style.display = b ? '' : 'none'; if (!b) return;
      stage.project(engine.anchor(n, this.v));
      const x = this.v.x - this.x, y = this.v.y - this.y;
      l.setAttribute('x1', clamp(x, b.x + 6, b.x + b.w - 6)); l.setAttribute('y1', clamp(y, b.y, b.y + b.h));
      l.setAttribute('x2', x); l.setAttribute('y2', y); c.setAttribute('cx', x); c.setAttribute('cy', y);
    });
  }
}
