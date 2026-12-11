<script setup lang="ts">
// Technology chips, each with its mark (utils/tech.ts) in the workspace's key colour.
defineProps<{ items: string[] }>()
</script>

<template>
  <ul class="stack chrome">
    <li v-for="s in items" :key="s">
      <svg v-if="TECH[s]" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" :d="TECH[s]" /></svg>{{ s }}
    </li>
  </ul>
</template>

<style scoped>
.stack { list-style: none; margin: 4px 0 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; }
.stack li { display: inline-flex; align-items: center; gap: 7px; padding: 6px 12px 6px 10px; border-radius: 999px; background: var(--scrim); backdrop-filter: var(--frost); }
.stack svg { width: 14px; height: 14px; color: var(--key); }
</style>
