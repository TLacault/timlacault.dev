<script setup lang="ts">
import gsap from 'gsap'

// The loader, and the transition between workspaces. A cover of wallpaper with a breathing glow of the
// colourway and the 3D logo flying together in its middle.
//   First load: the cover is shut from the first paint (html.loading, set by the head script), with only the
//   glow. It waits for the page, the fonts and the 3D logo (compiled and drawing), then for the frame rate to
//   settle, so nothing is left to stall the animation. Only then do the pieces fly in and lock; once they have,
//   the cover fades away, removes html.loading and fires `tl:ready`.
//   Workspace switch (plugins/workspaces.client.ts): the cover fades in over the workspace window (the bar stays),
//   in the new workspace's colours, the route changes behind it, and it fades away again.
//   Into any workspace (first load or switch): once locked, the mark moves onto the 3D mark in the workspace's hero
//   (same camera, same clock, so the two draw the same picture; see the hand-over below), its glow with it, before
//   the cover fades; the hero window skips its pop-in (Win `cover`), so the mark left as the cover fades is the one
//   that then splits apart.
// html.ld-on shows it, html.ld-shut makes it opaque.
const route = useRoute()
const target = ref(wsOf(route.path))
const run = ref(0)
const on = ref(true)
const still = import.meta.client && matchMedia('(prefers-reduced-motion: reduce)').matches
const html = import.meta.client ? document.documentElement : null
const wait = (ms: number) => new Promise((r) => setTimeout(r, still ? 0 : ms))
let markReady: () => void
const marked = new Promise<void>((r) => { markReady = r })
// Resolves once 6 frames in a row came on time (or after 2 s): whatever was compiling or decoding is done.
const settle = () => new Promise<void>((r) => {
  const t0 = performance.now()
  let last = t0, calm = 0
  const f = (now: number) => {
    calm = now - last < 25 ? calm + 1 : 0
    last = now
    calm >= 6 || now - t0 > 2000 ? r() : requestAnimationFrame(f)
  }
  requestAnimationFrame(f)
})

// The hand-over. The loader draws on one canvas the size of the cover (clicks go through it), its camera framing a
// box: `frame`, in cover px, with the logo's fit and where it sits in that box (at). Locked in the middle, the box is
// a square; handing over, it becomes the hero's window, so the camera ends up seeing exactly what the hero's camera
// sees (angle included, for the heroes whose logo sits aside) and the last frame is the hero's picture, pixel for
// pixel. The glow is driven by the same tween, so it follows the logo exactly.
const coverEl = useTemplateRef<HTMLElement>('coverEl')
const glowEl = useTemplateRef<HTMLElement>('glowEl')
type Frame = { x: number, y: number, w: number, h: number, fit: number, ax: number, ay: number }
const frame: Frame = { x: 0, y: 0, w: 1, h: 1, fit: 1, ax: 0, ay: 0 }
let move: gsap.core.Tween | undefined
function glow() {
  const g = glowEl.value
  if (!g) return
  const logo = 0.373 * frame.h * frame.fit // the locked logo's drawn height (camera at 10, fov 30)
  g.style.setProperty('--gx', `${frame.x + frame.w * (0.5 + frame.ax)}px`)
  g.style.setProperty('--gy', `${frame.y + frame.h * (0.5 - frame.ay)}px`)
  g.style.setProperty('--gs', `${logo * 2.8}px`)
}
// Locked in the middle of the cover, the size the loader has always drawn it.
function centre() {
  move?.kill()
  const c = coverEl.value!, s = 0.59 * Math.min(880, 1.9 * innerWidth)
  Object.assign(frame, { x: (c.clientWidth - s) / 2, y: (c.clientHeight - s) / 2, w: s, h: s, fit: 1, ax: 0, ay: 0 })
  glow()
}
async function handoff() {
  const hero = !still && document.querySelector<HTMLElement>('.mark3d[data-mode=hero]')
  if (!hero) return
  const r = hero.getBoundingClientRect(), c = coverEl.value!.getBoundingClientRect()
  const [ax, ay] = (hero.dataset.at ?? '0,0').split(',').map(Number) as [number, number] // where its logo sits (aside heroes)
  const to: Frame = { x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height, fit: Math.min(Math.max(r.width / r.height, 0.62), 1), ax, ay }
  const from = { ...frame }, k = { p: 0 }
  await new Promise<void>((done) => {
    move = gsap.to(k, {
      p: 1, duration: 1, ease: 'power2.inOut', onComplete: done, onInterrupt: done,
      onUpdate: () => { for (const key in to) frame[key as keyof Frame] = gsap.utils.interpolate(from[key as keyof Frame], to[key as keyof Frame], k.p); glow() },
    })
  })
}

