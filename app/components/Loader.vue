<script setup lang="ts">
// The loader, and the transition between workspaces. A cover of wallpaper with a breathing glow of the
// colourway and the 3D logo flying together in its middle.
//   First load: the cover is shut from the first paint (html.loading, set by the head script), with only the
//   glow. It waits for the page, the fonts and the 3D logo (compiled and drawing), then for the frame rate to
//   settle, so nothing is left to stall the animation. Only then do the pieces fly in and lock; once they have,
//   the cover opens as a shrinking circle while the glow fades to black, removes html.loading and fires `tl:ready`.
//   Workspace switch (plugins/workspaces.client.ts): the cover irises shut over the workspace window (the bar
//   stays), in the new workspace's colours, the route changes behind it, and it opens again.
//   Into any workspace (first load or switch): once locked, the mark moves onto the 3D mark in the workspace's hero
//   (same camera, same clock, so the two draw the same picture) before the cover opens; the hero window skips its
//   pop-in (Win `cover`), so as the cover shrinks away the mark it uncovers is the one that then splits apart.
// html.ld-on shows it, html.ld-shut closes the circle.
const route = useRoute()
const target = ref(wsOf(route.path))
const run = ref(0)
const on = ref(true)
const markEl = useTemplateRef<HTMLElement>('markEl')
const onto = ref<Record<string, string>>({}) // the handoff: translate and scale onto the hero's mark
const lit = ref<Record<string, string>>({}) // the handoff, for the glow and the circle: centred on the logo's final place
const coverEl = useTemplateRef<HTMLElement>('coverEl')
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

// Into Home: move the locked mark onto the hero's. Both cameras frame the same height, so the hero draws the logo
// at H × fit where the loader draws it at B. Measured from the mark's own box: the switch cover isn't the screen.
async function handoff() {
  const hero = !still && document.querySelector<HTMLElement>('.mark3d[data-mode=hero]')
  if (!hero) return
  const r = hero.getBoundingClientRect(), m = markEl.value!.getBoundingClientRect(), b = markEl.value!.offsetWidth
  const fit = Math.min(Math.max(r.width / r.height, 0.62), 1)
  const [ax, ay] = (hero.dataset.at ?? '0,0').split(',').map(Number) as [number, number] // where its logo sits (aside heroes)
  const x = r.left + r.width * (0.5 + ax), y = r.top + r.height * (0.5 - ay)
  const dx = x - (m.left + m.width / 2), dy = y - (m.top + m.height / 2), s = (r.height * fit) / b
  onto.value = { translate: `${dx}px ${dy}px`, scale: String(s) }
  // The glow travels and grows with the logo; the circle closes onto it (bigger while shut, so off-centre it still
  // covers the far corners).
  const c = coverEl.value!.getBoundingClientRect()
  lit.value = { '--cx': `${x - c.left}px`, '--cy': `${y - c.top}px`, '--r': '160%', '--gx': `${dx}px`, '--gy': `${dy}px`, '--gs': String(s / 0.59) }
  await wait(800)
}

// Used by the workspaces plugin: shut before the route changes, open once the new page is in.
async function shut(to: string) {
  target.value = wsOf(to); run.value++; on.value = true
  html!.classList.add('ld-on', 'ld-switch')
  void html!.offsetWidth // start from the open circle
  html!.classList.add('ld-shut')
  await wait(560)
}
async function open() {
  if (!html!.classList.contains('ld-switch')) return
  await wait(760) // the pieces lock (fly-in: 1.3 s from the shut)
  await handoff()
  html!.classList.remove('ld-shut')
  await wait(420)
  dispatchEvent(new Event('tl:ready')) // the hero's mark starts splitting
  await wait(480)
  if (!html!.classList.contains('ld-shut')) { html!.classList.remove('ld-on', 'ld-switch'); on.value = false; onto.value = {}; lit.value = {} }
}
if (import.meta.client) useNuxtApp().provide('cover', { shut, open })

