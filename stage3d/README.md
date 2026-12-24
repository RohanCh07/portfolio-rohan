# The 3D layer

Source of `assets/stage3d.js`, which draws the home page's thread as a real cord, the name as solid
letters, the knot and spool, the engine and the phone cable. The site itself still has no build step:
only this file is built, and the result is committed.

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
`data-thread3d` route (and `data-thread3d-mobile`) that is only used when this layer is on.

One transparent canvas follows the screen down the page. One unit is one CSS pixel and the plane
z = 0 is the page itself, so anything at z = 0 lines up with the HTML around it.

| File | What it does |
| --- | --- |
| `index.js` | Starts up, lays everything out, runs the frames |
| `stage.js`, `room.js` | Canvas, camera, light, shadows and reflections |
| `cord.js` | The twisted cord, swept in the vertex shader |
| `route.js` | Depth along the thread: over and under the letters, under the page at words |
| `string.js` | The cord moving when the pointer brushes it |
| `letters.js`, `glyphs.js` | The name, from the outlines of Archivo 800 |
| `needle.js`, `spool.js`, `engine.js`, `leads.js`, `coil.js` | One object each |

## When it stays flat

The original drawing is still there and is what people get with reduced motion on, without WebGL or a
graphics card, if the 3D file doesn't load, or if the page can't keep up. The case studies don't load
this layer at all.

## Looking at it

- `/?3d` runs it even without a graphics card (slow, but it works).
- `/?still` also stops the clock and exposes `window.stage3d`; call `stage3d.wake()` then
  `stage3d.frame(ms)` to draw single frames.
