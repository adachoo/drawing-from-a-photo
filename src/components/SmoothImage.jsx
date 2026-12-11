import { useEffect, useRef, useState } from 'react'

/**
 * An image that loads only when it scrolls into view, fades and slides in once
 * loaded, and zooms in slightly on hover.
 *
 * - `className` styles the frame (size, aspect ratio, rounding…). The frame
 *   needs a size before the image exists: give it an `aspect-*` class, or pass
 *   `width` and `height` and the frame takes their ratio.
 * - `imgClassName` adds classes to the <img> itself, e.g. an object position.
 * - Any other prop (width, height, sizes, srcSet, decoding…) goes to the <img>.
 *
 * The fade (opacity + translate) and the hover zoom (scale) sit on separate
 * elements, so their transitions, 700 ms and 500 ms, don't override each other.
 */
export default function SmoothImage({ src, alt, className = '', imgClassName = '', ...imgProps }) {
  const frameRef = useRef(null)
  const imgRef = useRef(null)
  const [inView, setInView] = useState(false)
  const [isLoaded, setIsLoaded] = useState(false)

  // Start loading once 10% of the frame is visible, then stop watching:
  // the reveal plays only the first time.
  useEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true)
      return
    }
    const observer = new IntersectionObserver(
      ([entry], obs) => {
        if (!entry.isIntersecting) return
        setInView(true)
        obs.disconnect()
      },
      { threshold: 0.1 },
    )
    observer.observe(frame)
    return () => observer.disconnect()
  }, [])

  // A new source starts hidden again.
  useEffect(() => setIsLoaded(false), [src])

  // An image already in the browser cache can finish before React attaches onLoad.
  useEffect(() => {
    if (inView && imgRef.current?.complete && imgRef.current.naturalWidth > 0) setIsLoaded(true)
  }, [inView, src])

  const shown = inView && isLoaded
  // Reserve the image's space up front, unless the caller sets the ratio.
  const { width, height } = imgProps
  const ratio = width && height && !/(^|\s)aspect-/.test(className) ? `${width} / ${height}` : undefined

  return (
    <div ref={frameRef} style={ratio && { aspectRatio: ratio }} className={`group relative overflow-hidden bg-muted ${className}`}>
      <div
        className={`size-full transition-all duration-700 ease-out motion-reduce:translate-y-0 motion-reduce:transition-none ${
          shown ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
        }`}
      >
        {inView && (
          <img
            {...imgProps}
            ref={imgRef}
            src={src}
            alt={alt}
            onLoad={(e) => {
              setIsLoaded(true)
              imgProps.onLoad?.(e)
            }}
            // A broken image still reveals, so its alt text shows.
            onError={(e) => {
              setIsLoaded(true)
              imgProps.onError?.(e)
            }}
            className={`size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none ${imgClassName}`}
          />
        )}
      </div>
    </div>
  )
}
