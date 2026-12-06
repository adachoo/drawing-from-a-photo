<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { Columns2, Dices, Download, Eraser, Link, Moon, MousePointer2, Redo2, Sun, Trash2, Undo2 } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { Separator } from '@/components/ui/separator'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import Stage from '@/components/Stage.vue'
import ControlPanel from '@/components/ControlPanel.vue'
import ExportDialog from '@/components/ExportDialog.vue'
import type { Renderer } from '@/engine/renderer'
import { PRESETS, decodeSettings, randomSettings } from '@/state/settings'
import { choosePreset, openFile, shareUrl, studio, syncHash, toast } from '@/state/studio'

const renderer = shallowRef<Renderer | null>(null)
const exportOpen = ref(false)
const dark = ref(document.documentElement.classList.contains('dark'))
const eraser = studio.eraser
const mac = /Mac|iPhone|iPad/.test(navigator.platform)
const mod = mac ? '⌘' : 'Ctrl+'

choosePreset(studio.presetId.value ?? PRESETS[0].id)

// keep the address bar in sync, so a reload keeps the look
let hashTimer = 0
watch([studio.settings, studio.presetId], () => {
  clearTimeout(hashTimer)
  hashTimer = window.setTimeout(syncHash, 400)
}, { deep: true })

function toggleTheme() {
  dark.value = !dark.value
  document.documentElement.classList.toggle('dark', dark.value)
  try {
    localStorage.setItem('dfap-theme', dark.value ? 'dark' : 'light')
  } catch {}
}

function surprise() {
  Object.assign(studio.settings, randomSettings(studio.settings))
}

async function share() {
  const url = shareUrl()
  try {
    await navigator.clipboard.writeText(url)
    toast(studio.presetId.value ? 'Link copied. It opens this exact drawing.' : 'Link copied. It carries the settings, but your photo stays on your computer.')
  } catch {
    window.prompt('Copy this link', url)
  }
}

function undo() {
  if (eraser.undo()) studio.maskVersion.value++
}
function redo() {
  if (eraser.redo()) studio.maskVersion.value++
}
function clearErase() {
  eraser.clearAll()
  studio.maskVersion.value++
}
const brushArr = computed(() => [studio.brush.value])

function onKey(e: KeyboardEvent) {
  const t = e.target as HTMLElement
  if (t.closest('input, textarea, [contenteditable="true"]') || exportOpen.value) return
  const k = e.key.toLowerCase()
  const cmd = e.metaKey || e.ctrlKey
  if (cmd && k === 'z') {
    e.preventDefault()
    e.shiftKey ? redo() : undo()
  } else if (cmd && k === 'y') {
    e.preventDefault()
    redo()
  } else if (cmd) {
    return
  } else if (k === 'e') {
    studio.tool.value = studio.tool.value === 'eraser' ? 'view' : 'eraser'
  } else if (k === 'v' || k === 'escape') {
    studio.tool.value = 'view'
  } else if (k === 'c' || k === '\\') {
    studio.comparing.value = !studio.comparing.value
  } else if (k === '[') {
    studio.brush.value = Math.max(10, Math.round(studio.brush.value / 1.2))
  } else if (k === ']') {
    studio.brush.value = Math.min(400, Math.round(studio.brush.value * 1.2))
  }
}

function onPaste(e: ClipboardEvent) {
  const f = [...(e.clipboardData?.files ?? [])].find((x) => x.type.startsWith('image/'))
  if (f) openFile(f)
}

function onHash() {
  // a pasted share link in the same tab
  const d = decodeSettings(location.hash)
  if (!d) return
  Object.assign(studio.settings, d.settings)
  if (d.presetId && d.presetId !== studio.presetId.value) choosePreset(d.presetId)
}

onMounted(() => {
  window.addEventListener('keydown', onKey)
  window.addEventListener('paste', onPaste)
  window.addEventListener('hashchange', onHash)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  window.removeEventListener('paste', onPaste)
  window.removeEventListener('hashchange', onHash)
})
</script>

