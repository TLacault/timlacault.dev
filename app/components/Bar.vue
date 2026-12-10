<script setup lang="ts">
// The bar: always there, like Waybar. One icon per workspace, the language switch at the bottom.
// Vertical on the left from 768px, a floating pill bar at the bottom below that.
const { t, L, lang, setLang } = useLang()
const route = useRoute()
const current = computed(() => wsOf(route.path).n)
</script>

<template>
  <nav class="bar" :aria-label="t('Workspaces', 'Espaces de travail')">
    <NuxtLink to="/" class="mark" aria-label="Tim Lacault">TL</NuxtLink>
    <ul class="ws">
      <li v-for="w in workspaces" :key="w.n">
        <NuxtLink
          :to="w.path" class="chip" :style="wsVars(w)"
          :aria-current="current === w.n ? 'page' : undefined"
          :aria-label="L(w.label)" :aria-keyshortcuts="String(w.n)"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path v-for="d in w.icon" :key="d" :d="d" />
          </svg>
          <span class="tip" aria-hidden="true">{{ L(w.label) }}<kbd>{{ w.n }}</kbd></span>
        </NuxtLink>
      </li>
    </ul>
    <button class="lang" @click="setLang(lang === 'en' ? 'fr' : 'en')" :aria-label="t('Passer en français', 'Switch to English')">{{ lang === 'en' ? 'FR' : 'EN' }}</button>
  </nav>
</template>

<style scoped>
.bar {
  position: fixed; z-index: 40; left: var(--gap-out); top: var(--gap-out); bottom: var(--gap-out); width: var(--bar);
  display: flex; flex-direction: column; align-items: center; justify-content: space-between; padding: 12px 0;
  background: var(--surface); border-radius: var(--radius); outline: 1px solid var(--hair); outline-offset: -1px;
}
.mark { font: 800 14px/1 var(--sans); letter-spacing: -.04em; text-decoration: none; color: var(--fg); }
.ws { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.chip {
  position: relative; display: grid; place-items: center; width: 40px; height: 40px; border-radius: 12px;
  color: var(--fg-2); text-decoration: none; isolation: isolate;
  transition: color .2s, background-color .2s, transform .3s cubic-bezier(.34, 1.4, .64, 1);
}
.chip svg { width: 19px; height: 19px; }
.chip:hover { color: var(--fg); background: var(--raised); }
/* Active: a small piece of the workspace's own field, a soft mesh of its colourway with a lit edge. */
.chip[aria-current] { color: #121214; transform: scale(1.04); /* the system's one overshoot */ }
.chip[aria-current]::before {
  content: ''; position: absolute; inset: 0; z-index: -1; border-radius: inherit;
  background:
    radial-gradient(120% 90% at 20% 0%, var(--r8), transparent 60%),
    radial-gradient(100% 100% at 100% 100%, var(--r4), transparent 70%),
    linear-gradient(160deg, var(--r6), var(--r5) 55%, var(--r3));
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / .25), 0 6px 18px -6px var(--r4);
}
.tip {
  position: absolute; left: calc(100% + 14px); top: 50%; translate: -4px -50%;
  display: inline-flex; align-items: center; gap: 10px; padding: 7px 8px 7px 12px; border-radius: 10px;
  background: var(--raised); color: var(--fg); outline: 1px solid var(--hair); outline-offset: -1px;
  font: 600 13px/1 var(--sans); white-space: nowrap; pointer-events: none; opacity: 0;
  transition: opacity .18s, translate .25s var(--ease-out);
}
.tip kbd { display: grid; place-items: center; min-width: 20px; height: 20px; border-radius: 5px; background: var(--surface); color: var(--fg-2); font: 700 11px/1 var(--sans); }
.chip:hover .tip, .chip:focus-visible .tip { opacity: 1; translate: 0 -50%; }
.lang {
  width: 36px; height: 28px; border: 0; border-radius: 8px; cursor: pointer;
  background: transparent; color: var(--fg-2); font: 700 11px/1 var(--sans); letter-spacing: .02em;
}
.lang:hover { background: var(--raised); color: var(--fg); }

@media (max-width: 767px) {
  .bar {
    top: auto; right: var(--gap-out); width: auto; height: var(--bar);
    flex-direction: row; padding: 0 10px 0 18px; border-radius: 999px;
    background: rgb(22 22 24 / .92);
  }
  .ws { flex-direction: row; gap: 4px; }
  .chip { width: 46px; border-radius: 999px; }
  .tip { display: none; }
}
</style>
