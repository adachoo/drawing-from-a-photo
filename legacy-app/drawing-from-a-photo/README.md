# Drawing from a Photo

Turns a photo into a hand-drawn pencil or ink drawing, entirely in the browser (WebGL2).
Your photos never leave your computer: there's no backend.

## Run

```sh
npm install
npm run dev        # http://localhost:5173
npm run build      # static site in dist/
```

## How the drawing is made

1. **Analysis** (fixed ~1000 px grid, so output looks the same at every size):
   luminance → gaussian stack → structure tensor → edge-tangent flow (fine + coarse)
   → difference-of-gaussians, smoothed along the flow (line-integral convolution) for contours.
2. **Drawing pass** (`src/engine/shaders.ts`, `DRAW`): every pixel asks "which hand-made
   stroke covers me?". Up to four families of hatching follow the form, each stroke has its
   own length, tilt, taper, pressure and gap, and decides as a whole whether it exists.
   Long strokes ride the flow (hair, fur), contours are drawn with sketchy repeats
   and pen lifts, then graphite or ink is laid on procedural paper grain.
3. **Export** renders the same shader in 1024 px tiles at any size, so the PNG matches the preview.

Styles live in `src/engine/style.ts`; the eraser stores vector strokes (`src/state/eraser.ts`),
so it can be undone exactly and re-rendered at export size.

Sample photos are the author's own (`src/assets/presets/`).

## Single-file version

```bash
npm run build:single
```

Writes `dist-single/index.html`: one self-contained file (code, styles, sample photos and paper texture inlined, ~3.6 MB). Open it by double-clicking. No server or internet needed.