<template>
  <TooltipProvider :delay-duration="350">
    <div class="flex h-full flex-col">
      <!-- top bar -->
      <header class="flex h-12 shrink-0 items-center gap-2 border-b px-3 sm:px-4">
        <div class="flex min-w-0 items-center gap-2.5">
          <svg viewBox="0 0 32 32" class="size-6 shrink-0" aria-hidden="true">
            <rect width="32" height="32" rx="7" class="fill-foreground" />
            <path d="M7 24 L25 8 M7 19 L20 8 M12 24 L25 13 M7 14 L14 8" class="stroke-background" stroke-width="1.6" stroke-linecap="round" />
          </svg>
          <h1 class="truncate text-[14px] font-semibold tracking-tight">Drawing from a Photo</h1>
        </div>
        <div class="ml-auto flex items-center gap-1">
          <Tooltip>
            <TooltipTrigger as-child>
              <Button variant="ghost" size="sm" @click="surprise"><Dices /><span class="hidden sm:inline">Surprise me</span></Button>
            </TooltipTrigger>
            <TooltipContent>A combination you might not have tried</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger as-child>
              <Button variant="ghost" size="sm" @click="share"><Link /><span class="hidden sm:inline">Share</span></Button>
            </TooltipTrigger>
            <TooltipContent>Copy a link that opens these settings</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger as-child>
              <Button variant="ghost" size="icon-sm" :aria-label="dark ? 'Light theme' : 'Dark theme'" @click="toggleTheme">
                <Sun v-if="dark" /><Moon v-else />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{{ dark ? 'Light theme' : 'Dark theme' }}</TooltipContent>
          </Tooltip>
          <Separator orientation="vertical" class="mx-1 !h-5" />
          <Button size="sm" :disabled="!studio.image.value" @click="exportOpen = true"><Download />Export</Button>
        </div>
      </header>

      <div class="flex min-h-0 flex-1 flex-col md:flex-row">
        <!-- stage -->
        <main class="relative min-h-[55vh] flex-1 md:min-h-0">
          <Stage @ready="renderer = $event" />

          <!-- floating toolbar -->
          <div class="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center px-4">
            <div class="pointer-events-auto flex items-center gap-0.5 rounded-xl border bg-popover/90 p-1 shadow-lg backdrop-blur-md">
              <Tooltip>
                <TooltipTrigger as-child>
                  <Button :variant="studio.tool.value === 'view' ? 'secondary' : 'ghost'" size="icon-sm" aria-label="Look" @click="studio.tool.value = 'view'">
                    <MousePointer2 />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Look <kbd class="ml-1 opacity-60">V</kbd></TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger as-child>
                  <Button :variant="studio.tool.value === 'eraser' ? 'secondary' : 'ghost'" size="icon-sm" aria-label="Eraser" @click="studio.tool.value = 'eraser'">
                    <Eraser />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Eraser: paint to lift strokes off the paper <kbd class="ml-1 opacity-60">E</kbd></TooltipContent>
              </Tooltip>

              <div
                class="overflow-hidden transition-[width,opacity] duration-200 ease-out"
                :class="studio.tool.value === 'eraser' ? 'w-36 opacity-100' : 'w-0 opacity-0'"
                :inert="studio.tool.value !== 'eraser'"
              >
                <div>
                  <div class="flex w-36 items-center gap-2 px-2.5" title="Eraser size  [ ]">
                    <span class="size-1.5 shrink-0 rounded-full bg-foreground/60" />
                    <Slider
                      :model-value="brushArr"
                      :min="10"
                      :max="400"
                      :step="1"
                      aria-label="Eraser size"
                      @update:model-value="(v) => v && (studio.brush.value = v[0])"
                    />
                    <span class="size-3 shrink-0 rounded-full bg-foreground/60" />
                  </div>
                </div>
              </div>

              <Separator orientation="vertical" class="mx-1 !h-5" />
              <Tooltip>
                <TooltipTrigger as-child>
                  <Button variant="ghost" size="icon-sm" aria-label="Undo erase" :disabled="!eraser.past.value.length" @click="undo"><Undo2 /></Button>
                </TooltipTrigger>
                <TooltipContent>Undo erase <kbd class="ml-1 opacity-60">{{ mod }}Z</kbd></TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger as-child>
                  <Button variant="ghost" size="icon-sm" aria-label="Redo erase" :disabled="!eraser.future.value.length" @click="redo"><Redo2 /></Button>
                </TooltipTrigger>
                <TooltipContent>Redo <kbd class="ml-1 opacity-60">{{ mac ? '⇧⌘Z' : 'Ctrl+Y' }}</kbd></TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger as-child>
                  <Button variant="ghost" size="icon-sm" aria-label="Restore all erased strokes" :disabled="!eraser.strokes.value.length" @click="clearErase"><Trash2 /></Button>
                </TooltipTrigger>
                <TooltipContent>Restore everything erased</TooltipContent>
              </Tooltip>
              <Separator orientation="vertical" class="mx-1 !h-5" />
              <Tooltip>
                <TooltipTrigger as-child>
                  <Button
                    :variant="studio.comparing.value ? 'secondary' : 'ghost'"
                    size="sm"
                    :aria-pressed="studio.comparing.value"
                    @click="studio.comparing.value = !studio.comparing.value"
                  >
                    <Columns2 />Compare
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Show the original photo <kbd class="ml-1 opacity-60">C</kbd></TooltipContent>
              </Tooltip>
            </div>
          </div>

          <!-- toast -->
          <Transition
            enter-from-class="opacity-0 -translate-y-1"
            leave-to-class="opacity-0"
            enter-active-class="transition duration-200"
            leave-active-class="transition duration-300"
          >
            <div
              v-if="studio.toast.value"
              :key="studio.toast.value.id"
              role="status"
              class="absolute top-4 left-1/2 max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-lg bg-primary px-3.5 py-2 text-[13px] text-primary-foreground shadow-lg"
            >
              {{ studio.toast.value.text }}
            </div>
          </Transition>
        </main>

        <!-- controls -->
        <aside class="shrink-0 overflow-y-auto border-t bg-card md:w-[300px] md:border-t-0 md:border-l">
          <ControlPanel />
        </aside>
      </div>
    </div>

    <ExportDialog v-model:open="exportOpen" :renderer="renderer" />
  </TooltipProvider>
</template>
