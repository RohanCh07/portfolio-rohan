# The 3D layer

Source of `assets/stage3d.js`, which gives the home page's drawings real depth without changing how
they look: the thread is still one fine line, but it runs in front of the letters and behind them,
comes apart into fibres, strings the skills circle, drives the engine and winds into a spring. It has
two friends, one at each end. A paper kite holds it up: when the page opens the kite lays the thread
through the name. A yo-yo hangs from the other end and rides it down the page: at the skills circle it
comes apart into a backend half and an AI half, and at the bottom it is what you pull. The site itself
still has no build step: only this file is built, and the result is committed.

```
cd stage3d
npm install
npm run build      # writes ../assets/stage3d.js
```

After a build, put the first eight characters of the file's sha1 in the `?v=` of its script tag in
`index.html`, so browsers fetch the new one (`sha1sum assets/stage3d.js`).

## How it fits together

`main.js` still plans the thread and decides how much of it is drawn. This layer calls
`portfolioThread.attach()` and from then on `main.js` tells it the plan, the length drawn, how much of
the skills circle is showing and where the plug has been pulled to. A band can carry a
`data-thread3d` route (also `-tablet` and `-mobile`) that is only used when this layer is on; there an
anchor can end in `@120` to stand 120 px in front of the page, or `@-60` to pass behind it. The kite is
tied where the hero's route starts, and the yo-yo hangs where it ends.

It is plain WebGL 2 with no library. One transparent canvas follows the screen down the page. One unit
is one CSS pixel, x to the right and y down, and the plane z = 0 is the page itself, so anything at
z = 0 lines up with the HTML around it. All but the kite and the yo-yo is a line about two pixels wide:
a strip that faces the reader and is shaded to look round, which keeps edges clean at any size and makes
soft shadows and focus cheap. **Keep it fine: it is a sewing thread, not a rope.**

| File | What it does |
| --- | --- |
| `index.js` | Starts up, lays everything out, runs the frames |
| `stage.js`, `gl.js`, `lines.js` | Canvas and the reader's eye, a little WebGL, the shared line shader |
| `route.js` | The thread's way through space: behind letters, under the page at words, round the pulleys |
| `thread.js`, `motion.js` | The thread, and how it moves when you brush it |
| `name.js` | A mask of the name's letters, so things know when they are behind one |
| `kite.js` | The kite: a sheet of paper the wind pushes about, its two legs and the knot |
| `yoyo.js` | The yo-yo, worked out per pixel from its outline, and its two halves |
| `fibres.js`, `strings.js`, `coil.js` | Raw data spun into one thread, the strung skills circle, the spring |
| `pen.js`, `engine.js` | Line drawing of solid objects, and the engine drawn with it |

## When it stays flat

The original drawing is still there and is what people get with reduced motion on, without WebGL 2 or a
graphics card, if the 3D file doesn't load, or if the page can't keep up. The case studies don't load
this layer at all.

## Looking at it

- `/?3d` runs it even without a graphics card (slow, but it works).
- `/?still` also stops the clock and exposes `window.stage3d`; call `stage3d.wake()` then
  `stage3d.frame(ms)` to draw single frames.
