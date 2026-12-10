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
  <Bar />
  <main>
    <Field :ramp="ws.ramp" />
    <NuxtPage />
  </main>
</template>

<style scoped>
main {
  position: relative;
  padding: var(--gap-out) var(--gap-out) var(--gap-out) calc(var(--bar) + var(--gap-out) + var(--gap));
}
main > :not(.field) { position: relative; z-index: 1; }
@media (max-width: 767px) {
  main { padding: var(--gap-out) var(--gap-out) calc(var(--bar) + var(--gap-out) * 2); }
}
</style>
