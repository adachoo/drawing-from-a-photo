import tonedGray from '@/assets/papers/toned-gray.png'
import karolinaSrc from '@/assets/presets/karolina.jpg'
import karolinaThumb from '@/assets/presets/thumb-karolina.jpg'
import kittensSrc from '@/assets/presets/kittens.jpg'
import kittensThumb from '@/assets/presets/thumb-kittens.jpg'
import lufioSrc from '@/assets/presets/lufio.jpg'
import lufioThumb from '@/assets/presets/thumb-lufio.jpg'

export type Medium = 'pencil' | 'ink'
export type StyleId = 'etching' | 'sketch' | 'contour' | 'engraving'
export type PaperId = 'cream' | 'white' | 'grey' | 'kraft' | 'toned'

export interface Settings {
  medium: Medium
  /** 0..8 → 4H … 8B */
  hardness: number
  style: StyleId
  /** 0..1 */
  thickness: number
  /** 0..1 */
  density: number
  /** 0..1 how loose / hand-shaky the strokes are */
  looseness: number
  /** 0..1 contour emphasis */
  detail: number
  /** -0.5..0.5 */
  light: number
  /** 0.5..2 */
  contrast: number
  /** 0..1 how much the drawing dissolves into blank paper at the edges */
  fade: number
  paper: PaperId
  seed: number
}

export const DEFAULTS: Settings = {
  medium: 'ink',
  hardness: 4,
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

export const PENCILS = ['4H', '2H', 'H', 'HB', 'B', '2B', '4B', '6B', '8B'] as const

export const STYLES: { id: StyleId; name: string; hint: string }[] = [
  { id: 'etching', name: 'Etching', hint: 'Cross-hatching that wraps around form' },
  { id: 'sketch', name: 'Sketch', hint: 'Fast, loose, diagonal shading' },
  { id: 'contour', name: 'Contour', hint: 'Flowing lines, little shading' },
  { id: 'engraving', name: 'Engraving', hint: 'Disciplined parallel lines that swell' },
]

export interface Paper {
  id: PaperId
  name: string
  color: [number, number, number]
  /** 0 = standard grain, 1 = toned felt paper with fibre flecks */
  texture: number
  /** optional swatch image shown in the picker */
  swatch?: string
}

export const PAPERS: Paper[] = [
  { id: 'cream', name: 'Cream', color: [0.925, 0.89, 0.81], texture: 0 },
  { id: 'white', name: 'White', color: [0.965, 0.958, 0.938], texture: 0 },
  { id: 'grey', name: 'Grey', color: [0.85, 0.845, 0.83], texture: 0 },
  { id: 'kraft', name: 'Kraft', color: [0.8, 0.72, 0.6], texture: 0 },
  // measured from gray.png: mean sRGB 166 / 162 / 155
  { id: 'toned', name: 'Toned grey', color: [0.652, 0.636, 0.608], texture: 1, swatch: tonedGray },
]

export interface Preset {
  id: string
  name: string
  src: string
  thumb: string
}

export const PRESETS: Preset[] = [
  { id: 'karolina', name: 'Karolina', src: karolinaSrc, thumb: karolinaThumb },
  { id: 'kittens', name: 'Kittens', src: kittensSrc, thumb: kittensThumb },
  { id: 'lufio', name: 'Padres Lufio', src: lufioSrc, thumb: lufioThumb },
]

const rnd = (a: number, b: number) => a + Math.random() * (b - a)
const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(Math.random() * xs.length)]
const r2 = (x: number) => Math.round(x * 100) / 100

/** A curated random draw: every result should still be a plausible artist's choice. */
export function randomSettings(current: Settings): Settings {
  const style = pick(STYLES.filter((s) => s.id !== current.style)).id
  const medium: Medium = Math.random() < 0.5 ? 'pencil' : 'ink'
  const s: Settings = {
    medium,
    hardness: Math.floor(rnd(1, 9)),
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

const KEYS: Record<keyof Settings, string> = {
  medium: 'm', hardness: 'h', style: 's', thickness: 't', density: 'd', looseness: 'l',
  detail: 'e', light: 'b', contrast: 'c', fade: 'f', paper: 'p', seed: 'r',
}

export function encodeSettings(s: Settings, presetId: string | null): string {
  const q = new URLSearchParams()
  for (const k of Object.keys(KEYS) as (keyof Settings)[]) q.set(KEYS[k], String(s[k]))
  if (presetId) q.set('img', presetId)
  return q.toString()
}

export function decodeSettings(hash: string): { settings: Settings; presetId: string | null } | null {
  const raw = hash.replace(/^#/, '')
  if (!raw) return null
  const q = new URLSearchParams(raw)
  if (!q.has('s')) return null
  const s: Settings = { ...DEFAULTS }
  const num = (key: string, lo: number, hi: number, fb: number) => {
    const v = parseFloat(q.get(key) ?? '')
    return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fb
  }
  const m = q.get('m')
  s.medium = m === 'pencil' || m === 'ink' ? m : DEFAULTS.medium
  const st = q.get('s') as StyleId
  s.style = STYLES.some((x) => x.id === st) ? st : DEFAULTS.style
  const p = q.get('p') as PaperId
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
