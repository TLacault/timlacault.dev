<script setup lang="ts">
const { t, lang } = useLang()
const route = useRoute()
const ws = computed(() => wsOf(route.path))
useHead(() => ({
  htmlAttrs: { lang: lang.value, style: Object.entries(wsVars(ws.value)).map(([k, v]) => `${k}:${v}`).join(';') },
  title: t('Tim Lacault · Software engineer', 'Tim Lacault · Ingénieur logiciel'),
  meta: [{ name: 'description', content: t('Tim Lacault, software engineer in Bordeaux. I build websites that feel alive.', 'Tim Lacault, ingénieur logiciel à Bordeaux. Je construis des sites qui ont du vivant.') }],
}))
</script>

<template>
  <Field :ramp="ws.ramp" />
  <main>
    <NuxtPage />
    <Foot />
  </main>
  <Bar />
  <Loader />
</template>

<style scoped>
main {
  position: relative; z-index: 1;
  padding: var(--gap-out) var(--gap-out) var(--gap-out) calc(var(--bar) + var(--gap-out) + var(--gap));
}
/* While the cover is shut between workspaces, the page swaps behind it. Hide the rest of it too (the strip
   under the translucent bar on phones, the screen edges) once the cover has closed, so nothing swaps in view. */
:global(html.ld-switch.ld-shut) main { visibility: hidden; transition: visibility 0s .56s; }
@media (max-width: 767px) {
  main { padding: var(--gap-out) var(--gap-out) calc(var(--bar) + var(--gap-out) * 2); }
}
</style>
