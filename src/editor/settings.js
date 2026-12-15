import tonedGray from '@/assets/papers/toned-gray.png'
import youngManSrc from '@/assets/presets/young-man.webp'
import youngManThumb from '@/assets/presets/thumb-young-man.jpg'
import carolineSrc from '@/assets/presets/caroline.webp'
import carolineThumb from '@/assets/presets/thumb-caroline.jpg'
import californiaSrc from '@/assets/presets/california.webp'
import californiaThumb from '@/assets/presets/thumb-california.jpg'

export const DEFAULTS = {
  medium: 'ink',
  hardness: 4,
  color: 'black',
  style: 'etching',
  thickness: 0.35,
  density: 0.6,
  looseness: 0.45,
  detail: 0.55,
  light: 0.04,
  contrast: 1.15,
  fade: 0.4,
  paper: 'cream',
  seed: 7,
}

export const PENCILS = ['4H', '2H', 'H', 'HB', 'B', '2B', '4B', '6B', '8B']

/** Pencil and ink colours. `tint` sets the hue; inkOn() in engine/style.js sets how dark it is on each paper. */
export const COLORS = [
  { id: 'black', name: 'Black' },
  { id: 'sepia', name: 'Sepia', tint: [0.43, 0.235, 0.13] },
  { id: 'red', name: 'Red', tint: [0.66, 0.2, 0.12] },
  { id: 'blue', name: 'Blue', tint: [0.12, 0.29, 0.6] },
  { id: 'green', name: 'Green', tint: [0.12, 0.37, 0.22] },
]

export const STYLES = [
  { id: 'etching', name: 'Etching', hint: 'Cross-hatching that wraps around form' },
  { id: 'sketch', name: 'Sketch', hint: 'Fast, loose, diagonal shading' },
  { id: 'contour', name: 'Contour', hint: 'Flowing lines, little shading' },
  { id: 'engraving', name: 'Engraving', hint: 'Disciplined parallel lines that swell' },
]

export const PAPERS = [
  { id: 'cream', name: 'Cream', color: [0.925, 0.89, 0.81], texture: 0 },
  { id: 'white', name: 'White', color: [0.965, 0.958, 0.938], texture: 0 },
  { id: 'grey', name: 'Grey', color: [0.85, 0.845, 0.83], texture: 0 },
  { id: 'kraft', name: 'Kraft', color: [0.8, 0.72, 0.6], texture: 0 },
  // measured from gray.png: mean sRGB 166 / 162 / 155
  { id: 'toned', name: 'Toned grey', color: [0.652, 0.636, 0.608], texture: 1, swatch: tonedGray },
]

/** The sample photos. `look` is how each one opens, where it differs from DEFAULTS. */
export const PRESETS = [
  {
    id: 'young-man',
    name: 'Portrait of a young man',
    src: youngManSrc,
    thumb: youngManThumb,
    look: { style: 'contour', thickness: 0.78, density: 1, looseness: 0, detail: 0, light: 0.01, fade: 0.17, paper: 'kraft' },
  },
  {
    id: 'caroline',
    name: 'Caroline',
    src: carolineSrc,
    thumb: carolineThumb,
    look: { color: 'blue', style: 'engraving', thickness: 0.75, density: 0.52, looseness: 0.29 },
  },
  {
    id: 'california',
    name: 'California',
    src: californiaSrc,
    thumb: californiaThumb,
    look: { color: 'green', style: 'engraving', thickness: 0.68, density: 0.41, looseness: 0.16 },
  },
]

/** The settings a sample opens with; without one, the standard settings. */
export const startSettings = (preset) => ({ ...DEFAULTS, ...preset?.look })

const rnd = (a, b) => a + Math.random() * (b - a)
const pick = (xs) => xs[Math.floor(Math.random() * xs.length)]
const r2 = (x) => Math.round(x * 100) / 100

/** A curated random draw: every result should still be a plausible artist's choice. */
export function randomSettings(current) {
  const style = pick(STYLES.filter((s) => s.id !== current.style)).id
  const medium = Math.random() < 0.5 ? 'pencil' : 'ink'
  const s = {
    medium,
    hardness: Math.floor(rnd(1, 9)),
    color: Math.random() < 0.5 ? 'black' : pick(COLORS).id,
    style,
    thickness: r2(rnd(0.12, style === 'engraving' ? 0.5 : 0.75)),
    density: r2(rnd(0.3, 0.92)),
    looseness: r2(style === 'engraving' ? rnd(0.05, 0.35) : rnd(0.2, 0.95)),
    detail: r2(rnd(0.3, 0.9)),
    light: r2(rnd(-0.08, 0.16)),
    contrast: r2(rnd(0.95, 1.6)),
    fade: r2(Math.random() < 0.3 ? rnd(0, 0.15) : rnd(0.25, 0.85)),
    paper: Math.random() < 0.55 ? (medium === 'ink' ? 'cream' : 'white') : pick(PAPERS).id,
    seed: Math.floor(Math.random() * 9999),
  }
  return s
}

// ---- Share link encoding -------------------------------------------------

const KEYS = {
  medium: 'm',
  hardness: 'h',
  color: 'k',
  style: 's',
  thickness: 't',
  density: 'd',
  looseness: 'l',
  detail: 'e',
  light: 'b',
  contrast: 'c',
  fade: 'f',
  paper: 'p',
  seed: 'r',
}

export function encodeSettings(s, presetId) {
  const q = new URLSearchParams()
  for (const k of Object.keys(KEYS)) q.set(KEYS[k], String(s[k]))
  if (presetId) q.set('img', presetId)
  return q.toString()
}

export function decodeSettings(hash) {
  const raw = hash.replace(/^#/, '')
  if (!raw) return null
  const q = new URLSearchParams(raw)
  if (!q.has('s')) return null
  const s = { ...DEFAULTS }
  const num = (key, lo, hi, fb) => {
    const v = parseFloat(q.get(key) ?? '')
    return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fb
  }
  const m = q.get('m')
  s.medium = m === 'pencil' || m === 'ink' ? m : DEFAULTS.medium
  const k = q.get('k')
  s.color = COLORS.some((x) => x.id === k) ? k : DEFAULTS.color
  const st = q.get('s')
  s.style = STYLES.some((x) => x.id === st) ? st : DEFAULTS.style
  const p = q.get('p')
  s.paper = PAPERS.some((x) => x.id === p) ? p : DEFAULTS.paper
  s.hardness = Math.round(num('h', 0, 8, DEFAULTS.hardness))
  s.thickness = num('t', 0, 1, DEFAULTS.thickness)
  s.density = num('d', 0, 1, DEFAULTS.density)
  s.looseness = num('l', 0, 1, DEFAULTS.looseness)
  s.detail = num('e', 0, 1, DEFAULTS.detail)
  s.light = num('b', -0.5, 0.5, DEFAULTS.light)
  s.contrast = num('c', 0.5, 2, DEFAULTS.contrast)
  s.fade = num('f', 0, 1, DEFAULTS.fade)
  s.seed = Math.round(num('r', 0, 99999, DEFAULTS.seed))
  const img = q.get('img')
  return { settings: s, presetId: PRESETS.some((x) => x.id === img) ? img : null }
}
