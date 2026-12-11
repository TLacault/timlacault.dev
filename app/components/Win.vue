<script setup lang="ts">
import gsap from 'gsap'
import { Flip } from 'gsap/Flip'
import type Lenis from 'lenis'
import type { FieldKind, FieldWindow } from '~/utils/workspaces'

// A tiled window. The root (.slot) holds the window's place in the grid, so a fullscreen window
// leaves its tile empty instead of reflowing the others.
// field: <Field> paints that kind of contour field on the window's own canvas.
// expand: click to go fullscreen over the workspace (Hyprland fullscreen), Esc or click to tile back.
// active: has focus when the workspace opens. Focus follows the mouse; on touch the window nearest the middle of the screen takes it.
// cover: on first load the loader's cover opening is its entrance (no pop-in): the hero, whose mark the loader hands over.
// ramp: paint the field in another colourway than the workspace's (the footer's next-workspace window).
const props = defineProps<{ field?: FieldKind, expand?: boolean, order?: number, label?: string, active?: boolean, ramp?: string[], cover?: boolean }>()
const el = ref<HTMLElement>()
const fx = ref<HTMLCanvasElement>()
const focus = useState<HTMLElement | null>('focus', () => null)
const focused = computed(() => !!el.value && focus.value === el.value)
const full = ref(false)

const take = () => { focus.value = el.value ?? null }
const drop = () => { if (focus.value === el.value) focus.value = null } // the border goes when the pointer leaves

let entry: FieldWindow | undefined
let io: IntersectionObserver | undefined
onMounted(() => {
  if (props.active) take() // the window that has focus when the workspace opens
  const ctx = fx.value?.getContext('2d')
  if (props.field && ctx) fieldWindows.add(entry = { el: el.value!, canvas: fx.value!, ctx, kind: props.field, focused: () => focused.value, ramp: () => props.ramp })
  if (!matchMedia('(hover: hover)').matches) {
    io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) take() }, { rootMargin: '-45% 0px -45% 0px' })
    io.observe(el.value!)
  }
})
onBeforeUnmount(() => { if (entry) fieldWindows.delete(entry); io?.disconnect(); if (full.value) toggle() })

const lenis = () => useNuxtApp().$lenis as Lenis | null
function toggle() {
  if (!props.expand) return
  gsap.registerPlugin(Flip)
  const state = Flip.getState(el.value!)
  full.value = !full.value
  full.value ? lenis()?.stop() : lenis()?.start()
  nextTick(() => Flip.from(state, { duration: 0.52, ease: 'power2.inOut', absolute: true, zIndex: 50 }))
}
const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && full.value) toggle() }
onMounted(() => addEventListener('keydown', onKey))
onBeforeUnmount(() => removeEventListener('keydown', onKey))
</script>

<template>
  <div class="slot" :class="{ 'has-full': full }">
    <div
      ref="el" v-reveal="order" class="win" :data-cover="cover || undefined"
      :class="{ field: !!field, media: expand, full }"
      :data-focused="focused || undefined"
      @pointerenter="take"
      @pointerleave="drop"
    >
      <canvas v-if="field" ref="fx" class="fx" aria-hidden="true" />
      <slot />
      <button v-if="expand" class="hit" :aria-label="full ? 'Close' : label ?? 'Open fullscreen'" :aria-expanded="full" @click="toggle" />
    </div>
  </div>
</template>

<style scoped>
.slot { position: relative; min-width: 0; min-height: 0; }
.win {
  position: relative; height: 100%; overflow: hidden; isolation: isolate;
  border-radius: var(--radius); background: var(--surface);
  outline: 1px solid var(--hair); outline-offset: -1px;
}
/* Plain windows are frosted glass over the wallpaper; field windows paint their own canvas over it. */
.win:not(.field) { background: var(--glass); backdrop-filter: var(--frost); box-shadow: var(--glass-edge); }
.fx { position: absolute; inset: 0; width: 100%; height: 100%; z-index: -1; pointer-events: none; }
/* Active window: Hyprland's gradient border, turning like its borderangle loop. */
.win::after {
  content: ''; position: absolute; inset: 0; z-index: 3; pointer-events: none;
  border-radius: inherit; padding: 3px;
  background: conic-gradient(from var(--angle), var(--r3), var(--r5), var(--r6), var(--r7), var(--r4), var(--r3));
  mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
  opacity: 0; transition: opacity .25s var(--ease-out);
  animation: border-turn 12s linear infinite;
}
.win[data-focused]::after { opacity: 1; }
.hit { position: absolute; inset: 0; z-index: 2; border: 0; background: none; cursor: zoom-in; border-radius: inherit; }
.hit:focus-visible { outline: 2px solid var(--key); outline-offset: -4px; }
.win.full { position: fixed; z-index: 50; inset: var(--gap-out) var(--gap-out) var(--gap-out) calc(var(--bar) + var(--gap-out) + var(--gap)); height: auto; }
.win.full .hit { cursor: zoom-out; }
@media (max-width: 767px) {
  .win.full { inset: var(--gap-out) var(--gap-out) calc(var(--bar) + var(--gap-out) * 2); }
}
</style>
