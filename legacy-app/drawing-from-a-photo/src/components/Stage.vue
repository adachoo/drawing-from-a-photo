<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ImageUp, LoaderCircle } from 'lucide-vue-next'
import { Renderer } from '@/engine/renderer'
import { openFile, studio } from '@/state/studio'

const emit = defineEmits<{ ready: [r: Renderer] }>()

const wrap = ref<HTMLDivElement>()
const canvas = ref<HTMLCanvasElement>()
const box = ref({ w: 0, h: 0 })
const fatal = ref<string | null>(null)
const dragOver = ref(false)
const cursor = ref<{ x: number; y: number } | null>(null)
let renderer: Renderer | null = null
let ro: ResizeObserver | null = null

const s = studio.settings
const img = studio.image

// ---- layout: fit the image into the stage ------------------------------------
// leave room for the floating toolbar at the bottom
const PAD = { x: 40, top: 32, bottom: 84 }
const fit = computed(() => {
  const im = img.value
  if (!im || !box.value.w) return null
  const small = box.value.w < 640
  const px = small ? 16 : PAD.x
  const aw = Math.max(1, box.value.w - px * 2)
  const ah = Math.max(1, box.value.h - (small ? 16 : PAD.top) - PAD.bottom)
  const k = Math.min(aw / im.width, ah / im.height)
  const w = Math.round(im.width * k)
  const h = Math.round(im.height * k)
  return { w, h, x: Math.round((box.value.w - w) / 2), y: Math.round((small ? 16 : PAD.top) + (ah - h) / 2) }
})

// ---- rendering ---------------------------------------------------------------
let raf = 0
let idleTimer = 0
let lastChange = 0
let fullMs = 0
let draftScale = 1

function pixelSize(scale: number) {
  const f = fit.value!
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  let w = f.w * dpr
  let h = f.h * dpr
  const cap = Math.min(renderer!.maxSize, 4096) / Math.max(w, h)
  const k = Math.min(1, cap) * scale
  w = Math.max(1, Math.round(w * k))
  h = Math.max(1, Math.round(h * k))
  return { w, h }
}

function draw(scale: number) {
  if (!renderer || !renderer.ready || !fit.value || !canvas.value) return
  const { w, h } = pixelSize(scale)
  if (canvas.value.width !== w || canvas.value.height !== h) {
    canvas.value.width = w
    canvas.value.height = h
  }
  const t0 = performance.now()
  renderer.render(s)
  if (scale === 1) {
    renderer.gl.finish()
    fullMs = performance.now() - t0
    // budget ~28ms for interactive frames
    draftScale = fullMs > 28 ? Math.max(0.4, Math.sqrt(28 / fullMs)) : 1
  }
}

/** interactive = a slider is moving / eraser is drawing: allow a faster draft. */
function schedule(interactive = true) {
  const now = performance.now()
  const rapid = interactive && now - lastChange < 160
  lastChange = now
  cancelAnimationFrame(raf)
  raf = requestAnimationFrame(() => draw(rapid ? draftScale : 1))
  clearTimeout(idleTimer)
  if (rapid && draftScale < 1) idleTimer = window.setTimeout(() => draw(1), 170)
}

watch(s, () => schedule(true), { deep: true })
watch(fit, () => schedule(false))
watch(studio.maskVersion, () => {
  if (!renderer) return
  renderer.setMask(studio.eraser.strokes.value.length || studio.eraser.drawing ? studio.eraser.canvas : null)
  schedule(true)
})
watch(img, (im) => {
  if (!renderer || !im) return
  renderer.setImage(im.analysis, im.aw, im.ah)
  renderer.setMask(null)
  draw(1)
})

onMounted(() => {
  try {
    renderer = new Renderer(canvas.value!)
    emit('ready', renderer)
  } catch (e) {
    fatal.value = (e as Error).message
  }
  ro = new ResizeObserver(([e]) => {
    box.value = { w: e.contentRect.width, h: e.contentRect.height }
  })
  ro.observe(wrap.value!)
  if (renderer && img.value) {
    renderer.setImage(img.value.analysis, img.value.aw, img.value.ah)
    schedule(false)
  }
  canvas.value!.addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault()
    fatal.value = 'The graphics context was lost. Reload the page to continue.'
  })
})
onBeforeUnmount(() => {
  ro?.disconnect()
  cancelAnimationFrame(raf)
  clearTimeout(idleTimer)
})

