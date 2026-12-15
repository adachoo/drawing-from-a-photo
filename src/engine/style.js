import { COLORS, PAPERS } from '@/editor/settings'

const DEG = Math.PI / 180

const STYLE_DEFS = {
  // Follows the form, builds darkness with crossing families of lines (like the reference print).
  etching: {
    layers: 4,
    offsets: [0, 62 * DEG, -38 * DEG, 100 * DEG],
    thr: [0.18, 0.42, 0.62, 0.8],
    gain: [0.85, 0.85, 0.9, 0.95],
    spMul: [1, 1.05, 0.92, 0.8],
    baseAngle: -50 * DEG,
    follow: 0.8,
    strokeMin: 45,
    strokeMax: 150,
    jitter: 0.25,
    bend: 0.7,
    tilt: 0.06,
    gap: 0.14,
    taper: 0.45,
    widthByDark: 0.45,
    flowAmt: 0.45,
    contour: 0.95,
    copies: 2,
    sketchOff: 0.8,
    breaks: 0.35,
    plate: 1,
    speckle: 1,
    smudge: 0.5,
    local: 0.55,
    localPres: 0.45,
    toneWarp: 0,
  },
  // A fast, confident hand: one dominant diagonal with a few crossings.
  sketch: {
    layers: 3,
    offsets: [0, 20 * DEG, 85 * DEG, 0],
    thr: [0.1, 0.42, 0.7, 1],
    gain: [0.8, 0.75, 0.85, 0],
    spMul: [1.15, 1.0, 0.9, 1],
    baseAngle: -55 * DEG,
    follow: 0.22,
    strokeMin: 30,
    strokeMax: 120,
    jitter: 0.5,
    bend: 0.5,
    tilt: 0.1,
    gap: 0.2,
    taper: 0.35,
    widthByDark: 0.35,
    flowAmt: 0.25,
    contour: 1.05,
    copies: 3,
    sketchOff: 1.7,
    breaks: 0.45,
    plate: 0,
    speckle: 0.15,
    smudge: 1,
    local: 0.45,
    localPres: 0.45,
    toneWarp: 0,
  },
  // Lines that ride the form; shading only where it truly matters.
  contour: {
    layers: 2,
    offsets: [0, 75 * DEG, 0, 0],
    thr: [0.42, 0.7, 1, 1],
    gain: [0.65, 0.75, 0, 0],
    spMul: [1.1, 0.95, 1, 1],
    baseAngle: -45 * DEG,
    follow: 0.9,
    strokeMin: 40,
    strokeMax: 140,
    jitter: 0.4,
    bend: 0.6,
    tilt: 0.05,
    gap: 0.18,
    taper: 0.5,
    widthByDark: 0.3,
    flowAmt: 0.5,
    contour: 1.2,
    copies: 2,
    sketchOff: 1.0,
    breaks: 0.4,
    plate: 0.25,
    speckle: 0.35,
    smudge: 0.3,
    local: 0.6,
    localPres: 0.45,
    toneWarp: 0,
  },
  // Disciplined, long parallel lines whose width carries the tone.
  engraving: {
    layers: 3,
    offsets: [0, 90 * DEG, 45 * DEG, 0],
    thr: [0.03, 0.5, 0.78, 1],
    gain: [1, 0.9, 0.85, 0],
    spMul: [1, 1.1, 1.2, 1],
    baseAngle: 12 * DEG,
    follow: 0,
    strokeMin: 300,
    strokeMax: 900,
    jitter: 0.08,
    bend: 0.18,
    tilt: 0.004,
    gap: 0.0,
    taper: 0.2,
    widthByDark: 1.6,
    flowAmt: 0,
    contour: 0.6,
    copies: 1,
    sketchOff: 0,
    breaks: 0.15,
    plate: 0.15,
    speckle: 0.08,
    smudge: 0.2,
    local: 0.5,
    localPres: 1,
    toneWarp: 40,
  },
}

