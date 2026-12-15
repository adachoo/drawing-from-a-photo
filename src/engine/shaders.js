// All shaders are GLSL ES 3.00 (WebGL2).
// Coordinate convention: analysis textures store the image top row at t = 0.
// "Units" are analysis pixels: the image's short side is ~1000 units, independent of
// output resolution, so a drawing looks identical at preview size and at export size.

export const VERT = /* glsl */ `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`

const HEAD = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
out vec4 o;
uniform vec2 uSize;
`

export const LUM = HEAD + /* glsl */ `
uniform sampler2D uSrc;
void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  vec3 c = texture(uSrc, uv).rgb;
  o = vec4(dot(c, vec3(0.299, 0.587, 0.114)), 0.0, 0.0, 1.0);
}`

/** Separable gaussian with an independent sigma per channel. */
export const BLUR = HEAD + /* glsl */ `
uniform sampler2D uTex;
uniform vec2 uDir;
uniform vec4 uSigma;
uniform int uScalar;
void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  vec2 px = uDir / uSize;
  float smax = max(max(uSigma.x, uSigma.y), max(uSigma.z, uSigma.w));
  int R = int(ceil(smax * 3.0));
  vec4 inv = 1.0 / (2.0 * uSigma * uSigma);
  vec4 acc = vec4(0.0);
  vec4 ws = vec4(0.0);
  for (int i = -R; i <= R; i++) {
    float x = float(i);
    vec4 w = exp(-x * x * inv);
    vec4 s = texture(uTex, uv + px * x);
    acc += (uScalar == 1 ? s.rrrr : s) * w;
    ws += w;
  }
  o = acc / ws;
}`

export const DOWN4 = HEAD + /* glsl */ `
uniform sampler2D uTex;
uniform vec2 uSrcSize;
void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  vec2 t = 1.0 / uSrcSize;
  o = 0.25 * (texture(uTex, uv + t * vec2(-1.0, -1.0)) + texture(uTex, uv + t * vec2(1.0, -1.0)) +
              texture(uTex, uv + t * vec2(-1.0, 1.0)) + texture(uTex, uv + t * vec2(1.0, 1.0)));
}`

/** Structure tensor from a lightly blurred luminance (blurs.b). */
export const TENSOR = HEAD + /* glsl */ `
uniform sampler2D uTex;
float L(vec2 d) { return texture(uTex, (gl_FragCoord.xy + d) / uSize).b; }
void main() {
  float tl = L(vec2(-1, 1)), t = L(vec2(0, 1)), tr = L(vec2(1, 1));
  float l = L(vec2(-1, 0)), r = L(vec2(1, 0));
  float bl = L(vec2(-1, -1)), b = L(vec2(0, -1)), br = L(vec2(1, -1));
  float gx = (tr + 2.0 * r + br - tl - 2.0 * l - bl) * 0.25;
  float gy = (tl + 2.0 * t + tr - bl - 2.0 * b - br) * 0.25;
  o = vec4(gx * gx, gy * gy, gx * gy, 1.0);
}`

/** Edge tangent flow: minor eigenvector of the smoothed tensor = direction along features. */
export const FLOW = HEAD + /* glsl */ `
uniform sampler2D uTex;
void main() {
  vec3 t = texture(uTex, gl_FragCoord.xy / uSize).xyz;
  float E = t.x, G = t.y, F = t.z;
  float disc = sqrt(max((E - G) * (E - G) + 4.0 * F * F, 0.0));
  float l1 = 0.5 * (E + G + disc);
  float l2 = 0.5 * (E + G - disc);
  vec2 v = vec2(F, l2 - E);
  if (dot(v, v) < 1e-14) v = E > G ? vec2(0.0, 1.0) : vec2(1.0, 0.0);
  v = normalize(v);
  float coh = (l1 + l2) > 1e-9 ? (l1 - l2) / (l1 + l2) : 0.0;
  o = vec4(v, coh, sqrt(max(l1, 0.0)));
}`

/** Difference of gaussians (narrow - wide): negative on the dark side of an edge. */
export const DOG = HEAD + /* glsl */ `
uniform sampler2D uTex;
uniform float uScale;
void main() {
  vec4 b = texture(uTex, gl_FragCoord.xy / uSize);
  o = vec4((b.r - b.g) * uScale, 0.0, 0.0, 1.0);
}`

/** Line-integral smoothing of the DoG along the flow → coherent, stroke-like contours. */
export const LIC = HEAD + /* glsl */ `
uniform sampler2D uTex;
uniform sampler2D uFlow;
uniform float uSigma;
void main() {
  vec2 p0 = gl_FragCoord.xy;
  float acc = texture(uTex, p0 / uSize).r;
  float ws = 1.0;
  int N = int(ceil(uSigma * 2.0));
  vec2 t0 = texture(uFlow, p0 / uSize).xy;
  for (int s = 0; s < 2; s++) {
    vec2 p = p0;
    vec2 t = s == 0 ? t0 : -t0;
    for (int i = 1; i <= 16; i++) {
      if (i > N) break;
      p += t;
      vec2 tn = texture(uFlow, p / uSize).xy;
      if (dot(tn, t) < 0.0) tn = -tn;
      t = tn;
      float x = float(i);
      float w = exp(-x * x / (2.0 * uSigma * uSigma));
      acc += texture(uTex, p / uSize).r * w;
      ws += w;
    }
  }
  o = vec4(acc / ws, 0.0, 0.0, 1.0);
}`

/** The drawing itself. */
export const DRAW = HEAD + /* glsl */ `
uniform sampler2D uBlurs;
uniform sampler2D uLarge;
uniform sampler2D uFlow;
uniform sampler2D uFlowC;
uniform sampler2D uEdge;
uniform sampler2D uMask;
uniform int uHasMask;

