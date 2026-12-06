import * as SH from './shaders'
import { edgeSigma, uniformsFor, type Uniforms } from './style'
import type { Settings } from '@/state/settings'

interface Target {
  tex: WebGLTexture
  fbo: WebGLFramebuffer
  w: number
  h: number
}

type ProgName = 'lum' | 'blur' | 'down' | 'tensor' | 'flow' | 'dog' | 'lic' | 'draw'

/** Short side of the analysis grid. One analysis pixel = one drawing "unit". */
const ANALYSIS_SHORT = 1000
const ANALYSIS_LONG_MAX = 2600
const TILE = 1024

export function analysisSize(w: number, h: number) {
  let s = ANALYSIS_SHORT / Math.min(w, h)
  if (Math.max(w, h) * s > ANALYSIS_LONG_MAX) s = ANALYSIS_LONG_MAX / Math.max(w, h)
  return { w: Math.max(1, Math.round(w * s)), h: Math.max(1, Math.round(h * s)) }
}

export class Renderer {
  readonly gl: WebGL2RenderingContext
  private progs = {} as Record<ProgName, WebGLProgram>
  private locs = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>()
  private vao: WebGLVertexArrayObject
  private src: WebGLTexture | null = null
  private t: Record<string, Target> = {}
  private aw = 0
  private ah = 0
  private analysedSigma = -1
  private mask: WebGLTexture | null = null
  private hasMask = false
  readonly maxSize: number