// Used by the workspaces plugin: shut before the route changes, open once the new page is in.
// Switches can follow each other faster than they finish: each takes a number, and a superseded one stops where it is.
let gen = 0
async function shut(to: string) {
  gen++
  target.value = wsOf(to); run.value++; on.value = true
  html!.classList.add('ld-on', 'ld-switch')
  centre() // the cover's box is the window now: measured after ld-switch
  void html!.offsetWidth // start from transparent
  html!.classList.add('ld-shut')
  await wait(560)
}
// hand: hand the logo over to the new page's hero (false when the page didn't change: its mark has already split).
async function open(hand = true) {
  if (!html!.classList.contains('ld-switch')) return
  const g = gen, live = () => g === gen
  await wait(760) // the pieces lock (fly-in: 1.3 s from the shut)
  if (!live()) return
  if (hand) await handoff()
  if (!live()) return
  html!.classList.remove('ld-shut')
  await wait(420)
  if (!live()) return
  dispatchEvent(new Event('tl:ready')) // the hero's mark starts splitting (if it's still waiting)
  await wait(480)
  if (live()) { html!.classList.remove('ld-on', 'ld-switch'); on.value = false }
}
if (import.meta.client) useNuxtApp().provide('cover', { shut, open })

onMounted(async () => {
  centre()
  const seen = sessionStorage.getItem('tl-seen') === '1'
  sessionStorage.setItem('tl-seen', '1')
  const loaded = document.readyState === 'complete' ? Promise.resolve() : new Promise((r) => addEventListener('load', r, { once: true }))
  await Promise.all([loaded, document.fonts?.ready, marked]
    .map((p) => Promise.race([p, new Promise((r) => setTimeout(r, 3500))])))
  await settle()
  centre() // fonts and layout are in: measure again
  run.value++ // the pieces fly in
  await wait(seen ? 1150 : 1350) // and lock
  await handoff()
  html!.classList.add('ld-on')
  html!.classList.remove('ld-shut') // the head script shut it
  await wait(420)
  html!.classList.remove('loading')
  dispatchEvent(new Event('tl:ready'))
  await wait(500)
  if (!html!.classList.contains('ld-shut')) { html!.classList.remove('ld-on'); on.value = false }
})
</script>

<template>
  <div ref="coverEl" class="loader" aria-hidden="true" :style="wsVars(target)">
    <div ref="glowEl" class="ld-glow" />
    <div class="ld-mark" :class="{ go: run > 0 }"><Mark3D mode="loader" :ramp="target.ramp" :theme="target.path" :run="run" :active="on" :frame="frame" @ready="markReady()" /></div>
  </div>
</template>

<style scoped>
.loader {
  position: fixed; inset: 0; z-index: 100; display: grid; place-items: center;
  background: var(--wall); pointer-events: none; visibility: hidden; opacity: 0;
  transition: opacity .9s var(--ease-io), visibility 0s .9s;
}
:global(html.loading .loader), :global(html.ld-on .loader) { visibility: visible; transition: opacity .9s var(--ease-io); }
:global(html.ld-shut .loader) { opacity: 1; transition-duration: .56s; }
/* Between workspaces the cover is a window over the workspace: the bar stays on screen. */
:global(html.ld-switch .loader) {
  inset: var(--gap-out) var(--gap-out) var(--gap-out) calc(var(--bar) + var(--gap-out) + var(--gap));
  border-radius: var(--radius); outline: 1px solid var(--hair);
}
@media (max-width: 767px) {
  :global(html.ld-switch .loader) { inset: var(--gap-out) var(--gap-out) calc(var(--bar) + var(--gap-out) + var(--gap)); }
}
.ld-glow {
  /* centred on the logo and sized after it, by the hand-over (--gx, --gy, --gs); centred before the script runs */
  position: absolute; left: calc(var(--gx, 50%) - var(--gs, 60vmin) / 2); top: calc(var(--gy, 50%) - var(--gs, 60vmin) / 2);
  width: var(--gs, 60vmin); aspect-ratio: 1; border-radius: 50%; filter: blur(60px);
  background: radial-gradient(circle, var(--r5), var(--r3) 45%, transparent 70%);
  opacity: 0; transition: opacity .7s var(--ease-io), background .5s;
  animation: breathe 2.4s var(--ease-io) infinite alternate;
}
/* Lit only while shut: it fades out with the cover. */
:global(html.ld-shut .ld-glow) { opacity: .5; transition-duration: .4s; }
@keyframes breathe { from { scale: .8; } to { scale: 1.05; } }
/* One canvas the size of the cover; its camera frames the logo (see the hand-over). Clicks go through. */
.ld-mark { position: absolute; inset: 0; opacity: 0; transition: opacity .3s; }
.ld-mark.go { opacity: 1; }
</style>
