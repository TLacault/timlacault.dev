<script setup lang="ts">
// The loader, and the transition between workspaces. A cover of wallpaper with a breathing glow of the
// colourway and the 3D logo flying together in its middle.
//   First load: the cover is shut from the first paint (html.loading, set by the head script), with only the
//   glow. It waits for the page, the fonts and the 3D logo (compiled and drawing), then for the frame rate to
//   settle, so nothing is left to stall the animation. Only then do the pieces fly in and lock; once they have,
//   the cover opens as a shrinking circle while the glow fades to black, removes html.loading and fires `tl:ready`.
//   Workspace switch (plugins/workspaces.client.ts): the cover irises shut over the workspace window (the bar
//   stays), in the new workspace's colours, the route changes behind it, and it opens again.
// html.ld-on shows it, html.ld-shut closes the circle.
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
  await wait(520) // the pieces lock
  html!.classList.remove('ld-shut')
  await wait(900)
  if (!html!.classList.contains('ld-shut')) { html!.classList.remove('ld-on', 'ld-switch'); on.value = false }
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
  await wait(seen ? 800 : 1200) // and lock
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
  <div class="loader" aria-hidden="true" :style="wsVars(target)">
    <div class="ld-glow" />
    <div class="ld-mark" :class="{ go: run > 0 }"><Mark3D mode="loader" :ramp="target.ramp" :run="run" :active="on" @ready="markReady()" /></div>
  </div>
</template>

<style scoped>
.loader {
  position: fixed; inset: 0; z-index: 100; display: grid; place-items: center;
  background: var(--wall); pointer-events: none; visibility: hidden;
  clip-path: circle(0% at 50% 50%);
  transition: clip-path .9s var(--ease-io), visibility 0s .9s;
}
:global(html.loading .loader), :global(html.ld-on .loader) { visibility: visible; transition: clip-path .9s var(--ease-io); }
:global(html.ld-shut .loader) { clip-path: circle(75% at 50% 50%); transition-duration: .56s; }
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
/* Lit only while shut: it fades to black as the circle opens. */
:global(html.ld-shut .ld-glow) { opacity: .5; transition-duration: .4s; }
@keyframes breathe { from { scale: .8; } to { scale: 1.05; } }
.ld-mark { position: relative; width: min(280px, 60vw); aspect-ratio: 1; opacity: 0; transition: scale .9s var(--ease-io), opacity .3s; }
.ld-mark.go { opacity: 1; }
:global(html:not(.ld-shut) .ld-mark) { scale: 1.25; }
</style>