  constructor(readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false, preserveDrawingBuffer: true })
    if (!gl) throw new Error('WebGL2 is not available in this browser.')
    this.gl = gl
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) {
      throw new Error('This GPU cannot render to floating-point textures (EXT_color_buffer_float).')
    }
    const dims = gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array
    this.maxSize = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE) as number, dims[0], dims[1], 16384)
    const sources: Record<ProgName, string> = {
      lum: SH.LUM, blur: SH.BLUR, down: SH.DOWN4, tensor: SH.TENSOR, flow: SH.FLOW, dog: SH.DOG, lic: SH.LIC, draw: SH.DRAW,
    }
    for (const k of Object.keys(sources) as ProgName[]) this.progs[k] = this.program(SH.VERT, sources[k])
    this.vao = gl.createVertexArray()!
  }

  get ready() {
    return this.src !== null
  }
  get units() {
    return { w: this.aw, h: this.ah }
  }

  // ---------------------------------------------------------------- setup

  private program(vs: string, fs: string) {
    const gl = this.gl
    const compile = (type: number, s: string) => {
      const sh = gl.createShader(type)!
      gl.shaderSource(sh, s)
      gl.compileShader(sh)
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? 'shader error')
      return sh
    }
    const p = gl.createProgram()!
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs))
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs))
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'link error')
    return p
  }

  private loc(p: WebGLProgram, name: string) {
    let m = this.locs.get(p)
    if (!m) this.locs.set(p, (m = new Map()))
    if (!m.has(name)) m.set(name, this.gl.getUniformLocation(p, name))
    return m.get(name)!
  }

  private texture(w: number, h: number, float: boolean) {
    const gl = this.gl
    const tex = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    if (float) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null)
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
    return tex
  }

  private target(w: number, h: number, float = true): Target {
    const gl = this.gl
    const tex = this.texture(w, h, float)
    const fbo = gl.createFramebuffer()!
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
    return { tex, fbo, w, h }
  }

  private freeTarget(t?: Target) {
    if (!t) return
    this.gl.deleteTexture(t.tex)
    this.gl.deleteFramebuffer(t.fbo)
  }

  // ---------------------------------------------------------------- passes

  private pass(
    name: ProgName,
    out: Target | null,
    tex: Record<string, WebGLTexture>,
    f: Record<string, number | number[]> = {},
    i: Record<string, number> = {},
    size?: { w: number; h: number },
  ) {
    const gl = this.gl
    const p = this.progs[name]
    gl.useProgram(p)
    gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.fbo : null)
    const w = out ? out.w : this.canvas.width
    const h = out ? out.h : this.canvas.height
    gl.viewport(0, 0, w, h)
    const sz = size ?? { w, h }
    gl.uniform2f(this.loc(p, 'uSize'), sz.w, sz.h)
    let unit = 0
    for (const [k, t] of Object.entries(tex)) {
      gl.activeTexture(gl.TEXTURE0 + unit)
      gl.bindTexture(gl.TEXTURE_2D, t)
      gl.uniform1i(this.loc(p, k), unit++)
    }
    for (const [k, v] of Object.entries(f)) {
      const l = this.loc(p, k)
      if (typeof v === 'number') gl.uniform1f(l, v)
      else if (v.length === 2) gl.uniform2fv(l, v)
      else if (v.length === 3) gl.uniform3fv(l, v)
      else gl.uniform4fv(l, v)
    }
    for (const [k, v] of Object.entries(i)) gl.uniform1i(this.loc(p, k), v)
    gl.bindVertexArray(this.vao)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  private blur(input: Target, tmp: Target, out: Target, sigma: number[], scalar: boolean) {
    this.pass('blur', tmp, { uTex: input.tex }, { uDir: [1, 0], uSigma: sigma }, { uScalar: scalar ? 1 : 0 })
    this.pass('blur', out, { uTex: tmp.tex }, { uDir: [0, 1], uSigma: sigma }, { uScalar: 0 })
  }

  // ---------------------------------------------------------------- image

  /** `img` should already be resized to analysisSize(). */
  setImage(img: TexImageSource, w: number, h: number) {
    const gl = this.gl
    for (const t of Object.values(this.t)) this.freeTarget(t)
    this.t = {}
    if (this.src) gl.deleteTexture(this.src)
    this.aw = w
    this.ah = h
    this.src = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, this.src)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, img)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    const sw = Math.max(1, Math.ceil(w / 4))
    const sh = Math.max(1, Math.ceil(h / 4))
    for (const k of ['lum', 'tmp', 'blurs', 'tensorRaw', 'tensor', 'flow', 'dog', 'edge']) this.t[k] = this.target(w, h)
    this.t.small = this.target(sw, sh)
    this.t.smallTmp = this.target(sw, sh)
    this.t.large = this.target(sw, sh)
    this.t.tSmall = this.target(sw, sh)
    this.t.tCoarse = this.target(sw, sh)
    this.t.flowC = this.target(sw, sh)
    this.analysedSigma = -1
    this.pass('lum', this.t.lum, { uSrc: this.src })
    this.pass('down', this.t.small, { uTex: this.t.lum.tex }, { uSrcSize: [w, h] })
    this.blur(this.t.small, this.t.smallTmp, this.t.large, [8, 8, 8, 8], true)
  }

  private analyse(sigmaE: number) {
    if (sigmaE === this.analysedSigma) return
    const t = this.t
    this.blur(t.lum, t.tmp, t.blurs, [sigmaE, sigmaE * 1.6, 1.0, 1.0], true)
    this.pass('tensor', t.tensorRaw, { uTex: t.blurs.tex })
    this.blur(t.tensorRaw, t.tmp, t.tensor, [5, 5, 5, 5], false)
    this.pass('flow', t.flow, { uTex: t.tensor.tex })
    this.pass('down', t.tSmall, { uTex: t.tensorRaw.tex }, { uSrcSize: [this.aw, this.ah] })
    this.blur(t.tSmall, t.smallTmp, t.tCoarse, [4, 4, 4, 4], false)
    this.pass('flow', t.flowC, { uTex: t.tCoarse.tex })
    this.pass('dog', t.dog, { uTex: t.blurs.tex }, { uScale: 22 / Math.sqrt(sigmaE) })
    this.pass('lic', t.edge, { uTex: t.dog.tex, uFlow: t.flow.tex }, { uSigma: 4.5 })
    this.analysedSigma = sigmaE
  }

  // ---------------------------------------------------------------- mask

  setMask(source: TexImageSource | null) {
    const gl = this.gl
    if (!source) {
      this.hasMask = false
      return
    }
    if (!this.mask) {
      this.mask = gl.createTexture()!
      gl.bindTexture(gl.TEXTURE_2D, this.mask)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    }
    gl.bindTexture(gl.TEXTURE_2D, this.mask)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source)
    this.hasMask = true
  }

  // ---------------------------------------------------------------- draw

  private drawUniforms(u: Uniforms, outW: number, outH: number, flip: boolean, tileOff: [number, number]) {
    const f: Record<string, number | number[]> = { ...u.floats, ...u.vec3, ...u.vec4 }
    f.uUnits = [this.aw, this.ah]
    f.uTileOff = tileOff
    const i = { ...u.ints, uFlip: flip ? 1 : 0, uHasMask: this.hasMask ? 1 : 0 }
    const tex: Record<string, WebGLTexture> = {
      uBlurs: this.t.blurs.tex,
      uLarge: this.t.large.tex,
      uFlow: this.t.flow.tex,
      uFlowC: this.t.flowC.tex,
      uEdge: this.t.edge.tex,
      uMask: this.mask ?? this.t.lum.tex,
    }
    return { f, i, tex, size: { w: outW, h: outH } }
  }

  /** Draws the preview into the canvas at its current pixel size. */
  render(s: Settings) {
    if (!this.ready) return
    this.analyse(edgeSigma(s))
    const { f, i, tex, size } = this.drawUniforms(uniformsFor(s), this.canvas.width, this.canvas.height, true, [0, 0])
    this.pass('draw', null, tex, f, i, size)
  }

  /** Renders at an arbitrary size in tiles and returns the RGBA pixels (top row first). */
  async renderPixels(s: Settings, W: number, H: number, onProgress?: (p: number) => void) {
    if (!this.ready) throw new Error('No image')
    const gl = this.gl
    this.analyse(edgeSigma(s))
    const u = uniformsFor(s)
    const tile = this.target(Math.min(TILE, W), Math.min(TILE, H), false)
    const out = new Uint8ClampedArray(W * H * 4)
    const buf = new Uint8Array(tile.w * tile.h * 4)
    const nx = Math.ceil(W / tile.w)
    const ny = Math.ceil(H / tile.h)
    try {
      for (let ty = 0; ty < ny; ty++) {
        for (let tx = 0; tx < nx; tx++) {
          const x0 = tx * tile.w
          const y0 = ty * tile.h
          const { f, i, tex, size } = this.drawUniforms(u, W, H, false, [x0, y0])
          this.pass('draw', tile, tex, f, i, size)
          const tw = Math.min(tile.w, W - x0)
          const th = Math.min(tile.h, H - y0)
          gl.readPixels(0, 0, tw, th, gl.RGBA, gl.UNSIGNED_BYTE, buf)
          // without flip, framebuffer row y == image row (y0 + y)
          for (let y = 0; y < th; y++) {
            out.set(buf.subarray(y * tw * 4, (y + 1) * tw * 4), ((y0 + y) * W + x0) * 4)
          }
          onProgress?.((ty * nx + tx + 1) / (nx * ny))
          await new Promise((r) => setTimeout(r, 0))
        }
      }
    } finally {
      this.freeTarget(tile)
    }
    return out
  }
}
