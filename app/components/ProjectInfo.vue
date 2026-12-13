<script setup lang="ts">
import type { Project } from '~/data/projects'

// A project's card content: year, title, kind and role, tagline, stack with marks, and its links
// (live site, store pages, demo, code). Sits in a field window, so text is set for contrast over contours.
defineProps<{ p: Project }>()
const { t, L } = useLang()
</script>

<template>
  <div class="info">
    <p class="accent year">{{ p.year }}</p>
    <h3 class="title">{{ p.title }}</h3>
    <p class="chrome meta">{{ L(p.kind) }} · {{ L(p.role) }}</p>
    <p class="body">{{ L(p.tagline) }}</p>
    <Stack :items="p.stack" />
    <div class="links">
      <a v-if="p.live" :href="p.live" class="pill accent" target="_blank" rel="noopener">{{ t('Live site', 'Le site') }}<Arrow out /></a>
      <a v-for="(s, i) in p.stores" :key="s.url" :href="s.url" class="pill" :class="{ accent: !p.live && i === 0 }" target="_blank" rel="noopener">{{ s.name }}<Arrow out /></a>
      <a v-if="p.demo" :href="p.demo" class="pill" target="_blank" rel="noopener">{{ t('Demo', 'Démo') }}<Arrow out /></a>
      <a v-if="p.repo" :href="p.repo" class="pill" :class="{ accent: !p.live && !p.stores }" target="_blank" rel="noopener">{{ t('Code', 'Le code') }}<Arrow out /></a>
    </div>
  </div>
</template>

<style scoped>
.info { position: relative; z-index: 1; height: 100%; display: flex; flex-direction: column; gap: 12px; padding: clamp(22px, 2.2vw, 34px); }
.year { font-size: clamp(56px, 6vw, 96px); color: var(--key); }
.title { font-weight: 800; font-size: clamp(28px, 2.6vw, 42px); line-height: 1.06; letter-spacing: -.035em; margin-top: auto; }
.meta, .body { color: var(--fg); }
.body { font-size: 16px; text-wrap: pretty; }
.links { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
.links .pill { height: 44px; padding: 0 20px; font-size: 15px; }
</style>
