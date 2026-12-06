<script setup lang="ts">
import type { SliderRootEmits, SliderRootProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import { reactiveOmit } from '@vueuse/core'
import { SliderRange, SliderRoot, SliderThumb, SliderTrack, useForwardPropsEmits } from 'reka-ui'
import { cn } from '@/lib/utils'

const props = defineProps<SliderRootProps & { class?: HTMLAttributes['class'] }>()
const emits = defineEmits<SliderRootEmits>()
const delegated = reactiveOmit(props, 'class')
const forwarded = useForwardPropsEmits(delegated, emits)
</script>

<template>
  <SliderRoot
    v-slot="{ modelValue }"
    data-slot="slider"
    :class="cn('relative flex w-full touch-none items-center select-none data-[disabled]:opacity-40 h-5', props.class)"
    v-bind="forwarded"
  >
    <SliderTrack class="bg-muted relative grow overflow-hidden rounded-full h-1 w-full">
      <SliderRange class="bg-foreground/70 absolute h-full" />
    </SliderTrack>
    <SliderThumb
      v-for="(_, key) in modelValue"
      :key="key"
      class="bg-background border-foreground/60 block size-3.5 shrink-0 rounded-full border shadow-sm transition-[box-shadow,transform] hover:ring-4 hover:ring-ring/20 focus-visible:ring-4 focus-visible:ring-ring/40 focus-visible:outline-hidden active:scale-110"
    />
  </SliderRoot>
</template>
