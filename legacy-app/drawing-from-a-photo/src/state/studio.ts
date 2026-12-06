import { reactive, ref, shallowRef } from 'vue'
import { DEFAULTS, PRESETS, decodeSettings, encodeSettings, type Settings } from './settings'
import { createEraser } from './eraser'
import { loadImage, loadImageUrl, type LoadedImage } from '@/engine/image'

export type Tool = 'view' | 'eraser'

const initial = decodeSettings(location.hash)

/** Single app-wide store. */
export const studio = {
  settings: reactive<Settings>({ ...DEFAULTS, ...(initial?.settings ?? {}) }),
  image: shallowRef<LoadedImage | null>(null),
  presetId: ref<string | null>(initial?.presetId ?? PRESETS[0].id),
  loading: ref(false),
  error: ref<string | null>(null),
  tool: ref<Tool>('view'),
  brush: ref(70),
  comparing: ref(false),
  eraser: createEraser(),
  toast: ref<{ text: string; id: number } | null>(null),
  /** bumped whenever the eraser mask pixels change */
  maskVersion: ref(0),
}

let toastTimer = 0
export function toast(text: string) {
  studio.toast.value = { text, id: Date.now() }
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => (studio.toast.value = null), 2800)
}

async function useImage(load: () => Promise<LoadedImage>, presetId: string | null) {
  studio.loading.value = true
  studio.error.value = null
  try {
    const img = await load()
    const old = studio.image.value
    studio.presetId.value = presetId
    studio.eraser.setup({ w: img.aw, h: img.ah })
    studio.image.value = img
    studio.maskVersion.value++
    studio.comparing.value = false
    if (old) {
      old.analysis.close()
      URL.revokeObjectURL(old.url)
    }
  } catch (e) {
    studio.error.value = (e as Error).message || 'Could not open that image.'
    toast(studio.error.value)
  } finally {
    studio.loading.value = false
  }
}

export function choosePreset(id: string) {
  const p = PRESETS.find((x) => x.id === id) ?? PRESETS[0]
  return useImage(() => loadImageUrl(p.src, p.name.toLowerCase()), p.id)
}

export function openFile(file: File) {
  const name = file.name.replace(/\.[^.]+$/, '') || 'photo'
  return useImage(() => loadImage(file, name), null)
}

export function shareUrl() {
  return `${location.origin}${location.pathname}#${encodeSettings(studio.settings, studio.presetId.value)}`
}

export function syncHash() {
  history.replaceState(null, '', `#${encodeSettings(studio.settings, studio.presetId.value)}`)
}