uniform vec2 uUnits;     // analysis size in units
uniform vec2 uTileOff;   // pixel offset of this tile in the full output
uniform int uFlip;
uniform float uSeed;

uniform float uLight, uContrast, uLocal, uGamma, uFocus;
uniform float uSpacing, uWidth, uWidthByDark;
uniform int uLayers;
uniform vec4 uOffsets, uThr, uGain, uSpMul;
uniform float uBaseAngle, uFollow;
uniform float uLocalPres, uToneWarp;
uniform float uStrokeMin, uStrokeMax, uJitter, uBend, uTilt, uGap, uTaper, uPressVar, uRough;
uniform float uFlowAmt, uContour, uSketchOff, uDetail, uBreaks, uEdgeGain;
uniform int uCopies;
uniform float uFade;
uniform int uMedium;     // 0 pencil, 1 ink
uniform float uSoft;     // pencil softness 0 (4H) .. 1 (8B)
uniform vec3 uPaper, uInk;
uniform int uPaperTex;
uniform float uPlate, uSpeckle, uSmudge;

const float PI = 3.14159265;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash12(i), b = hash12(i + vec2(1, 0)), c = hash12(i + vec2(0, 1)), d = hash12(i + vec2(1, 1));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return v / 0.9375;
}

vec2 toUv(vec2 p) { return p / uUnits; }

float fadeAt(vec2 uv) {
  if (uFade <= 0.001) return 1.0;
  float interest = smoothstep(0.004, 0.03, texture(uFlowC, uv).w);
  float keepDetail = mix(1.0, 0.08 + 0.92 * interest, clamp(uFocus * uFade * 1.4, 0.0, 1.0));
  vec2 c = (uv - 0.5) * 2.0;
  float r = pow(pow(abs(c.x), 3.0) + pow(abs(c.y), 3.0), 1.0 / 3.0);
  float n = fbm(uv * uUnits * 0.005 + uSeed * 0.37) - 0.5;
  float inner = mix(1.35, 0.3, uFade);
  return (1.0 - smoothstep(inner, inner + 0.6, r + n * 0.55)) * keepDetail;
}

