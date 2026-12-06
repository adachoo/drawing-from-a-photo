<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Download, Link2, Link2Off } from 'lucide-vue-next'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import type { Renderer } from '@/engine/renderer'
import { download, pixelsToPng } from '@/engine/image'
import { studio, toast } from '@/state/studio'

const props = defineProps<{ renderer: Renderer | null }>()
const open = defineModel<boolean>('open', { required: true })

const mode = ref<'original' | 'custom'>('original')
const w = ref(2048)
const h = ref(2048)
const locked = ref(true)
const busy = ref(false)
const progress = ref(0)

const img = studio.image
const aspect = computed(() => (img.value ? img.value.width / img.value.height : 1))
const maxSize = computed(() => Math.min(props.renderer?.maxSize ?? 8192, 12000))

watch(open, (o) => {
  if (o && img.value) {
    const long = Math.min(4096, Math.max(img.value.width, img.value.height))
    setLong(long)
  }
})

function setLong(long: number) {
  if (aspect.value >= 1) {
    w.value = long
    h.value = Math.max(1, Math.round(long / aspect.value))
  } else {
    h.value = long
    w.value = Math.max(1, Math.round(long * aspect.value))
  }
}
function onW(v: string | number | undefined) {
  const n = Math.max(1, Math.round(Number(v) || 1))
  w.value = n
  if (locked.value) h.value = Math.max(1, Math.round(n / aspect.value))
}
function onH(v: string | number | undefined) {
  const n = Math.max(1, Math.round(Number(v) || 1))
  h.value = n
  if (locked.value) w.value = Math.max(1, Math.round(n * aspect.value))
}

const out = computed(() => {
  if (!img.value) return { w: 0, h: 0 }
  return mode.value === 'original' ? { w: img.value.width, h: img.value.height } : { w: w.value, h: h.value }
})
const tooBig = computed(() => out.value.w > maxSize.value || out.value.h > maxSize.value || out.value.w * out.value.h > 100e6)
const megapixels = computed(() => ((out.value.w * out.value.h) / 1e6).toFixed(1))

const modeModel = computed({
  get: () => mode.value,
  set: (v: 'original' | 'custom' | undefined) => v && (mode.value = v),
})

async function run() {
  if (!props.renderer || !img.value || tooBig.value) return
  busy.value = true
  progress.value = 0
  try {
    const { w: W, h: H } = out.value
    const px = await props.renderer.renderPixels(studio.settings, W, H, (p) => (progress.value = p))
    const blob = await pixelsToPng(px, W, H)
    download(blob, `${img.value.name}-drawing-${W}x${H}.png`)
    open.value = false
    toast(`Exported ${W} × ${H} PNG`)
  } catch (e) {
    toast(`Export failed: ${(e as Error).message}`)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="sm:max-w-[400px]" @interact-outside="busy && $event.preventDefault()">
      <div class="grid gap-1">
        <DialogTitle class="text-base font-semibold">Export PNG</DialogTitle>
        <DialogDescription class="text-[13px] text-muted-foreground">
          Rendered fresh at full resolution. It will match the preview stroke for stroke.
        </DialogDescription>
      </div>

      <ToggleGroup v-model="modeModel" type="single">
        <ToggleGroupItem value="original">Original size</ToggleGroupItem>
        <ToggleGroupItem value="custom">Custom size</ToggleGroupItem>
      </ToggleGroup>

      <div v-if="mode === 'original'" class="rounded-lg bg-muted/60 px-3.5 py-3 text-sm">
        <span class="tabular font-medium">{{ img?.width }} × {{ img?.height }}</span>
        <span class="text-muted-foreground"> px, same as your photo</span>
      </div>

      <div v-else class="grid gap-3">
        <div class="flex items-end gap-2">
          <label class="grid flex-1 gap-1.5 text-[12px] text-muted-foreground">
            Width
            <Input :model-value="w" type="number" min="1" :max="maxSize" @update:model-value="onW" />
          </label>
          <Button
            variant="ghost"
            size="icon"
            class="mb-0.5 shrink-0"
            :aria-pressed="locked"
            :title="locked ? 'Proportions locked' : 'Proportions unlocked'"
            @click="locked = !locked"
          >
            <Link2 v-if="locked" /><Link2Off v-else />
          </Button>
          <label class="grid flex-1 gap-1.5 text-[12px] text-muted-foreground">
            Height
            <Input :model-value="h" type="number" min="1" :max="maxSize" @update:model-value="onH" />
          </label>
        </div>
        <div class="flex flex-wrap gap-1.5">
          <Button v-for="n in [1080, 2048, 4096, 8192]" :key="n" variant="outline" size="sm" class="h-7 px-2.5 text-[12px]" @click="locked = true; setLong(n)">
            {{ n === 1080 ? '1080' : n / 1024 + 'K' }}
          </Button>
        </div>
      </div>

      <p v-if="tooBig" class="text-[12px] text-destructive">
        That's larger than this GPU can render ({{ maxSize }} px max per side, 100 MP total).
      </p>

      <div class="flex items-center justify-between gap-3 pt-1">
        <span class="tabular text-[12px] text-muted-foreground">{{ out.w }} × {{ out.h }} · {{ megapixels }} MP</span>
        <Button :disabled="busy || tooBig || !img" class="min-w-32" @click="run">
          <template v-if="busy">Rendering {{ Math.round(progress * 100) }}%</template>
          <template v-else><Download />Export PNG</template>
        </Button>
      </div>
    </DialogContent>
  </Dialog>
</template>
