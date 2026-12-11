<script setup lang="ts">
import gsap from 'gsap'

// The client sites as an endless carousel. One continuous position (`pos`, in slides) drives everything,
// so a drag, a click, a key or a button all move the same thing and every frame lays the slides out from it:
//   - the active slide sits in the middle at full size; its neighbours peek out smaller and dimmer,
//   - each screenshot slides inside its frame against the movement (parallax),
//   - the caption, counter and progress follow the nearest slide.
// Moves ease out (expo, 1.1 s); a drag follows the pointer 1:1 and lands on the slide its throw points to.
// On a mouse, a round cursor replaces the pointer over the carousel: "Drag", "Visit" over the active slide,
// squeezed while dragging. Keys ← → when focused. Touch: swipe. Reduced motion: moves are instant.
type Site = { slug: string, name: string, trade: Txt, url: string }
const props = defineProps<{ sites: Site[] }>()
const { t, L } = useLang()
const n = props.sites.length

const root = useTemplateRef<HTMLElement>('root')
const slides = useTemplateRef<HTMLElement[]>('slide')
const cursor = useTemplateRef<HTMLElement>('cursor')
const state = { pos: 0 }
const active = ref(0) // nearest slide, for the caption and counter
const mode = ref<'drag' | 'visit'>('drag')
const pressed = ref(false)
const near = ref(new Set([0, 1, 2, n - 1, n - 2])) // slides whose image is loaded
const still = import.meta.client && matchMedia('(prefers-reduced-motion: reduce)').matches

const wrap = (d: number) => ((d % n) + n + n / 2) % n - n / 2 // signed distance on the loop, in (-n/2, n/2]
let slideW = 0, step = 0, cw = 0
function measure() {
  const el = root.value
  if (!el) return
  cw = el.clientWidth
  slideW = slides.value?.[0]?.offsetWidth ?? cw * 0.62
  step = slideW + (parseFloat(getComputedStyle(el).getPropertyValue('--gap')) || 12)
}
function layout() {
  const list = slides.value
  if (!list) return
  for (const [i, s] of list.entries()) {
    const d = wrap(i - state.pos), a = Math.abs(d)
    if (a > 2.6) { s.style.visibility = 'hidden'; continue }
    s.style.visibility = ''
    // neighbours tuck in slightly so they peek instead of lining up flat
    const x = d * step - Math.sign(d) * Math.max(a - 1, 0) * slideW * 0.08
    s.style.transform = `translate3d(${x}px, 0, 0) scale(${1 - Math.min(a, 1.6) * 0.085})`
    s.style.setProperty('--dim', String(Math.min(a, 1) * 0.55))
    s.style.setProperty('--shift', `${-d * 6}%`)
    s.style.zIndex = String(10 - Math.round(a))
  }
  const i = ((Math.round(state.pos) % n) + n) % n
  if (i !== active.value) {
    active.value = i
    for (const k of [-2, -1, 0, 1, 2]) near.value.add((i + k + n) % n)
  }
}

let tween: gsap.core.Tween | undefined
function go(to: number) {
  tween?.kill()
  tween = gsap.to(state, { pos: to, duration: still ? 0 : 1.1, ease: 'expo.out', onUpdate: layout })
}
const next = () => go(Math.round(state.pos) + 1)
const prev = () => go(Math.round(state.pos) - 1)

// The slide under the pointer. Not e.target: the stage captures the pointer on press, so pointerup and
// pointermove during a press target the stage itself.
const slideAt = (e: PointerEvent) => document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-i]') ?? null

// Drag: 1:1 with the pointer, then land on the slide the throw points to.
let drag: { x: number, pos: number, moved: number, v: number, lastX: number, lastT: number } | null = null
function down(e: PointerEvent) {
  if (e.button !== 0) return
  tween?.kill()
  drag = { x: e.clientX, pos: state.pos, moved: 0, v: 0, lastX: e.clientX, lastT: performance.now() }
  pressed.value = true
  root.value!.setPointerCapture(e.pointerId)
}
function move(e: PointerEvent) {
  moveCursor(e)
  if (!drag) return
  const now = performance.now()
  drag.v = (e.clientX - drag.lastX) / Math.max(now - drag.lastT, 1)
  drag.lastX = e.clientX; drag.lastT = now
  drag.moved = Math.max(drag.moved, Math.abs(e.clientX - drag.x))
  state.pos = drag.pos - (e.clientX - drag.x) / step
  layout()
}
function up(e: PointerEvent) {
  if (!drag) return
  const d = drag
  drag = null; pressed.value = false
  if (d.moved < 6) { // a click: visit the active slide, or bring another one to the middle
    const hit = slideAt(e)
    if (!hit) return go(Math.round(state.pos))
    const i = Number(hit.dataset.i)
    if (i === active.value) open(props.sites[i]!.url, '_blank', 'noopener')
    else go(state.pos + wrap(i - state.pos))
    return
  }
  // the throw carries ~150 ms further; a short deliberate drag still moves one slide
  let to = Math.round(state.pos - (d.v * 150) / step)
  if (to === Math.round(d.pos) && d.moved > step * 0.12) to += state.pos > d.pos ? 1 : -1
  go(to)
}