onMounted(async () => {
  const seen = sessionStorage.getItem('tl-seen') === '1'
  sessionStorage.setItem('tl-seen', '1')
  const loaded = document.readyState === 'complete' ? Promise.resolve() : new Promise((r) => addEventListener('load', r, { once: true }))
  await Promise.all([loaded, document.fonts?.ready, marked]
    .map((p) => Promise.race([p, new Promise((r) => setTimeout(r, 3500))])))
  await settle()
  run.value++ // the pieces fly in
  await wait(seen ? 1150 : 1350) // and lock
  await handoff()
  html!.classList.add('ld-on')
  html!.classList.remove('ld-shut') // the head script shut it
  await wait(420)
  html!.classList.remove('loading')
  dispatchEvent(new Event('tl:ready'))
  await wait(500)
  if (!html!.classList.contains('ld-shut')) { html!.classList.remove('ld-on'); on.value = false; onto.value = {}; lit.value = {} }
})
</script>

<template>
  <div ref="coverEl" class="loader" aria-hidden="true" :style="{ ...wsVars(target), ...lit }">
    <div class="ld-glow" />
    <div ref="markEl" class="ld-mark" :class="{ go: run > 0 }" :style="onto"><Mark3D mode="loader" :ramp="target.ramp" :theme="target.path" :run="run" :active="on" @ready="markReady()" /></div>
  </div>
</template>

<style scoped>
.loader {
  position: fixed; inset: 0; z-index: 100; display: grid; place-items: center;
  background: var(--wall); pointer-events: none; visibility: hidden;
  clip-path: circle(0% at var(--cx, 50%) var(--cy, 50%));
  transition: clip-path .9s var(--ease-io), visibility 0s .9s;
}
:global(html.loading .loader), :global(html.ld-on .loader) { visibility: visible; transition: clip-path .9s var(--ease-io); }
:global(html.ld-shut .loader) { clip-path: circle(var(--r, 75%) at var(--cx, 50%) var(--cy, 50%)); transition-duration: .56s; }
/* Between workspaces the cover is a window over the workspace: the bar stays on screen. */
:global(html.ld-switch .loader) {
  inset: var(--gap-out) var(--gap-out) var(--gap-out) calc(var(--bar) + var(--gap-out) + var(--gap));
  border-radius: var(--radius); outline: 1px solid var(--hair);
}
@media (max-width: 767px) {
  :global(html.ld-switch .loader) { inset: var(--gap-out) var(--gap-out) calc(var(--bar) + var(--gap-out) + var(--gap)); }
}
.ld-glow {
  position: absolute; width: calc(60vmin * var(--gs, 1)); aspect-ratio: 1; border-radius: 50%; filter: blur(60px);
  translate: var(--gx, 0) var(--gy, 0); /* the handoff: where the logo goes (scale is the breathing's) */
  background: radial-gradient(circle, var(--r5), var(--r3) 45%, transparent 70%);
  opacity: 0; transition: opacity .7s var(--ease-io), background .5s, translate .8s var(--ease-io), width .8s var(--ease-io);
  animation: breathe 2.4s var(--ease-io) infinite alternate;
}
/* Lit only while shut: it fades to black as the circle opens. */
:global(html.ld-shut .ld-glow) { opacity: .5; transition-duration: .4s; }
@keyframes breathe { from { scale: .8; } to { scale: 1.05; } }
/* Its camera stands as far as the hero's (Mark3D CAM_Z), so the box is that much bigger for the same logo; drawn
   larger still and scaled down (--s), so it reaches the hero's size near 1× and stays sharp for the handoff. */
.ld-mark {
  --s: .59; --w: min(880px, 190vw); /* wider than a phone: centred by hand, not by the grid */
  position: absolute; left: 50%; top: 50%; width: var(--w); height: var(--w); margin: calc(var(--w) / -2); scale: var(--s); opacity: 0;
  transition: scale .9s var(--ease-io), translate .8s var(--ease-io), opacity .3s;
}
.ld-mark.go { opacity: 1; }
:global(html:not(.ld-shut) .ld-mark) { scale: calc(var(--s) * 1.25); }
</style>
