<script setup lang="ts">
// Workspace OSD, like Hyprland's: on a switch, the target workspace's icon and name show at the bottom
// of the screen for a moment while the workspace slides in. Not on the first load.
const { L } = useLang()
const route = useRoute()
const ws = computed(() => wsOf(route.path))
const show = ref(0) // bumped on every switch so the pill replays
let timer: ReturnType<typeof setTimeout> | undefined
watch(() => ws.value.n, () => {
  show.value++
  clearTimeout(timer); timer = setTimeout(() => { show.value = 0 }, 1100)
})
</script>

<template>
  <div v-if="show" :key="show" class="osd" role="status">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path v-for="d in ws.icon" :key="d" :d="d" />
    </svg>
    <span>{{ L(ws.label) }}</span>
    <kbd>{{ ws.n }}</kbd>
  </div>
</template>

<style scoped>
.osd {
  position: fixed; z-index: 60; left: calc(50% + (var(--bar) + var(--gap)) / 2); bottom: 28px; translate: -50% 0;
  display: inline-flex; align-items: center; gap: 12px; padding: 10px 10px 10px 16px; border-radius: 999px;
  background: rgb(22 22 24 / .9); outline: 1px solid var(--hair); outline-offset: -1px; color: var(--fg);
  font: 700 15px/1 var(--sans); view-transition-name: osd;
  animation: osd 1.1s var(--ease-out) both;
}
.osd svg { width: 18px; height: 18px; color: var(--key); }
kbd { display: grid; place-items: center; min-width: 24px; height: 24px; border-radius: 999px; background: var(--raised); color: var(--fg-2); font: 700 12px/1 var(--sans); }
@keyframes osd {
  0% { opacity: 0; transform: translateY(14px) scale(.94); }
  25%, 70% { opacity: 1; transform: none; }
  100% { opacity: 0; transform: translateY(-6px); }
}
@media (max-width: 767px) { .osd { left: 50%; bottom: calc(var(--bar) + var(--gap-out) * 2); } }
</style>
