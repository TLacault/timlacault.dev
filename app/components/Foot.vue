<script setup lang="ts">
// The footer, on every workspace: a row of windows. The big one is where the logo's pieces fly back
// together as you reach the bottom (Mark3D, mode footer); beside it, the workspaces and links elsewhere,
// then the ways to reach Tim. A line of chrome closes the page on the wallpaper.
const { t, L } = useLang()
const route = useRoute()
const ws = computed(() => wsOf(route.path))
const elsewhere = [
  { label: 'GitHub', href: 'https://github.com/TLacault' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/tim-lacault' },
]
const top = () => {
  const lenis = useNuxtApp().$lenis as { scrollTo: (y: number, o?: object) => void } | null
  lenis ? lenis.scrollTo(0, { duration: 1.6 }) : scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <footer class="foot">
    <div class="tiles">
      <Win class="f-mark" :order="0">
        <Mark3D :ramp="ws.ramp" mode="footer" />
        <p class="f-name">Tim Lacault</p>
      </Win>

      <Win class="f-nav" :order="1">
        <div class="f-in">
          <nav :aria-label="t('Workspaces', 'Espaces de travail')">
            <ul class="f-list">
              <li v-for="w in workspaces" :key="w.n">
                <NuxtLink :to="w.path" :aria-current="ws.n === w.n ? 'page' : undefined">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path v-for="d in w.icon" :key="d" :d="d" /></svg>
                  {{ L(w.label) }}<kbd>{{ w.n }}</kbd>
                </NuxtLink>
              </li>
            </ul>
          </nav>
          <ul class="f-list">
            <li v-for="l in elsewhere" :key="l.label"><a :href="l.href" target="_blank" rel="noopener">{{ l.label }}<Arrow out /></a></li>
            <li><a href="/resume_tim_lacault.pdf" target="_blank">{{ t('Résumé (PDF)', 'CV (PDF)') }}<Arrow out /></a></li>
          </ul>
        </div>
      </Win>

      <Win class="f-contact" :order="2">
        <div class="f-in f-col">
          <p class="f-h">{{ t('Let’s talk', 'Parlons-en') }}</p>
          <a class="f-big" href="mailto:lacault.tim@gmail.com">lacault.tim@gmail.com</a>
          <a class="f-big" href="tel:+33652300510">06 52 30 05 10</a>
          <NuxtLink to="/contact" class="pill primary">{{ t('Work with me', 'Travaillons ensemble') }}</NuxtLink>
        </div>
      </Win>
    </div>

    <div class="f-base chrome">
      <span>© 2026 Tim Lacault · {{ t('Sole trader', 'Entrepreneur individuel') }} · SIRET 978 341 774 00013</span>
      <span class="f-made">{{ t('Built in Bordeaux with Nuxt, three.js and a tiling window manager', 'Fait à Bordeaux avec Nuxt, three.js et un gestionnaire de fenêtres en mosaïque') }}</span>
      <button class="f-top" @click="top">{{ t('Back to top', 'Haut de page') }}<Arrow class="up" /></button>
    </div>
  </footer>
</template>

<style scoped>
.foot { margin-top: clamp(140px, 22vh, 260px); }
.tiles { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: var(--gap); }
.f-mark { grid-column: 1 / 7; height: clamp(360px, 52vh, 520px); }
.f-nav { grid-column: 7 / 10; }
.f-contact { grid-column: 10 / 13; }
.f-name {
  position: absolute; left: 24px; bottom: 20px; z-index: 1;
  font-weight: 800; font-size: 15px; letter-spacing: -.02em; color: var(--fg-2);
}
.f-in { height: 100%; display: flex; flex-direction: column; justify-content: space-between; gap: 28px; padding: clamp(20px, 2vw, 28px); }
.f-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; }
.f-list a {
  display: flex; align-items: center; gap: 12px; padding: 9px 10px; margin: 0 -10px; border-radius: 10px;
  color: var(--fg-2); text-decoration: none; font-weight: 600; transition: background-color .2s, color .2s;
}
.f-list a:hover, .f-list a[aria-current] { color: var(--fg); background: var(--raised); }
.f-list svg { width: 18px; height: 18px; flex: none; }
.f-list kbd { margin-left: auto; display: grid; place-items: center; min-width: 22px; height: 22px; border-radius: 6px; background: var(--raised); color: var(--fg-2); font: 700 11px/1 var(--sans); }
.f-list a[aria-current] kbd { background: var(--surface); }
.f-list a svg:last-child:not(:first-child) { margin-left: auto; width: 16px; height: 16px; }
.f-col { justify-content: flex-end; align-items: start; gap: 10px; }
.f-h { font-weight: 800; font-size: clamp(26px, 2.3vw, 36px); letter-spacing: -.03em; color: var(--key); margin-bottom: auto; }
.f-big { font-weight: 700; font-size: clamp(16px, 1.25vw, 19px); color: var(--fg); text-decoration: none; letter-spacing: -.01em; }
.f-big:hover { color: var(--key); }
.f-col .pill { margin-top: 14px; }
.f-base {
  display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px 24px;
  padding: 18px clamp(8px, 2vw, 28px) 2px; color: var(--fg-2);
}
.f-top { display: inline-flex; align-items: center; gap: 6px; border: 0; background: none; padding: 0; cursor: pointer; color: var(--fg); font: inherit; }
.up { width: 15px; height: 15px; rotate: -90deg; }
@media (max-width: 1023px) {
  .f-mark { grid-column: 1 / -1; height: 360px; }
  .f-nav, .f-contact { grid-column: span 6; }
}
@media (max-width: 767px) {
  .f-nav, .f-contact { grid-column: 1 / -1; }
  .f-mark { height: 300px; }
}
</style>
