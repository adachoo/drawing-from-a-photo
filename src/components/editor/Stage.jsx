import { useEffect, useMemo, useRef, useState } from 'react'
import { ImageUp, LoaderCircle } from 'lucide-react'
import { cn } from 'cn'
import { useRenderer } from '@/editor/useRenderer'

// leave room for the floating toolbar at the bottom
const PAD = { x: 40, top: 32, bottom: 84 }

function fitImage(im, box) {
  if (!im || !box.w) return null
  const small = box.w < 640
  const px = small ? 16 : PAD.x
  const top = small ? 16 : PAD.top
  const aw = Math.max(1, box.w - px * 2)
  const ah = Math.max(1, box.h - top - PAD.bottom)
  const k = Math.min(aw / im.width, ah / im.height)
  const w = Math.round(im.width * k)
  const h = Math.round(im.height * k)
  return { w, h, x: Math.round((box.w - w) / 2), y: Math.round(top + (ah - h) / 2) }
}

export default function Stage({ studio, tool, brush, comparing }) {
  const { image, settings, eraser, loading, openFile, renderer } = studio
  const wrap = useRef(null)
  const [box, setBox] = useState({ w: 0, h: 0 })
  const [dragOver, setDragOver] = useState(false)
  const [cursor, setCursor] = useState(null)
  const fit = useMemo(() => fitImage(image, box), [image, box])
  const { canvasRef, fatal, redraw } = useRenderer({
    image,
    settings,
    eraser,
    fit,
    onReady: (r) => (renderer.current = r),
  })

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }))
    ro.observe(wrap.current)
    return () => ro.disconnect()
  }, [])

  // ---- eraser
  const erasing = tool === 'eraser' && !comparing
  const unitsPerCss = image && fit ? image.aw / fit.w : 1
  const brushCss = brush / unitsPerCss

  function toUnits(e) {
    const r = canvasRef.current.getBoundingClientRect()
    return [(e.clientX - r.left) * unitsPerCss, (e.clientY - r.top) * unitsPerCss]
  }
  function onDown(e) {
    if (!erasing || e.button !== 0) return
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {}
    eraser.begin(...toUnits(e), brush)
  }
  function onMove(e) {
    if (erasing) {
      const r = canvasRef.current.getBoundingClientRect()
      setCursor({ x: e.clientX - r.left, y: e.clientY - r.top })
    }
    if (!eraser.drawing) return
    const co = e.nativeEvent.getCoalescedEvents?.()
    for (const ce of co?.length ? co : [e]) eraser.move(...toUnits(ce))
    eraser.flush()
  }
  function onUp() {
    if (!eraser.drawing) return
    eraser.end()
    setTimeout(redraw, 0)
  }

  return (
    <div
      ref={wrap}
      className="relative h-full w-full overflow-hidden bg-stage"
      onDragOver={(e) => {
        e.preventDefault()
        setDragOver(true)
      }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragOver(false)
        const f = e.dataTransfer.files?.[0]
        if (f) openFile(f)
      }}
    >
      <div
        className="absolute shadow-[0_1px_2px_rgba(0,0,0,0.08),0_12px_40px_-12px_rgba(0,0,0,0.25)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.5),0_18px_50px_-10px_rgba(0,0,0,0.7)]"
        style={fit ? { left: fit.x, top: fit.y, width: fit.w, height: fit.h } : { display: 'none' }}
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="Your drawing"
          className={cn('block h-full w-full', erasing && 'cursor-none touch-none')}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onPointerLeave={() => setCursor(null)}
        />
        {image && (
          <img
            src={image.url}
            alt={comparing ? 'Original photo' : ''}
            draggable={false}
            className={cn('pointer-events-none absolute inset-0 h-full w-full object-fill transition-opacity duration-200', !comparing && 'opacity-0')}
          />
        )}
        {erasing && cursor && (
          <div
            className="pointer-events-none absolute rounded-full border border-white mix-blend-difference"
            style={{ width: brushCss, height: brushCss, left: cursor.x - brushCss / 2, top: cursor.y - brushCss / 2 }}
          />
        )}
        {comparing && (
          <div className="pointer-events-none absolute top-3 left-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
            Original
          </div>
        )}
      </div>

      {loading && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center" role="status" aria-label="Loading photo">
          <LoaderCircle className="size-6 animate-spin text-muted-foreground" />
        </div>
      )}
      {dragOver && (
        <div className="pointer-events-none absolute inset-3 grid place-items-center rounded-2xl border-2 border-dashed border-primary/50 bg-background/80 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-2 text-sm text-muted-foreground">
            <ImageUp className="size-6" />
            Drop to draw this photo
          </div>
        </div>
      )}
      {fatal && (
        <div className="absolute inset-0 grid place-items-center bg-stage p-8 text-center" role="alert">
          <div className="max-w-sm text-sm text-muted-foreground">
            <p className="mb-1 font-medium text-foreground">Can’t start the drawing engine</p>
            {fatal}
          </div>
        </div>
      )}
    </div>
  )
}