float toneAt(vec2 uv) {
  float L = texture(uBlurs, uv).b;
  float Lb = texture(uLarge, uv).r;
  float t = L + (L - Lb) * uLocal;
  t = (t - 0.5) * uContrast + 0.5 + uLight;
  return clamp(t, 0.0, 1.0);
}
float darkAt(vec2 uv) {
  float d = 1.0 - toneAt(uv);
  return pow(clamp((d - 0.05) / 0.95, 0.0, 1.0), uGamma) * fadeAt(uv);
}

// One family of roughly parallel, hand-made strokes in direction ang.
float strokeSet(vec2 p, float ang, float spacing, float width, float seed, float thr, float pxu, float dPix) {
  vec2 d = vec2(cos(ang), sin(ang));
  vec2 n = vec2(-d.y, d.x);
  float u = dot(p, d);
  float v0 = dot(p, n);
  float bend = (vnoise(vec2(u * 0.014 + seed * 3.7, v0 * 0.004)) - 0.5) * spacing * uBend * 2.0;
  vec2 puv = toUv(p);
  float warp = uToneWarp > 0.0 ? uToneWarp * (texture(uLarge, puv).r * 0.55 + texture(uBlurs, puv).b * 0.45) : 0.0;
  float v = v0 + bend + warp;
  float k0 = floor(v / spacing);
  float cov = 0.0;
  for (int j = -1; j <= 1; j++) {
    float k = k0 + float(j);
    float h1 = hash12(vec2(k, seed));
    float h2 = hash12(vec2(k, seed + 17.3));
    float h3 = hash12(vec2(k, seed + 41.9));
    float L = mix(uStrokeMin, uStrokeMax, h2);
    float s = (u + h3 * 997.0) / L;
    float sid = floor(s);
    float t = s - sid;
    float r1 = hash12(vec2(sid, k * 1.37 + seed));
    float r2 = hash12(vec2(sid * 1.91 + 3.7, k - seed));
    float r3 = hash12(vec2(sid - 5.3, k * 0.71 + seed * 2.3));
    float gap = uGap * (0.3 + 1.4 * r3);
    float te = (t - gap * 0.5) / (1.0 - gap);
    if (te <= 0.0 || te >= 1.0) continue;
    float center = (k + 0.5 + (h1 - 0.5) * uJitter) * spacing + (r1 - 0.5) * uJitter * spacing * 0.5;
    // the whole stroke decides together whether it exists, like a real hand would
    float uMid = (sid + 0.5) * L - h3 * 997.0;
    vec2 pm = d * uMid + n * (center - bend - warp);
    float dMid = darkAt(toUv(pm));
    float dd = mix(dMid, dPix, uLocalPres);
    float pres = smoothstep(thr, thr + 0.1, dd + (r3 - 0.5) * 0.14);
    if (pres <= 0.0) continue;
    float tiltOff = (te - 0.5) * L * (r2 - 0.5) * uTilt;
    float taper = pow(sin(PI * te), uTaper);
    float wd = width * mix(1.0, 0.25 + 1.5 * dd, uWidthByDark) * mix(0.4, 1.0, taper) * (0.8 + 0.4 * r1);
    float dist = abs(v - center - tiltOff);
    dist += (vnoise(p * 1.3 + seed) - 0.5) * wd * 0.5 * uRough;
    float hw = 0.5 * wd;
    float aa = 0.6 * pxu;
    float ww = max(hw, aa);
    float c = (1.0 - smoothstep(ww - aa, ww + aa, dist)) * (hw / ww);
    float alpha = pres * mix(1.0, mix(0.5, 1.0, r2) * mix(0.55, 1.0, taper), uPressVar);
    cov = max(cov, c * alpha);
  }
  return cov;
}

