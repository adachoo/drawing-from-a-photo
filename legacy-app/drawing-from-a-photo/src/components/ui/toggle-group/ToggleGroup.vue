<script setup lang="ts">
import type { ToggleGroupRootEmits, ToggleGroupRootProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import { reactiveOmit } from '@vueuse/core'
import { ToggleGroupRoot, useForwardPropsEmits } from 'reka-ui'
import { cn } from '@/lib/utils'

const props = defineProps<ToggleGroupRootProps & { class?: HTMLAttributes['class'] }>()
const emits = defineEmits<ToggleGroupRootEmits>()
const delegated = reactiveOmit(props, 'class')
const forwarded = useForwardPropsEmits(delegated, emits)
</script>

<template>
  <ToggleGroupRoot
    data-slot="toggle-group"
    v-bind="forwarded"
    :class="cn('bg-muted inline-flex w-full items-center rounded-lg p-0.5 gap-0.5', props.class)"
  >
    <slot />
  </ToggleGroupRoot>
</template>
