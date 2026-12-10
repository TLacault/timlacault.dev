<script setup lang="ts">
// First load: the four pieces of the logo fly in and lock together over a soft glow of the workspace's
// colours, then the screen opens from the centre. Waits for the fonts and the page (min 1.1 s on the first
// visit of a session, 0.5 s after), then removes html.loading and fires `tl:ready` (reveals and the 3D mark
// start on it). Reduced motion: no animation, just the wait.
const gone = ref(false)
onMounted(async () => {
  const html = document.documentElement
  const seen = sessionStorage.getItem('tl-seen') === '1'
  sessionStorage.setItem('tl-seen', '1')
  const loaded = document.readyState === 'complete' ? Promise.resolve() : new Promise((r) => addEventListener('load', r, { once: true }))
  await Promise.all([
    loaded,
    document.fonts?.ready,
    new Promise((r) => setTimeout(r, seen ? 500 : 1100)),
  ].map((p) => Promise.race([p, new Promise((r) => setTimeout(r, 3500))])))
  html.classList.add('loaded') // plays the exit
  setTimeout(() => {
    html.classList.remove('loading')
    dispatchEvent(new Event('tl:ready'))
  }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 420)
  setTimeout(() => { gone.value = true }, 1400)
})
</script>

<template>
  <div v-if="!gone" class="loader" aria-hidden="true">
    <div class="ld-glow" />
    <Logo class="ld-mark" />
  </div>
</template>

<style scoped>
.loader {
  position: fixed; inset: 0; z-index: 100; display: grid; place-items: center;
  background: var(--wall); pointer-events: none; visibility: hidden;
  transition: clip-path .9s var(--ease-io);
  clip-path: circle(150% at 50% 50%);
}
:global(html.loading .loader), :global(html.loaded .loader) { visibility: visible; }
:global(html.loaded .loader) { clip-path: circle(0% at 50% 50%); }
.ld-glow {
  position: absolute; width: 60vmin; aspect-ratio: 1; border-radius: 50%; filter: blur(60px); opacity: .5;
  background: radial-gradient(circle, var(--r5), var(--r3) 45%, transparent 70%);
  animation: breathe 2.4s var(--ease-io) infinite alternate;
}
@keyframes breathe { from { scale: .8; opacity: .3; } to { scale: 1.05; opacity: .55; } }
.ld-mark { position: relative; width: 72px; color: var(--fg); transition: scale .5s var(--ease-io), opacity .4s; }
:global(html.loaded .ld-mark) { scale: 1.6; opacity: 0; }
.ld-mark :deep(.piece) { animation: piece-in .9s var(--ease-out) both; }
.ld-mark :deep(.chevron) { --from: translate(-.9px, .7px) rotate(-25deg); animation-delay: .05s; }
.ld-mark :deep(.corner) { --from: translate(.8px, .9px) rotate(20deg); animation-delay: .15s; }
.ld-mark :deep(.bracket) { --from: translate(-.8px, -.9px) rotate(18deg); animation-delay: .25s; }
.ld-mark :deep(.arrow) { --from: translate(.9px, -.7px) rotate(-20deg); animation-delay: .35s; }
@keyframes piece-in { from { transform: var(--from); opacity: 0; } }
.ld-mark :deep(.piece) { transform-box: fill-box; transform-origin: center; }
</style>
