import { useEffect, useRef } from 'react'

const clamp = (v) => Math.min(100, Math.max(0, v))

/** Pencil handle icon (Figma node 21:2), outline removed. */
function HandleIcon() {
  return (
    <svg viewBox="0 0 50 50" fill="none" aria-hidden="true" className="pointer-events-none block size-full">
      <circle cx="25" cy="25" r="25" fill="white" />
      <rect x="8.75" y="18.75" width="25" height="2.5" fill="#FFB700" />
      <rect x="8.75" y="21.25" width="25" height="2.5" fill="#E4A403" />
      <rect x="8.75" y="23.75" width="25" height="2.5" fill="#C89001" />
      <rect x="8.75" y="26.25" width="25" height="2.5" fill="#AD7D02" />
      <path d="M38.75 26.25V21.25L41.25 23.75Z" fill="black" />
    </svg>
  )
}

/**
 * Before/after comparison. The "before" image sits on top of the "after"
 * image and is trimmed with clip-path, so neither image is ever resized.
 * The divider position lives in the `--pos` CSS variable and is written
 * straight to the DOM (once per frame) so dragging never re-renders React.
 */
export default function BeforeAfter({
  before,
  after,
  beforeAlt,
  afterAlt,
  width,
  height,
  label = 'Compare the photo with the drawing',
  valueText = 'Photo on the left, drawing on the right',
  className = '',
}) {
  const rootRef = useRef(null)
  const handleRef = useRef(null)

  useEffect(() => {
    const root = rootRef.current
    const handle = handleRef.current
    let position = 50
    let dragging = false
    let raf = 0

    const render = () => {
      raf = 0
      root.style.setProperty('--pos', `${position}%`)
      handle.setAttribute('aria-valuenow', String(Math.round(position)))
    }
    const setPosition = (pct) => {
      position = clamp(pct)
      if (!raf) raf = requestAnimationFrame(render)
    }
    const setFromX = (clientX) => {
      const rect = root.getBoundingClientRect()
      setPosition(((clientX - rect.left) / rect.width) * 100)
    }
    const startDrag = (clientX) => {
      dragging = true
      root.dataset.dragging = ''
      setFromX(clientX)
    }
    const endDrag = () => {
      if (!dragging) return
      dragging = false
      delete root.dataset.dragging
    }

    // Mouse
    const onMouseDown = (e) => {
      if (e.button !== 0) return
      e.preventDefault()
      handle.focus({ preventScroll: true })
      startDrag(e.clientX)
    }
    const onMouseMove = (e) => dragging && setFromX(e.clientX)

    // Touch: horizontal swipes drag, vertical swipes scroll the page
    let startX = 0
    let startY = 0
    let axis = null
    const onTouchStart = (e) => {
      const t = e.touches[0]
      startX = t.clientX
      startY = t.clientY
      axis = handle.contains(e.target) ? 'x' : null
      if (axis === 'x') startDrag(t.clientX)
    }
    const onTouchMove = (e) => {
      const t = e.touches[0]
      if (axis === null) {
        const dx = Math.abs(t.clientX - startX)
        const dy = Math.abs(t.clientY - startY)
        if (dx < 4 && dy < 4) return
        axis = dx > dy ? 'x' : 'y'
        if (axis === 'x') startDrag(t.clientX)
      }
      if (axis === 'x') {
        e.preventDefault()
        setFromX(t.clientX)
      }
    }
    const onTouchEnd = (e) => {
      if (axis === null && e.changedTouches[0]) setFromX(e.changedTouches[0].clientX) // tap
      axis = null
      endDrag()
    }
    const onTouchCancel = () => {
      axis = null
      endDrag()
    }

    // Keyboard
    const onKeyDown = (e) => {
      const step = e.shiftKey ? 10 : 2
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') setPosition(position - step)
      else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') setPosition(position + step)
      else if (e.key === 'Home') setPosition(0)
      else if (e.key === 'End') setPosition(100)
      else return
      e.preventDefault()
    }
    const onDragStart = (e) => e.preventDefault()

    root.addEventListener('mousedown', onMouseDown)
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', endDrag)
    root.addEventListener('touchstart', onTouchStart, { passive: true })
    root.addEventListener('touchmove', onTouchMove, { passive: false })
    root.addEventListener('touchend', onTouchEnd)
    root.addEventListener('touchcancel', onTouchCancel)
    root.addEventListener('dragstart', onDragStart)
    handle.addEventListener('keydown', onKeyDown)

    return () => {
      if (raf) cancelAnimationFrame(raf)
      root.removeEventListener('mousedown', onMouseDown)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', endDrag)
      root.removeEventListener('touchstart', onTouchStart)
      root.removeEventListener('touchmove', onTouchMove)
      root.removeEventListener('touchend', onTouchEnd)
      root.removeEventListener('touchcancel', onTouchCancel)
      root.removeEventListener('dragstart', onDragStart)
      handle.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  const img = 'pointer-events-none absolute inset-0 size-full object-cover select-none [-webkit-user-drag:none]'

  return (
    <div
      ref={rootRef}
      style={{ '--pos': '50%', aspectRatio: `${width} / ${height}` }}
      className={`group relative w-full cursor-ew-resize touch-pan-y overflow-hidden bg-black select-none [-webkit-touch-callout:none] ${className}`}
    >
      <img src={after} alt={afterAlt} width={width} height={height} draggable="false" className={img} />
      <img
        src={before}
        alt={beforeAlt}
        width={width}
        height={height}
        draggable="false"
        style={{ clipPath: 'inset(0 calc(100% - var(--pos)) 0 0)' }}
        className={`${img} will-change-[clip-path]`}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-(--pos) w-0.5 -translate-x-1/2 bg-white shadow-[0_0_6px_rgba(0,0,0,.35)]"
      />

      <div
        ref={handleRef}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={50}
        aria-valuetext={valueText}
        className="absolute top-1/2 left-(--pos) size-11 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize rounded-full shadow-[0_4px_14px_rgba(0,0,0,.35)] transition-[scale,box-shadow] duration-150 outline-none hover:scale-108 group-data-dragging:scale-108 focus-visible:ring-3 focus-visible:ring-[#FFB700] sm:size-12"
      >
        <HandleIcon />
      </div>
    </div>
  )
}
