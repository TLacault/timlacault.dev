<script setup lang="ts">
// The one icon the site needs, drawn on a 20px grid with a 1.75 round stroke. out: ↗ (leaves the site), else →.
defineProps<{ out?: boolean }>()
</script>

<template>
  <svg :class="out ? 'arrow out' : 'arrow'" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path v-if="out" d="M6 14 14 6M7.5 6H14v6.5" />
    <path v-else d="M4 10h12M11 5l5 5-5 5" />
  </svg>
</template>
