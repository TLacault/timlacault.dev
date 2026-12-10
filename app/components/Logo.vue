<script setup lang="ts">
// Tim's logo, flat: four pieces (utils/logo.ts). Each piece is its own polygon so the loader can assemble them.
</script>

<template>
  <svg class="logo" viewBox="-1 -1 2 2" aria-hidden="true">
    <g transform="scale(1,-1)">
      <polygon v-for="p in LOGO" :key="p.name" :class="`piece ${p.name}`" :points="p.points.map((xy) => xy.join(',')).join(' ')" />
    </g>
  </svg>
</template>

<style scoped>
.logo { display: block; overflow: visible; }
.piece { fill: currentColor; }
</style>
