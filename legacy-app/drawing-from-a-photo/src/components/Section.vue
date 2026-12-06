<script setup lang="ts">
defineProps<{ title: string }>()
</script>

<template>
  <section class="grid gap-3.5 px-5 py-4">
    <h2 class="text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">{{ title }}</h2>
    <slot />
  </section>
</template>
