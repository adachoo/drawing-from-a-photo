import { shallowRef } from 'vue'

export interface EraseStroke {
  /** brush diameter in units */
  size: number
  /** flat list of points in units: x0, y0, x1, y1 … */
  pts: number[]
}

/**
 * Erasures are stored as vector strokes (in drawing units) so they can be
 * re-rasterised exactly and undone/redone. History is a list of snapshots.
 */
export function createEraser() {
  const strokes = shallowRef<EraseStroke[]>([])
  const past = shallowRef<EraseStroke[][]>([])
  const future = shallowRef<EraseStroke[][]>([])
  let canvas: HTMLCanvasElement | null = null
  let ctx: CanvasRenderingContext2D | null = null
  const SCALE = 1.5
  let current: EraseStroke | null = null

  function setup(u: { w: number; h: number }) {
    canvas = document.createElement('canvas')
    canvas.width = Math.round(u.w * SCALE)
    canvas.height = Math.round(u.h * SCALE)
    ctx = canvas.getContext('2d')
    strokes.value = []
    past.value = []
    future.value = []
    current = null
    clearCanvas()
  }

  function clearCanvas() {
    if (!ctx || !canvas) return
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }

  function stamp(x: number, y: number, size: number) {
    if (!ctx) return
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

  function segment(x0: number, y0: number, x1: number, y1: number, size: number) {
    const d = Math.hypot(x1 - x0, y1 - y0)
    const step = Math.max(0.5, size * 0.12)
    const n = Math.max(1, Math.ceil(d / step))
    for (let i = 1; i <= n; i++) stamp(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, size)
  }

  function drawStroke(s: EraseStroke) {
    const p = s.pts
    if (p.length < 2) return
    stamp(p[0], p[1], s.size)
    for (let i = 2; i < p.length; i += 2) segment(p[i - 2], p[i - 1], p[i], p[i + 1], s.size)
  }

  function redraw() {
    clearCanvas()
    for (const s of strokes.value) drawStroke(s)
  }

  function commit(next: EraseStroke[]) {
    past.value = [...past.value, strokes.value]
    future.value = []
    strokes.value = next
  }

  function begin(x: number, y: number, size: number) {
    current = { size, pts: [x, y] }
    stamp(x, y, size)
  }

  function move(x: number, y: number) {
    if (!current) return
    const p = current.pts
    const lx = p[p.length - 2]
    const ly = p[p.length - 1]
    if (Math.hypot(x - lx, y - ly) < current.size * 0.05) return
    p.push(x, y)
    segment(lx, ly, x, y, current.size)
  }

  function end() {
    if (!current) return
    commit([...strokes.value, current])
    current = null
  }

  function undo() {
    if (!past.value.length) return false
    future.value = [...future.value, strokes.value]
    strokes.value = past.value[past.value.length - 1]
    past.value = past.value.slice(0, -1)
    redraw()
    return true
  }

  function redo() {
    if (!future.value.length) return false
    past.value = [...past.value, strokes.value]
    strokes.value = future.value[future.value.length - 1]
    future.value = future.value.slice(0, -1)
    redraw()
    return true
  }

  function clearAll() {
    if (!strokes.value.length) return
    commit([])
    redraw()
  }

  return {
    strokes,
    past,
    future,
    setup,
    begin,
    move,
    end,
    undo,
    redo,
    clearAll,
    get canvas() {
      return canvas
    },
    get drawing() {
      return current !== null
    },
  }
}

export type Eraser = ReturnType<typeof createEraser>