float dotField(vec2 q, float cell, float rad, float seed) {
  vec2 c = floor(q / cell);
  vec2 f = q - c * cell;
  float on = step(0.5, hash12(c + seed * 1.7));
  vec2 pos = (0.2 + 0.6 * hash22(c + seed)) * cell;
  float dd = length(f - pos);
  return on * (1.0 - smoothstep(rad * 0.6, rad * 1.4, dd));
}

// Long strokes that ride the flow of the image (hair, fur, folds).
float flowStrokes(vec2 p, float rad, float cell, float pxu) {
  float r = max(rad, pxu * 0.6);
  float energy = rad / r;
  float stepLen = clamp(r * 1.1, 0.5, 1.6);
  vec2 t0 = texture(uFlow, toUv(p)).xy;
  float acc = dotField(p, cell, r, uSeed);
  float ws = 1.0;
  for (int s = 0; s < 2; s++) {
    vec2 q = p;
    vec2 t = s == 0 ? t0 : -t0;
    for (int i = 1; i <= 18; i++) {
      q += t * stepLen;
      vec2 tn = texture(uFlow, toUv(q)).xy;
      if (dot(tn, t) < 0.0) tn = -tn;
      t = tn;
      float w = 1.0 - float(i) / 19.0;
      acc += dotField(q, cell, r, uSeed) * w;
      ws += w;
    }
  }
  return smoothstep(0.12, 0.45, acc / ws * 6.0) * energy;
}

float contourInk(vec2 p) {
  float keep = 1.0;
  float thr = mix(1.1, 0.12, uDetail);
  for (int c = 0; c < 3; c++) {
    if (c >= uCopies) break;
    float fc = float(c);
    vec2 off = vec2(vnoise(p * 0.02 + 11.0 * fc + uSeed), vnoise(p * 0.02 + 37.0 * fc - uSeed)) - 0.5;
    off *= 2.0 * uSketchOff * (c == 0 ? 0.35 : 1.0);
    vec2 q = toUv(p + off);
    float e = texture(uEdge, q).r;
    // contours only where the structure is line-like; fur & foliage get hatching instead
    e *= mix(0.35, 1.0, smoothstep(0.25, 0.65, texture(uFlow, q).z));
    float g = -e * uEdgeGain;
    float fw = max(fwidth(g), 1e-4);
    float th = thr * mix(0.7, 1.3, vnoise(p * 0.035 + fc * 9.1 - uSeed));
    float ink = smoothstep(th - fw, th + fw, g);
    // occasional lifts of the pen
    float br = smoothstep(0.22, 0.36, vnoise(p * 0.03 + fc * 5.3 + uSeed));
    ink *= mix(1.0, br, uBreaks);
    keep *= 1.0 - ink * (c == 0 ? 1.0 : 0.5);
  }
  return 1.0 - keep;
}

float speckles(vec2 p, float pxu, float edge) {
  float cell = 7.0;
  vec2 c = floor(p / cell);
  float cluster = smoothstep(0.5, 0.85, fbm(p * 0.006 + uSeed));
  float prob = (0.015 + 0.35 * cluster) * (0.06 + 1.6 * edge * edge);
  if (hash12(c + 3.3 + uSeed) > prob) return 0.0;
  vec2 pos = (0.15 + 0.7 * hash22(c + uSeed)) * cell;
  float rad = mix(0.25, 1.1, pow(hash12(c - 7.1), 2.0));
  float r = max(rad, pxu * 0.6);
  float dd = length(p - c * cell - pos);
  return (1.0 - smoothstep(r - pxu * 0.5, r + pxu * 0.5, dd)) * (rad / r) * 0.85;
}

float paperGrain(vec2 p, float pxu) {
  float g = 0.0, a = 0.5, f = 0.3, tot = 0.0;
  for (int i = 0; i < 4; i++) {
    float vis = 1.0 - smoothstep(0.3, 0.6, f * pxu);
    g += a * vis * (vnoise(p * f + float(i) * 17.0) - 0.5);
    tot += a;
    f *= 2.2;
    a *= 0.6;
  }
  float fib = vnoise(vec2(p.x * 0.09, p.y * 0.8) + 3.0) - 0.5;
  g += 0.35 * fib * (1.0 - smoothstep(0.3, 0.6, 0.8 * pxu));
  return clamp(0.5 + g / tot * 1.6, 0.0, 1.0);
}

