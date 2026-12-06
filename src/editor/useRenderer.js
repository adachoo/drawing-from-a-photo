import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Renderer } from '@/engine/renderer'

/**
 * Connects the WebGL drawing engine to a canvas and keeps it up to date with the
 * image, settings, eraser and on-screen size (`fit`, in CSS pixels).
 */
export function useRenderer({ image, settings, eraser, fit, onReady }) {
  const canvasRef = useRef(null)
  const engine = useRef(null)
  const latest = useRef({})
  const [fatal, setFatal] = useState(null)
  latest.current = { image, settings, fit, onReady }

  // stable across renders: the draw loop only reads from refs
  const [loop] = useState(() => {
    let raf = 0
    let idleTimer = 0
    let lastChange = 0
    let draftScale = 1

    function pixelSize(scale) {
      const f = latest.current.fit
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = f.w * dpr
      const h = f.h * dpr
      const cap = Math.min(engine.current.maxSize, 4096) / Math.max(w, h)
      const k = Math.min(1, cap) * scale
      return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) }
    }

    function draw(scale) {
      const r = engine.current
      if (!r?.ready || !latest.current.fit) return
      const { w, h } = pixelSize(scale)
      if (r.canvas.width !== w || r.canvas.height !== h) {
        r.canvas.width = w
        r.canvas.height = h
      }
      const t0 = performance.now()
      r.render(latest.current.settings)
      if (scale === 1) {
        r.gl.finish()
        const ms = performance.now() - t0
        // budget ~28ms for interactive frames
        draftScale = ms > 28 ? Math.max(0.4, Math.sqrt(28 / ms)) : 1
      }
    }

    /** interactive = a slider is moving / eraser is drawing: allow a faster draft. */
    function schedule(interactive) {
      const now = performance.now()
      const rapid = interactive && now - lastChange < 160
      lastChange = now
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => draw(rapid ? draftScale : 1))
      clearTimeout(idleTimer)
      if (rapid && draftScale < 1) idleTimer = setTimeout(() => draw(1), 170)
    }

    function stop() {
      cancelAnimationFrame(raf)
      clearTimeout(idleTimer)
    }
    return { draw, schedule, stop }
  })

  useLayoutEffect(() => {
    const canvas = canvasRef.current
    const onLost = (e) => {
      e.preventDefault()
      setFatal('The graphics context was lost. Reload the page to continue.')
    }
    try {
      engine.current = new Renderer(canvas)
      latest.current.onReady(engine.current)
    } catch (e) {
      setFatal(e.message)
    }
    canvas.addEventListener('webglcontextlost', onLost)
    return () => {
      loop.stop()
      canvas.removeEventListener('webglcontextlost', onLost)
      engine.current?.gl.getExtension('WEBGL_lose_context')?.loseContext()
      engine.current = null
      latest.current.onReady(null)
    }
  }, [loop])

  useLayoutEffect(() => {
    const r = engine.current
    if (!r || !image) return
    r.setImage(image.analysis, image.aw, image.ah)
    r.setMask(eraser.mask)
    loop.draw(1)
  }, [image, eraser, loop])

  useEffect(() => loop.schedule(true), [settings, loop])
  useEffect(() => loop.schedule(false), [fit?.w, fit?.h, loop])

  useEffect(
    () =>
      eraser.onPixels(() => {
        if (!engine.current) return
        engine.current.setMask(eraser.mask)
        loop.schedule(true)
      }),
    [eraser, loop],
  )

  return { canvasRef, fatal, redraw: () => loop.draw(1) }
}
