<script setup lang="ts">
// The loader, and the transition between workspaces. A cover of wallpaper with a breathing glow of the
// colourway and the 3D logo flying together in its middle.
//   First load: the cover is shut from the first paint (html.loading, set by the head script), with only the
//   glow. It waits for the page, the fonts and the 3D logo (compiled and drawing), then for the frame rate to
//   settle, so nothing is left to stall the animation. Only then do the pieces fly in and lock; once they have,
//   the cover fades away, removes html.loading and fires `tl:ready`.
//   Workspace switch (plugins/workspaces.client.ts): the cover fades in over the workspace window (the bar stays),
//   in the new workspace's colours, the route changes behind it, and it fades away again.
//   Into any workspace (first load or switch): once locked, the mark moves onto the 3D mark in the workspace's hero
//   (same camera, same clock, so the two draw the same picture), its glow with it, before the cover fades; the hero
//   window skips its pop-in (Win `cover`), so the mark left as the cover fades is the one that then splits apart.
// html.ld-on shows it, html.ld-shut makes it opaque.
const route = useRoute()
const target = ref(wsOf(route.path))
const run = ref(0)
const on = ref(true)
const markEl = useTemplateRef<HTMLElement>('markEl')
const onto = ref<Record<string, string>>({}) // the handoff: the logo and its glow, moved and scaled onto the hero's mark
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

// Into a workspace: move the locked mark (and its glow) onto the hero's. Both cameras frame the same height, so the hero draws the logo
// at H × fit where the loader draws it at B. Measured from the mark's own box: the switch cover isn't the screen.
async function handoff() {
  const hero = !still && document.querySelector<HTMLElement>('.mark3d[data-mode=hero]')
  if (!hero) return
  const r = hero.getBoundingClientRect(), m = markEl.value!.getBoundingClientRect(), b = markEl.value!.offsetWidth
  const fit = Math.min(Math.max(r.width / r.height, 0.62), 1)
  const [ax, ay] = (hero.dataset.at ?? '0,0').split(',').map(Number) as [number, number] // where its logo sits (aside heroes)
  const x = r.left + r.width * (0.5 + ax), y = r.top + r.height * (0.5 - ay)
  // The lock scales the mark's box (drawn at .59, --s), so its scale is the drawn size over that.
  onto.value = { translate: `${x - (m.left + m.width / 2)}px ${y - (m.top + m.height / 2)}px`, scale: String((r.height * fit) / (b * 0.59)) }
  await wait(1000)
}

// Used by the workspaces plugin: shut before the route changes, open once the new page is in.
// A switch can start before the last one has finished: each takes a number, and a superseded one stops where it is.
let gen = 0
async function shut(to: string) {
  gen++
  onto.value = { transition: 'none' } // back in the middle at once, not gliding back from the last hand-over
  target.value = wsOf(to); run.value++; on.value = true
  html!.classList.add('ld-on', 'ld-switch')
  void html!.offsetWidth // start from transparent
  html!.classList.add('ld-shut')
  await wait(560)
}
async function open() {
  if (!html!.classList.contains('ld-switch')) return
  const g = gen, live = () => g === gen
  await wait(760) // the pieces lock (fly-in: 1.3 s from the shut)
  if (!live()) return
  await handoff()
  if (!live()) return
  html!.classList.remove('ld-shut')
  await wait(420)
  if (!live()) return
  dispatchEvent(new Event('tl:ready')) // the hero's mark starts splitting
  await wait(480)
  if (live()) { html!.classList.remove('ld-on', 'ld-switch'); on.value = false; onto.value = {} }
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
  if (!html!.classList.contains('ld-shut')) { html!.classList.remove('ld-on'); on.value = false; onto.value = {} }
})
</script>

<template>
  <div class="loader" aria-hidden="true" :style="wsVars(target)">
    <div class="ld-lock" :style="onto">
      <div class="ld-glow" />
      <div ref="markEl" class="ld-mark" :class="{ go: run > 0 }"><Mark3D mode="loader" :ramp="target.ramp" :theme="target.path" :run="run" :active="on" @ready="markReady()" /></div>
    </div>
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
/* The logo and its glow, one box: the handoff moves and scales them together, on one curve. Grows a little as the
   cover fades (a handoff's own scale, inline, wins). */
.ld-lock { position: absolute; inset: 0; display: grid; place-items: center; transition: translate 1s var(--ease-io), scale 1s var(--ease-io); }
:global(html:not(.ld-shut) .ld-lock) { scale: 1.25; }
/* Between workspaces the cover is a window over the workspace: the bar stays on screen. */
:global(html.ld-switch .loader) {
  inset: var(--gap-out) var(--gap-out) var(--gap-out) calc(var(--bar) + var(--gap-out) + var(--gap));
  border-radius: var(--radius); outline: 1px solid var(--hair);
}
@media (max-width: 767px) {
  :global(html.ld-switch .loader) { inset: var(--gap-out) var(--gap-out) calc(var(--bar) + var(--gap-out) + var(--gap)); }
}
.ld-glow {
  position: absolute; width: 60vmin; aspect-ratio: 1; border-radius: 50%; filter: blur(60px);
  background: radial-gradient(circle, var(--r5), var(--r3) 45%, transparent 70%);
  opacity: 0; transition: opacity .7s var(--ease-io), background .5s;
  animation: breathe 2.4s var(--ease-io) infinite alternate;
}
/* Lit only while shut: it fades out with the cover. */
:global(html.ld-shut .ld-glow) { opacity: .5; transition-duration: .4s; }
@keyframes breathe { from { scale: .8; } to { scale: 1.05; } }
/* Its camera stands as far as the hero's (Mark3D CAM_Z), so the box is that much bigger for the same logo; drawn
   larger still and scaled down (--s), so it reaches the hero's size near 1× and stays sharp for the handoff. */
.ld-mark {
  --s: .59; --w: min(880px, 190vw); /* wider than a phone: centred by hand, not by the grid */
  position: absolute; left: 50%; top: 50%; width: var(--w); height: var(--w); margin: calc(var(--w) / -2); scale: var(--s); opacity: 0;
  transition: opacity .3s;
}
.ld-mark.go { opacity: 1; }
</style>
