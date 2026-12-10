<script setup lang="ts">
// An empty Hyprland workspace: just the wallpaper, and a note that it's being tiled.
const route = useRoute()
const { t, L } = useLang()
const w = computed(() => wsOf(route.path))
</script>

<template>
  <section class="empty">
    <h1 class="display" v-reveal.rise>{{ L(w.label) }}</h1>
    <p v-reveal.rise="1">{{ t('This workspace is still being tiled.', 'Cet espace est encore en cours d’agencement.') }}</p>
    <NuxtLink to="/" class="pill" v-reveal.rise="2"><kbd>1</kbd>{{ t('Back to Home', 'Retour à l’accueil') }}</NuxtLink>
  </section>
</template>

<style scoped>
.empty { min-height: calc(100dvh - var(--gap-out) * 2); display: grid; place-content: center; justify-items: center; gap: 18px; text-align: center; }
h1 { font-size: clamp(3rem, 8vw, 8rem); color: var(--key); }
p { color: var(--fg-2); }
kbd { display: inline-grid; place-items: center; min-width: 24px; height: 24px; border-radius: 6px; background: var(--fg); color: #111; font: inherit; font-weight: 800; }
</style>