// Toned felt paper (reference: gray.png): soft cloudy mottling, fine felt grain,
// sparse short fibres, mostly a little darker and warmer, a few lighter. Very low contrast.
vec3 tonedPaper(vec2 p, float pxu) {
  float cloud = fbm(p * 0.025 + 11.0) - 0.5;
  float blotch = fbm(p * 0.12 + 29.0) - 0.5;
  float felt = fbm(p * 0.3 + 3.0) - 0.5;
  felt *= 1.0 - smoothstep(0.35, 0.8, 0.3 * pxu);
  float fine = vnoise(p * 1.1 + 7.0) - 0.5;
  fine *= 1.0 - smoothstep(0.35, 0.7, 1.1 * pxu);
  vec3 c = uPaper * (1.0 + cloud * 0.045 + blotch * 0.05 + felt * 0.04 + fine * 0.02);
  // blotches lean slightly warmer where darker, as in the reference
  c *= mix(vec3(1.0), vec3(0.995, 0.99, 0.975), smoothstep(0.0, -0.2, blotch));
  const float CELL = 4.0;
  for (int j = 0; j < 2; j++) {
    vec2 q = p + float(j) * vec2(1.7, 2.9);
    vec2 cell = floor(q / CELL);
    float h = hash12(cell + 71.3 + float(j) * 13.0);
    if (h < 0.5) continue;
    vec2 pos = (0.2 + 0.6 * hash22(cell + 9.1)) * CELL;
    float a = hash12(cell + 3.7) * PI;
    vec2 d = vec2(cos(a), sin(a));
    vec2 r = q - cell * CELL - pos;
    float along = abs(dot(r, d));
    float across = abs(dot(r, vec2(-d.y, d.x)));
    float len = mix(0.15, 0.9, hash12(cell + 5.5));
    float w = 0.55;
    float ww = max(w, pxu * 0.6);
    float fib = (1.0 - smoothstep(len, len + ww * 1.6, along)) * (1.0 - smoothstep(0.0, ww * 1.2, across)) * (w / ww);
    float strength = mix(0.25, 0.65, hash12(cell + 2.2));
    vec3 tint = h > 0.93 ? vec3(1.07, 1.07, 1.06) : vec3(0.87, 0.85, 0.79);
    c = mix(c, uPaper * tint, fib * strength);
  }
  return c;
}

