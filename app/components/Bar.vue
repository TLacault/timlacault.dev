<script setup lang="ts">
// The bar: always there, like Waybar. Workspaces 1-4, then the tray: Bordeaux time, availability, language.
// Vertical on the left from 768px, a floating pill bar at the bottom below that.
const { t, L, lang, setLang } = useLang()
const route = useRoute()
const current = computed(() => wsOf(route.path).n)

const time = ref('')
let timer: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  const f = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' })
  const tick = () => { time.value = f.format(new Date()) }
  tick(); timer = setInterval(tick, 10_000)
})
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <nav class="bar" :aria-label="t('Workspaces', 'Espaces de travail')">
    <NuxtLink to="/" class="mark" aria-label="Tim Lacault">TL</NuxtLink>
    <ul class="ws">
      <li v-for="w in workspaces" :key="w.n">
        <NuxtLink
          :to="w.path" class="chip" :style="wsVars(w)"
          :aria-current="current === w.n ? 'page' : undefined"
          :aria-keyshortcuts="String(w.n)"
        >
          <span class="num">{{ w.n }}</span>
          <span class="tip">{{ L(w.label) }}</span>
        </NuxtLink>
      </li>
    </ul>
    <div class="tray">
      <span class="status" :title="t('Open to internships and freelance work', 'Disponible en stage et en freelance')">
        <span class="dot" aria-hidden="true" /><span class="sr-only">{{ t('Open to internships and freelance work', 'Disponible en stage et en freelance') }}</span>
      </span>
      <time class="clock" :aria-label="t('Time in Bordeaux', 'Heure à Bordeaux')">{{ time || '··:··' }}</time>
      <button class="lang" @click="setLang(lang === 'en' ? 'fr' : 'en')" :aria-label="t('Passer en français', 'Switch to English')">{{ lang === 'en' ? 'FR' : 'EN' }}</button>
    </div>
  </nav>
</template>

<style scoped>
.bar {
  position: fixed; z-index: 40; left: var(--gap-out); top: var(--gap-out); bottom: var(--gap-out); width: var(--bar);
  display: flex; flex-direction: column; align-items: center; justify-content: space-between; padding: 14px 0;
  background: var(--surface); border-radius: var(--radius); outline: 1px solid var(--hair); outline-offset: -1px;
  font: 600 12px/1 var(--sans); font-stretch: 85%; font-variant-numeric: tabular-nums;
}
.mark { font-weight: 900; font-stretch: 125%; font-size: 15px; letter-spacing: -.02em; text-decoration: none; color: var(--fg); }
.ws { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.chip {
  position: relative; display: grid; place-items: center; width: 44px; height: 44px; border-radius: 999px;
  background: var(--raised); color: var(--fg); text-decoration: none;
  transition: transform .3s cubic-bezier(.34, 1.4, .64, 1), background-color .2s;
}
/* Inactive chips carry a dot of their workspace's key colour. */
.chip::before { content: ''; position: absolute; right: 7px; top: 7px; width: 5px; height: 5px; border-radius: 50%; background: var(--key); }
.chip:hover { background: #29292d; }
.chip[aria-current] {
  background: linear-gradient(135deg, var(--r7), var(--r5) 45%, var(--r4) 75%, var(--r3));
  color: #111; transform: scale(1.06); /* the system's one overshoot */
}
.chip[aria-current]::before { display: none; }
.num { font-size: 15px; font-weight: 800; font-stretch: 100%; }
.tip {
  position: absolute; left: calc(100% + 14px); top: 50%; translate: -4px -50%;
  padding: 8px 12px; border-radius: 999px; background: var(--raised); color: var(--fg);
  font-size: 13px; white-space: nowrap; pointer-events: none; opacity: 0;
  transition: opacity .18s, translate .25s var(--ease-out);
}
.chip:hover .tip, .chip:focus-visible .tip { opacity: 1; translate: 0 -50%; }
.tray { display: flex; flex-direction: column; align-items: center; gap: 14px; color: var(--fg-2); }
.dot { display: block; width: 8px; height: 8px; border-radius: 50%; background: #5ee3a1; box-shadow: 0 0 0 4px rgb(94 227 161 / .16); }
.clock { color: var(--fg); }
.lang {
  width: 40px; height: 28px; border: 0; border-radius: 999px; cursor: pointer;
  background: var(--raised); color: var(--fg); font: inherit;
}
.lang:hover { background: #29292d; }

@media (max-width: 767px) {
  .bar {
    top: auto; right: var(--gap-out); width: auto; height: var(--bar);
    flex-direction: row; padding: 0 10px 0 18px; border-radius: 999px;
    background: rgb(22 22 24 / .92);
  }
  .ws { flex-direction: row; }
  .tray { flex-direction: row; }
  .clock { display: none; }
  .tip { display: none; }
}
</style>
