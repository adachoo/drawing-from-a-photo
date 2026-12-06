<script setup lang="ts">
import { computed, ref } from 'vue'
import { Pencil, PenTool, Plus, RefreshCw, RotateCcw } from 'lucide-vue-next'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import ControlSlider from './ControlSlider.vue'
import Section from './Section.vue'
import { DEFAULTS, PAPERS, PENCILS, PRESETS, STYLES, type Medium, type PaperId, type StyleId } from '@/state/settings'
import { choosePreset, openFile, studio } from '@/state/studio'

const s = studio.settings
const fileInput = ref<HTMLInputElement>()

const preset = computed(() => PRESETS.find((p) => p.id === studio.presetId.value) ?? null)
const ownThumb = computed(() => (studio.presetId.value === null ? studio.image.value?.url : null))

function onFile(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (f) openFile(f)
  ;(e.target as HTMLInputElement).value = ''
}

const medium = computed({
  get: () => s.medium,
  set: (v: Medium | undefined) => v && (s.medium = v),
})
const style = computed({
  get: () => s.style,
  set: (v: StyleId | undefined) => v && (s.style = v),
})
const paper = computed({
  get: () => s.paper,
  set: (v: PaperId | undefined) => v && (s.paper = v),
})

const pct = (v: number) => `${Math.round(v * 100)}`
const signed = (v: number) => (v > 0 ? `+${Math.round(v * 100)}` : `${Math.round(v * 100)}`)

function reset() {
  Object.assign(s, { ...DEFAULTS, seed: s.seed })
}
function reseed() {
  s.seed = Math.floor(Math.random() * 9999)
}

const rgb = (c: [number, number, number]) => `rgb(${c.map((x) => Math.round(x * 255)).join(',')})`
</script>

<template>
  <div class="flex flex-col pb-4">
    <Section title="Photo">
      <div class="grid grid-cols-4 gap-1.5">
        <button
          v-for="p in PRESETS"
          :key="p.id"
          type="button"
          :title="p.name"
          :aria-label="`Use sample photo: ${p.name}`"
          :aria-pressed="studio.presetId.value === p.id"
          class="relative aspect-square overflow-hidden rounded-md ring-offset-2 ring-offset-background transition-[box-shadow,opacity] outline-none focus-visible:ring-2 focus-visible:ring-ring"
          :class="studio.presetId.value === p.id ? 'ring-2 ring-foreground/80' : 'opacity-75 hover:opacity-100'"
          @click="choosePreset(p.id)"
        >
          <img :src="p.thumb" alt="" class="h-full w-full object-cover" draggable="false">
        </button>
        <button
          type="button"
          class="relative grid aspect-square place-items-center overflow-hidden rounded-md border border-dashed border-foreground/25 text-muted-foreground ring-offset-2 ring-offset-background transition-colors outline-none hover:border-foreground/50 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          :class="ownThumb ? 'border-solid ring-2 ring-foreground/80' : ''"
          title="Upload your own photo (or drop / paste it anywhere)"
          aria-label="Upload your own photo"
          @click="fileInput?.click()"
        >
          <img v-if="ownThumb" :src="ownThumb" alt="" class="absolute inset-0 h-full w-full object-cover">
          <Plus v-else class="size-4" />
        </button>
        <input ref="fileInput" type="file" accept="image/*" class="hidden" @change="onFile">
      </div>
      <p class="-mt-1 text-[11px] leading-snug text-muted-foreground">
        <template v-if="preset">
          Sample photo: {{ preset.name }}.
        </template>
        <template v-else-if="studio.image.value">
          {{ studio.image.value.name }} · {{ studio.image.value.width }}×{{ studio.image.value.height }}
        </template>
        Your photos never leave this computer.
      </p>
    </Section>

    <Separator />

    <Section title="Tool">
      <ToggleGroup v-model="medium" type="single" aria-label="Drawing tool">
        <ToggleGroupItem value="pencil" aria-label="Pencil"><Pencil />Pencil</ToggleGroupItem>
        <ToggleGroupItem value="ink" aria-label="Ink pen"><PenTool />Ink pen</ToggleGroupItem>
      </ToggleGroup>
      <ControlSlider
        v-if="s.medium === 'pencil'"
        v-model="s.hardness"
        label="Pencil hardness"
        :min="0"
        :max="8"
        :step="1"
        :format="(v) => PENCILS[v]"
      >
        <div class="-mt-0.5 flex justify-between px-px text-[10px] text-muted-foreground/80 tabular">
          <span>4H · hard</span><span>HB</span><span>soft · 8B</span>
        </div>
      </ControlSlider>
    </Section>

    <Separator />

    <Section title="Style">
      <ToggleGroup v-model="style" type="single" class="grid grid-cols-2 gap-1 bg-transparent p-0" aria-label="Drawing style">
        <ToggleGroupItem
          v-for="st in STYLES"
          :key="st.id"
          :value="st.id"
          class="h-auto flex-col items-start gap-0.5 rounded-md border border-transparent px-2.5 py-2 text-left data-[state=off]:bg-muted/60 data-[state=on]:border-foreground/15"
        >
          <span class="text-[13px] font-medium">{{ st.name }}</span>
          <span class="text-[11px] leading-tight font-normal text-muted-foreground">{{ st.hint }}</span>
        </ToggleGroupItem>
      </ToggleGroup>
    </Section>

    <Separator />

    <Section title="Lines">
      <ControlSlider v-model="s.thickness" label="Thickness" :format="pct" />
      <ControlSlider v-model="s.density" label="Density" :format="pct" />
      <ControlSlider v-model="s.looseness" label="Looseness" :format="pct" hint="How freely the hand moves" />
      <ControlSlider v-model="s.detail" label="Outlines" :format="pct" hint="How many contour lines are drawn" />
    </Section>

    <Separator />

    <Section title="Light">
      <ControlSlider v-model="s.light" label="Brightness" :min="-0.4" :max="0.4" :format="signed" />
      <ControlSlider v-model="s.contrast" label="Contrast" :min="0.5" :max="2" :format="(v) => v.toFixed(2)" />
      <ControlSlider v-model="s.fade" label="Background fade" :format="pct" hint="Let the drawing dissolve into blank paper" />
    </Section>

    <Separator />

    <Section title="Paper">
      <ToggleGroup v-model="paper" type="single" class="justify-start gap-2 bg-transparent p-0" aria-label="Paper">
        <ToggleGroupItem
          v-for="p in PAPERS"
          :key="p.id"
          :value="p.id"
          :aria-label="p.name"
          :title="p.name"
          class="size-8 flex-none rounded-full border border-black/10 p-0 ring-offset-2 ring-offset-background data-[state=on]:ring-2 data-[state=on]:ring-foreground/70 dark:border-white/15"
          :style="{ background: p.swatch ? `${rgb(p.color)} url(${p.swatch}) center / 200% repeat` : rgb(p.color) }"
        />
      </ToggleGroup>
    </Section>

    <Separator />

    <div class="flex gap-2 px-5 pt-4">
      <Button variant="secondary" size="sm" class="flex-1" title="Same settings, a new hand" @click="reseed">
        <RefreshCw />New strokes
      </Button>
      <Button variant="ghost" size="sm" class="flex-1" @click="reset"><RotateCcw />Reset</Button>
    </div>
  </div>
</template>