void main() {
  vec2 fc = gl_FragCoord.xy + uTileOff;
  vec2 uv = fc / uSize;
  if (uFlip == 1) uv.y = 1.0 - uv.y;
  vec2 p = uv * uUnits;
  float pxu = uUnits.x / uSize.x;

  float fadePix = fadeAt(uv);
  float dPix = darkAt(uv);
  vec4 fl = texture(uFlow, uv);
  vec4 flc = texture(uFlowC, uv);
  float flowAng2 = 2.0 * atan(flc.y, flc.x);
  float follow = uFollow * smoothstep(0.05, 0.35, flc.z);

  // --- hatching layers ---
  float ink = 0.0;
  float binW = PI / 8.0;
  for (int i = 0; i < 4; i++) {
    if (i >= uLayers) break;
    float fi = float(i);
    float off = uOffsets[i];
    vec2 a = vec2(cos(2.0 * (uBaseAngle + off)), sin(2.0 * (uBaseAngle + off)));
    vec2 b = vec2(cos(flowAng2 + 2.0 * off), sin(flowAng2 + 2.0 * off));
    vec2 m = mix(a, b, follow);
    float ang = mod(0.5 * atan(m.y, m.x), PI);
    float bf = ang / binW;
    float b0 = floor(bf);
    float f = bf - b0;
    float b1 = mod(b0 + 1.0, 8.0);
    float pn = vnoise(p * 0.01 + vec2(uSeed * 1.3 + fi * 7.1, fi * 3.3));
    float sel = smoothstep(pn - 0.12, pn + 0.12, f);
    float sp = uSpacing * uSpMul[i];
    float sd = uSeed * 0.71 + fi * 13.7;
    float c = 0.0;
    if (sel < 0.995) c += (1.0 - sel) * strokeSet(p, b0 * binW, sp, uWidth, sd + b0 * 3.1, uThr[i], pxu, dPix);
    if (sel > 0.005) c += sel * strokeSet(p, b1 * binW, sp, uWidth, sd + b1 * 3.1, uThr[i], pxu, dPix);
    ink = 1.0 - (1.0 - ink) * (1.0 - c * uGain[i]);
  }

  // --- strokes along the flow ---
  if (uFlowAmt > 0.001) {
    float amt = uFlowAmt * smoothstep(0.08, 0.55, dPix) * smoothstep(0.05, 0.35, fl.z);
    if (amt > 0.001) {
      float fs = flowStrokes(p, uWidth * 0.55, max(uSpacing * 1.3, 3.0), pxu);
      ink = 1.0 - (1.0 - ink) * (1.0 - fs * amt);
    }
  }

  // --- contours ---
  float cont = contourInk(p) * uContour * mix(1.0, fadePix, 0.85);
  ink = 1.0 - (1.0 - ink) * (1.0 - clamp(cont, 0.0, 1.0));

  // --- eraser ---
  float m = uHasMask == 1 ? texture(uMask, uv).r : 0.0;

  // --- paper ---
  float grain = paperGrain(p, pxu);
  float mottle = fbm(p * 0.004 + 5.0) - 0.5;
  vec3 paper = uPaperTex == 1 ? tonedPaper(p, pxu) : uPaper * (1.0 + (grain - 0.5) * 0.06 + mottle * 0.035);
  vec2 ec = abs(uv - 0.5) * 2.0;
  float edge = smoothstep(0.55, 1.0, max(ec.x, ec.y));

  vec3 col;
  if (uMedium == 0) {
    float soft = uSoft;
    float tooth = smoothstep(0.3, 0.72, grain);
    float fill = mix(0.2, 0.85, soft);
    float k = (1.0 - pow(1.0 - ink, 1.0 + 1.4 * dPix)) * (1.0 - m * 0.93);
    float dep = k * mix(0.25 + 0.75 * tooth, 1.0, clamp(k * fill * 1.3, 0.0, 1.0));
    float maxDark = mix(0.6, 0.97, soft);
    float smudge = uSmudge * pow(dPix, 1.5) * mix(0.12, 0.42, soft) * (0.65 + 0.35 * tooth) * (1.0 - m * 0.85);
    float tot = clamp(dep * maxDark + smudge * (1.0 - dep * maxDark), 0.0, 1.0);
    // differs from the legacy app: the pencil's colour comes from inkOn() in style.js
    col = mix(paper, uInk, tot);
  } else {
    float plate = uPlate * (0.025 + 0.11 * dPix) * (0.55 + 0.9 * fbm(p * 0.015 + uSeed)) * (1.0 - m * 0.85);
    plate += uPlate * 0.05 * edge * fbm(p * 0.01 - uSeed);
    col = mix(paper, paper * vec3(0.78, 0.74, 0.68), clamp(plate, 0.0, 1.0));
    float sp = uSpeckle > 0.0 ? speckles(p, pxu, max(edge, 1.0 - fadePix)) * uSpeckle : 0.0;
    float k = max(ink, sp) * (1.0 - m * 0.97);
    col = mix(col, uInk, k * 0.96);
  }
  // break up banding
  col += (hash12(floor(uv * uSize) + uSeed) - 0.5) / 255.0;
  o = vec4(clamp(col, 0.0, 1.0), 1.0);
}`
