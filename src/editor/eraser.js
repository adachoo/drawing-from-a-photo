const SCALE = 1.5

/**
 * Erasures are stored as vector strokes (in drawing units) so they can be
 * re-rasterised exactly and undone/redone. History is a list of snapshots.
 *
 * Two kinds of listeners: `onPixels` fires whenever the mask changes (every brush move),
 * `subscribe`/`getSnapshot` only when the history does (for useSyncExternalStore).
 */
export function createEraser() {
  let state = { strokes: [], past: [], future: [] }
  let canvas = null
  let ctx = null
  let current = null
  const historyListeners = new Set()
  const pixelListeners = new Set()

  const listen = (set) => (fn) => {
    set.add(fn)
    return () => set.delete(fn)
  }
  function setState(next) {
    state = next
    historyListeners.forEach((fn) => fn())
  }
  const pixelsChanged = () => pixelListeners.forEach((fn) => fn())

  function clearCanvas() {
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }

  function stamp(x, y, size) {
    const r = (size / 2) * SCALE
    const cx = x * SCALE
    const cy = y * SCALE
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
    g.addColorStop(0, 'rgba(255,255,255,0.5)')
    g.addColorStop(0.6, 'rgba(255,255,255,0.35)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.fill()
  }

  function segment(x0, y0, x1, y1, size) {
    const d = Math.hypot(x1 - x0, y1 - y0)
    const step = Math.max(0.5, size * 0.12)
    const n = Math.max(1, Math.ceil(d / step))
    for (let i = 1; i <= n; i++) stamp(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, size)
  }

  function drawStroke({ pts: p, size }) {
    if (p.length < 2) return
    stamp(p[0], p[1], size)
    for (let i = 2; i < p.length; i += 2) segment(p[i - 2], p[i - 1], p[i], p[i + 1], size)
  }

  function redraw() {
    if (!ctx) return
    clearCanvas()
    for (const s of state.strokes) drawStroke(s)
    pixelsChanged()
  }

  const commit = (strokes) => setState({ strokes, past: [...state.past, state.strokes], future: [] })

  return {
    subscribe: listen(historyListeners),
    getSnapshot: () => state,
    onPixels: listen(pixelListeners),

    /** Start over for a new image, optionally with previously saved strokes. */
    setup(units, strokes = []) {
      canvas = document.createElement('canvas')
      canvas.width = Math.round(units.w * SCALE)
      canvas.height = Math.round(units.h * SCALE)
      ctx = canvas.getContext('2d')
      current = null
      setState({ strokes, past: [], future: [] })
      // the renderer picks the mask up together with the new image
      clearCanvas()
      for (const s of strokes) drawStroke(s)
    },
    begin(x, y, size) {
      if (!ctx) return
      current = { size, pts: [x, y] }
      stamp(x, y, size)
      pixelsChanged()
    },
    move(x, y) {
      if (!current) return
      const p = current.pts
      const lx = p[p.length - 2]
      const ly = p[p.length - 1]
      if (Math.hypot(x - lx, y - ly) < current.size * 0.05) return
      p.push(x, y)
      segment(lx, ly, x, y, current.size)
    },
    flush: pixelsChanged,
    end() {
      if (!current) return
      commit([...state.strokes, current])
      current = null
      pixelsChanged()
    },
    undo() {
      const { strokes, past, future } = state
      if (!past.length) return
      setState({ strokes: past.at(-1), past: past.slice(0, -1), future: [...future, strokes] })
      redraw()
    },
    redo() {
      const { strokes, past, future } = state
      if (!future.length) return
      setState({ strokes: future.at(-1), past: [...past, strokes], future: future.slice(0, -1) })
      redraw()
    },
    clearAll() {
      if (!state.strokes.length) return
      commit([])
      redraw()
    },
    get drawing() {
      return current !== null
    },
    /** Mask for the renderer, or null when nothing is erased. */
    get mask() {
      return state.strokes.length || current ? canvas : null
    },
  }
}
