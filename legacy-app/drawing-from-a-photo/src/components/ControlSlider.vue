<script setup lang="ts">
import { computed } from 'vue'
import { Slider } from '@/components/ui/slider'

const props = withDefaults(
  defineProps<{
    label: string
    min?: number
    max?: number
    step?: number
    format?: (v: number) => string
    hint?: string
  }>(),
  { min: 0, max: 1, step: 0.01 },
)
const model = defineModel<number>({ required: true })
const arr = computed({
  get: () => [model.value],
  set: (v: number[] | undefined) => {
    if (v && v.length) model.value = v[0]
  },
})
const shown = computed(() => (props.format ? props.format(model.value) : Math.round(((model.value - props.min) / (props.max - props.min)) * 100).toString()))
</script>

<template>
  <div class="grid gap-2" :title="hint">
    <div class="flex items-baseline justify-between">
      <span class="text-[13px] text-foreground/90">{{ label }}</span>
      <span class="tabular text-[12px] text-muted-foreground">{{ shown }}</span>
    </div>
    <Slider v-model="arr" :min="min" :max="max" :step="step" :aria-label="label" />
    <slot />
  </div>
</template>