// Horizontal wheel / trackpad swipes step one slide at a time.
let wheelLock = 0
function wheel(e: WheelEvent) {
  if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 12) return
  e.preventDefault()
  const now = performance.now()
  if (now < wheelLock) return
  wheelLock = now + 450
  e.deltaX > 0 ? next() : prev()
}
function key(e: KeyboardEvent) {
  if (e.key === 'ArrowRight') { e.preventDefault(); next() }
  if (e.key === 'ArrowLeft') { e.preventDefault(); prev() }
}

// The cursor: follows with a little lag, reads what a click would do.
let cx: gsap.QuickToFunc | undefined, cy: gsap.QuickToFunc | undefined
function moveCursor(e: PointerEvent) {
  if (!cx || !cy || e.pointerType !== 'mouse') return
  cx(e.clientX); cy(e.clientY)
  const hit = slideAt(e)
  mode.value = hit && Number(hit.dataset.i) === active.value && !drag?.moved ? 'visit' : 'drag'
}
// Appears where the pointer comes in, not where it last was.
function enter(e: PointerEvent) {
  if (!cx || !cy || !cursor.value || e.pointerType !== 'mouse') return
  gsap.set(cursor.value, { x: e.clientX, y: e.clientY })
  moveCursor(e); showCursor(true)
}
const showCursor = (on: boolean) => cursor.value && gsap.to(cursor.value, { scale: on ? 1 : 0, opacity: on ? 1 : 0, duration: 0.45, ease: on ? 'back.out(2)' : 'power2.in' })

let ro: ResizeObserver | undefined
onMounted(() => {
  measure(); layout()
  ro = new ResizeObserver(() => { measure(); layout() }); ro.observe(root.value!)
  if (matchMedia('(hover: hover) and (pointer: fine)').matches && cursor.value) {
    gsap.set(cursor.value, { xPercent: -50, yPercent: -50, scale: 0, opacity: 0 })
    cx = gsap.quickTo(cursor.value, 'x', { duration: 0.35, ease: 'power3.out' })
    cy = gsap.quickTo(cursor.value, 'y', { duration: 0.35, ease: 'power3.out' })
  }
})
onBeforeUnmount(() => { ro?.disconnect(); tween?.kill() })

const pad = (x: number) => String(x).padStart(2, '0')
const current = computed(() => props.sites[active.value]!)
</script>

<template>
  <div class="carousel">
    <div
      ref="root" class="stage" :class="{ pressed, fine: !!cx }"
      tabindex="0" role="region" aria-roledescription="carousel" :aria-label="t('Client websites', 'Sites clients')"
      @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up"
      @pointerenter="enter" @pointerleave="showCursor(false)" @wheel="wheel" @keydown="key"
    >
      <figure
        v-for="(s, i) in sites" :key="s.slug" ref="slide" class="slide" :class="{ on: i === active }" :data-i="i"
        role="group" aria-roledescription="slide" :aria-label="`${i + 1} / ${n}: ${s.name}`" :aria-hidden="i !== active"
      >
        <img v-if="near.has(i)" :src="`/clients/${s.slug}.webp`" :alt="t(`${s.name} website`, `Site de ${s.name}`)" width="960" height="540" draggable="false" decoding="async">
      </figure>
    </div>

    <div class="bar">
      <p class="count accent" aria-live="polite"><span class="now">{{ pad(active + 1) }}</span><span class="of">/ {{ pad(n) }}</span></p>
      <Transition name="cap" mode="out-in">
        <a :key="current.slug" :href="current.url" target="_blank" rel="noopener" class="cap">
          <span class="cap-name">{{ current.name }}</span>
          <span class="cap-trade chrome">{{ L(current.trade) }}<Arrow out /></span>
        </a>
      </Transition>
      <div class="track" aria-hidden="true"><span :style="{ '--p': (active + 1) / n }" /></div>
      <div class="nav">
        <button class="pill round" :aria-label="t('Previous site', 'Site précédent')" @click="prev"><Arrow class="back" /></button>
        <button class="pill round" :aria-label="t('Next site', 'Site suivant')" @click="next"><Arrow /></button>
      </div>
    </div>

    <div ref="cursor" class="cursor" :class="[mode, { pressed }]" aria-hidden="true">
      <span class="c-drag"><Arrow class="back" />{{ t('Drag', 'Glisser') }}<Arrow /></span>
      <span class="c-visit">{{ t('Visit', 'Voir') }}<Arrow out /></span>
    </div>
  </div>
</template>