const mix = (a, b, t) => a + (b - a) * t

const toLinear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
const toSrgb = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)
const luminance = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b

/**
 * The colour of the pencil or ink on a given paper.
 * Black keeps its own fixed tones. A colour is made lighter or darker until it uses the same share of the
 * contrast that paper allows, so a drawing is as well exposed on toned grey as on white.
 */
export function inkOn(s, paper) {
  const soft = s.hardness / 8
  const pencil = s.medium === 'pencil'
  const tint = COLORS.find((c) => c.id === s.color)?.tint
  if (!tint) {
    if (!pencil) return [0.105, 0.09, 0.08]
    return [mix(0.37, 0.1, soft), mix(0.38, 0.1, soft), mix(0.41, 0.115, soft)]
  }
  const share = pencil ? mix(0.62, 0.8, soft) : 0.76
  const room = (luminance(paper.map(toLinear)) + 0.05) / 0.05 // contrast of pure black on this paper
  const lin = tint.map(toLinear)
  const k = (0.05 * room ** (1 - share) - 0.05) / luminance(lin)
  return lin.map((v) => toSrgb(Math.min(1, v * k)))
}

/** σ of the narrow DoG gaussian, in units. Changing it re-runs the (cheap) analysis. */
export function edgeSigma(s) {
  return Math.round(mix(0.9, 2.6, s.thickness) * 100) / 100
}

export function uniformsFor(s) {
  const d = STYLE_DEFS[s.style]
  const soft = s.hardness / 8
  const l = s.looseness
  const loose = mix(0.3, 1.7, l)
  const pencil = s.medium === 'pencil'
  const width = mix(0.35, 2.6, s.thickness) * (pencil ? mix(1.15, 2.1, soft) : 1)
  const dens = s.density
  const thrScale = mix(1.25, 0.72, dens)
  const thr = d.thr.map((t) => Math.min(1.2, t * thrScale))
  const paperDef = PAPERS.find((p) => p.id === s.paper) ?? PAPERS[0]
  const paper = paperDef.color
  return {
    floats: {
      uSeed: (s.seed % 1000) + 0.5,
      uLight: s.light,
      uContrast: s.contrast,
      uLocal: d.local,
      uLocalPres: d.localPres,
      uToneWarp: d.toneWarp,
      uGamma: 1.6,
      uFocus: 1,
      uSpacing: mix(10, 3.4, dens),
      uWidth: width,
      uWidthByDark: d.widthByDark,
      uBaseAngle: d.baseAngle,
      uFollow: Math.min(1, d.follow * mix(1.1, 0.8, l)),
      uStrokeMin: d.strokeMin,
      uStrokeMax: d.strokeMax,
      uJitter: d.jitter * loose,
      uBend: d.bend * loose,
      uTilt: d.tilt * loose,
      uGap: Math.min(0.6, d.gap * mix(0.5, 1.6, l)),
      uTaper: d.taper,
      uPressVar: pencil ? 1 : 0.35,
      uRough: pencil ? 0.25 : 0.7,
      uFlowAmt: d.flowAmt,
      uContour: d.contour,
      uSketchOff: d.sketchOff * loose,
      uDetail: s.detail,
      uBreaks: d.breaks * mix(0.4, 1.4, l),
      uEdgeGain: 3,
      uFade: s.fade,
      uSoft: soft,
      uPlate: pencil ? 0 : d.plate,
      uSpeckle: pencil ? 0 : d.speckle,
      uSmudge: pencil ? d.smudge : 0,
    },
    ints: {
      uLayers: d.layers,
      uCopies: d.copies,
      uMedium: pencil ? 0 : 1,
      uPaperTex: paperDef.texture,
    },
    vec3: {
      uPaper: paper,
      uInk: inkOn(s, paper),
    },
    vec4: {
      uOffsets: d.offsets,
      uThr: thr,
      uGain: d.gain,
      uSpMul: d.spMul,
    },
  }
}