// ---- eraser ------------------------------------------------------------------
const erasing = computed(() => studio.tool.value === 'eraser' && !studio.comparing.value)
const unitsPerCss = computed(() => (img.value && fit.value ? img.value.aw / fit.value.w : 1))
const brushCss = computed(() => studio.brush.value / unitsPerCss.value)

function toUnits(e: PointerEvent) {
  const r = canvas.value!.getBoundingClientRect()
  const k = unitsPerCss.value
  return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k }
}

function onDown(e: PointerEvent) {
  if (!erasing.value || e.button !== 0) return
  try {
    ;(e.target as Element).setPointerCapture(e.pointerId)
  } catch {}
  const p = toUnits(e)
  studio.eraser.begin(p.x, p.y, studio.brush.value)
  studio.maskVersion.value++
}
function onMove(e: PointerEvent) {
  const r = canvas.value!.getBoundingClientRect()
  cursor.value = { x: e.clientX - r.left, y: e.clientY - r.top }
  if (!studio.eraser.drawing) return
  const co = e.getCoalescedEvents?.()
  const evs = co && co.length ? co : [e]
  for (const ce of evs) {
    const p = toUnits(ce)
    studio.eraser.move(p.x, p.y)
  }
  studio.maskVersion.value++
}
function onUp() {
  if (!studio.eraser.drawing) return
  studio.eraser.end()
  studio.maskVersion.value++
  window.setTimeout(() => draw(1), 0)
}

// ---- drag & drop -------------------------------------------------------------
function onDrop(e: DragEvent) {
  dragOver.value = false
  const f = e.dataTransfer?.files?.[0]
  if (f) openFile(f)
}
</script>

<template>
  <div
    ref="wrap"
    class="relative h-full w-full overflow-hidden bg-stage"
    @dragover.prevent="dragOver = true"
    @dragleave.self="dragOver = false"
    @drop.prevent="onDrop"
  >
    <div
      v-show="fit"
      class="absolute shadow-[0_1px_2px_rgba(0,0,0,0.08),0_12px_40px_-12px_rgba(0,0,0,0.25)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.5),0_18px_50px_-10px_rgba(0,0,0,0.7)]"
      :style="fit ? { left: fit.x + 'px', top: fit.y + 'px', width: fit.w + 'px', height: fit.h + 'px' } : {}"
    >
      <canvas
        ref="canvas"
        class="block h-full w-full touch-none"
        :class="erasing ? 'cursor-none' : 'cursor-default'"
        @pointerdown="onDown"
        @pointermove="onMove"
        @pointerup="onUp"
        @pointercancel="onUp"
        @pointerleave="cursor = null"
      />
      <img
        v-if="img"
        :src="img.url"
        alt="Original photo"
        draggable="false"
        class="pointer-events-none absolute inset-0 h-full w-full object-fill transition-opacity duration-200 ease-out"
        :class="studio.comparing.value ? 'opacity-100' : 'opacity-0'"
      >
      <div
        v-if="erasing && cursor"
        class="pointer-events-none absolute rounded-full border border-white mix-blend-difference"
        :style="{
          width: brushCss + 'px',
          height: brushCss + 'px',
          left: cursor.x - brushCss / 2 + 'px',
          top: cursor.y - brushCss / 2 + 'px',
        }"
      />
      <div
        class="pointer-events-none absolute top-3 left-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium tracking-wide text-white backdrop-blur-sm transition-opacity duration-200"
        :class="studio.comparing.value ? 'opacity-100' : 'opacity-0'"
      >
        Original
      </div>
    </div>

    <div v-if="studio.loading.value" class="absolute inset-0 grid place-items-center">
      <LoaderCircle class="size-6 animate-spin text-muted-foreground" />
    </div>

    <div
      v-if="dragOver"
      class="pointer-events-none absolute inset-3 grid place-items-center rounded-2xl border-2 border-dashed border-foreground/30 bg-background/70 backdrop-blur-sm"
    >
      <div class="flex flex-col items-center gap-2 text-sm text-muted-foreground">
        <ImageUp class="size-6" />
        Drop to draw this photo
      </div>
    </div>

    <div v-if="fatal" class="absolute inset-0 grid place-items-center p-8 text-center">
      <div class="max-w-sm text-sm text-muted-foreground">
        <p class="mb-1 font-medium text-foreground">Can't start the drawing engine</p>
        {{ fatal }}
      </div>
    </div>
  </div>
</template>