<style scoped>
.stage {
  position: relative; height: calc(min(64vw, 1100px) * 9 / 16); overflow: hidden; outline: none;
  touch-action: pan-y; user-select: none; -webkit-user-select: none; cursor: grab;
  border-radius: var(--radius);
}
.stage.fine { cursor: none; }
.stage:focus-visible { outline: 2px solid var(--key); outline-offset: 4px; }
.slide {
  position: absolute; top: 0; left: 50%; width: min(64vw, 1100px); margin: 0 0 0 calc(min(64vw, 1100px) / -2); aspect-ratio: 16 / 9;
  border-radius: var(--radius); overflow: hidden; background: var(--surface);
  outline: 1px solid var(--hair); outline-offset: -1px; will-change: transform;
}
.slide img {
  position: absolute; top: 0; left: -4%; width: 108%; max-width: none; height: 100%; object-fit: cover; object-position: top; /* wider than the frame, for the parallax */
  translate: var(--shift, 0) 0; pointer-events: none;
}
/* Neighbours sink into the dark. */
.slide::before { content: ''; position: absolute; inset: 0; z-index: 1; background: var(--wall); opacity: var(--dim, 0); pointer-events: none; }
/* The active slide wears the window's turning gradient border. */
.slide::after {
  content: ''; position: absolute; inset: 0; z-index: 2; pointer-events: none; border-radius: inherit; padding: 3px;
  background: conic-gradient(from var(--angle), var(--r3), var(--r5), var(--r6), var(--r7), var(--r4), var(--r3));
  mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
  opacity: 0; transition: opacity .5s var(--ease-out); animation: border-turn 12s linear infinite;
}
.slide.on::after { opacity: 1; }

.bar {
  display: grid; grid-template-columns: auto 1fr minmax(120px, 280px) auto; align-items: center; gap: clamp(16px, 3vw, 40px);
  margin-top: 22px; padding: 0 4px;
}
.count { display: flex; align-items: baseline; gap: 8px; font-variant-numeric: tabular-nums; }
.count .now { font-size: clamp(44px, 4.4vw, 64px); color: var(--key); line-height: 1; }
.count .of { color: var(--fg-2); font-size: 15px; letter-spacing: 0; font-weight: 500; }
.cap { display: grid; gap: 4px; color: var(--fg); text-decoration: none; min-width: 0; }
.cap-name { font-weight: 800; font-size: clamp(20px, 1.8vw, 28px); letter-spacing: -.025em; line-height: 1.06; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cap-trade { display: inline-flex; align-items: center; gap: 6px; color: var(--fg-2); }
.cap-trade svg { width: 15px; height: 15px; transition: translate .35s var(--ease-out); }
.cap:hover .cap-trade { color: var(--fg); }
.cap:hover .cap-trade svg { translate: 2px -2px; }
.cap-enter-active { transition: opacity .45s var(--ease-out), translate .55s var(--ease-out); }
.cap-leave-active { transition: opacity .18s, translate .18s; }
.cap-enter-from { opacity: 0; translate: 0 14px; }
.cap-leave-to { opacity: 0; translate: 0 -8px; }
.track { position: relative; height: 3px; border-radius: 3px; background: rgb(255 255 255 / .1); overflow: hidden; }
.track span {
  position: absolute; inset: 0; border-radius: inherit; transform-origin: left; scale: var(--p) 1;
  background: linear-gradient(90deg, var(--r4), var(--r6), var(--r8)); transition: scale .9s var(--ease-out);
}
.nav { display: flex; gap: 8px; }
.round { width: 52px; height: 52px; padding: 0; justify-content: center; }
.back { rotate: 180deg; }
.pill.round:hover .back { translate: -4px 0; }

.cursor {
  position: fixed; left: 0; top: 0; z-index: 60; pointer-events: none;
  display: grid; place-items: center; width: 96px; height: 96px; border-radius: 50%;
  background: rgb(22 22 24 / .55); backdrop-filter: blur(14px) saturate(1.4); -webkit-backdrop-filter: blur(14px) saturate(1.4);
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / .16), 0 12px 40px rgb(0 0 0 / .35);
  color: var(--fg); font: 700 13px/1 var(--sans); letter-spacing: .01em;
  transition: scale .35s var(--ease-out), background-color .3s, color .3s; /* scale composes with GSAP's show/hide transform */
}
.cursor > span { grid-area: 1 / 1; display: inline-flex; align-items: center; gap: 6px; transition: opacity .25s, translate .35s var(--ease-out); }
.cursor svg { width: 13px; height: 13px; }
.cursor .c-visit { opacity: 0; translate: 0 8px; }
.cursor.visit { background: var(--key); color: #111; box-shadow: none; }
.cursor.visit .c-drag { opacity: 0; translate: 0 -8px; }
.cursor.visit .c-visit { opacity: 1; translate: 0 0; }
.cursor.pressed { scale: .75; }
.cursor.pressed .c-drag { gap: 14px; }
/* Touch screens keep their own pointer: no bubble. */
@media not ((hover: hover) and (pointer: fine)) { .cursor { display: none; } }

@media (max-width: 767px) {
  .stage { height: calc(84vw * 9 / 16); }
  .slide { width: 84vw; margin-left: -42vw; }
  .bar { grid-template-columns: auto 1fr auto; grid-template-areas: 'count cap nav' 'track track track'; row-gap: 16px; }
  .count { grid-area: count; } .cap { grid-area: cap; } .nav { grid-area: nav; } .track { grid-area: track; }
  .count .now { font-size: 38px; }
  .round { width: 44px; height: 44px; }
}
</style>
