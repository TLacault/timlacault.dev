<script setup lang="ts">
// The footer, on every workspace, filling the last screen exactly. On top, the close: the question and the
// ways to answer it, beside the 3D logo whose pieces fly back together as you near the bottom (whole when
// you reach it) and burst apart when the pointer is on it. Below, three windows of one height: the next
// workspace (its field in that workspace's colours, and the way on), the workspaces, and elsewhere.
const { t, L } = useLang()
const route = useRoute()
const ws = computed(() => wsOf(route.path))
const next = computed(() => workspaces[ws.value.n % workspaces.length]!)
const elsewhere = [
  { label: 'GitHub', href: 'https://github.com/TLacault', icon: 'github' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/tim-lacault', icon: 'linkedin' },
]

const top = () => {
  const lenis = useNuxtApp().$lenis as { scrollTo: (y: number, o?: object) => void } | null
  lenis ? lenis.scrollTo(0, { duration: 1.6 }) : scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <footer class="foot" :class="{ bare: ws.n === 4 }">
    <Win v-if="ws.n !== 4" field="arcs" class="f-close" :order="0">
      <Mark3D :ramp="ws.ramp" mode="footer" />
      <div class="f-close-in">
        <h2 class="display f-q" v-reveal.rise="1">{{ t('A project, or an internship?', 'Un projet, ou un stage ?') }}</h2>
        <p class="f-lede" v-reveal.rise="2">{{ t('Tell me about it. French or English, both work.', 'Parlez-m’en. En français ou en anglais.') }}</p>
        <div class="f-actions" v-reveal.rise="3">
          <NuxtLink to="/contact" class="pill primary">{{ t('Work with me', 'Travaillons ensemble') }}</NuxtLink>
          <a href="mailto:lacault.tim@gmail.com" class="pill">lacault.tim@gmail.com</a>
          <a href="tel:+33652300510" class="pill">06 52 30 05 10</a>
        </div>
      </div>
    </Win>

    <Win field="fan" class="f-next" :order="1" :ramp="next.ramp" :style="wsVars(next)">
      <NuxtLink :to="next.path" class="f-next-in" :style="wsVars(next)">
        <span class="chrome f-label">{{ next.n === 1 ? t('Back to', 'Retour à') : t('Next', 'Ensuite') }}</span>
        <span class="f-next-name">{{ L(next.label) }}<Arrow class="f-arrow" /></span>
      </NuxtLink>
    </Win>

    <Win class="f-nav" :order="2">
      <nav class="f-in" :aria-label="t('Workspaces', 'Espaces de travail')">
        <span class="chrome f-label">{{ t('Workspaces', 'Espaces') }}</span>
        <ul class="f-list">
          <li v-for="w in workspaces" :key="w.n">
            <NuxtLink :to="w.path" :aria-current="ws.n === w.n ? 'page' : undefined">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path v-for="d in w.icon" :key="d" :d="d" /></svg>
              {{ L(w.label) }}<kbd>{{ w.n }}</kbd>
            </NuxtLink>
          </li>
        </ul>
      </nav>
    </Win>

    <Win class="f-else" :order="3">
      <div class="f-in">
        <span class="chrome f-label">{{ t('Elsewhere', 'Ailleurs') }}</span>
        <ul class="f-list">
          <li><a :href="`https://cal.com/${CAL_LINK}`" @click.prevent="openCal"><svg class="mark" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" :d="SOCIAL.cal" /></svg>{{ t('Book a call', 'Réserver un appel') }}<Arrow /></a></li>
          <li v-for="l in elsewhere" :key="l.label"><a :href="l.href" target="_blank" rel="noopener"><svg class="mark" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" :d="SOCIAL[l.icon]" /></svg>{{ l.label }}<Arrow out /></a></li>
          <li><a href="/resume_tim_lacault.pdf" target="_blank"><svg class="mark" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" :d="SOCIAL.resume" /></svg>{{ t('Résumé (PDF)', 'CV (PDF)') }}<Arrow out /></a></li>
        </ul>
      </div>
    </Win>

    <div class="f-base chrome">
      <span>© 2026 Tim Lacault</span>
      <button class="f-top" @click="top">{{ t('Back to top', 'Haut de page') }}<Arrow class="up" /></button>
    </div>
  </footer>
</template>

<style scoped>
/* The last screen: the close takes what the row of windows leaves. */
.foot {
  margin-top: clamp(140px, 22vh, 260px); height: calc(100dvh - var(--gap-out) * 2); min-height: 620px;
  display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); grid-template-rows: minmax(0, 1fr) clamp(190px, 27vh, 250px) auto;
  gap: var(--gap);
}
.f-close { grid-column: 1 / -1; }
/* Contact: no closing question (the page is the answer), just the row of windows. */
.foot.bare { height: auto; min-height: 0; grid-template-rows: clamp(190px, 27vh, 250px) auto; }
.f-next { grid-column: 1 / 6; }
.f-nav { grid-column: 6 / 10; }
.f-else { grid-column: 10 / 13; }

.f-close-in {
  position: relative; z-index: 1; height: 100%; display: grid; align-content: center; justify-items: start; gap: 22px;
  padding: 40px 42% 40px clamp(28px, 5vw, 80px); pointer-events: none;
}
.f-close-in > * { pointer-events: auto; }
.f-q { font-size: clamp(2.6rem, 5.6vw, 6rem); color: var(--key); max-width: 14ch; }
.f-lede { max-width: 30ch; font-size: clamp(18px, 1.45vw, 22px); line-height: 1.35; color: var(--key); text-wrap: balance; }
.f-actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 10px; }

.f-label { color: var(--fg-2); }
.f-in, .f-next-in { position: relative; z-index: 1; height: 100%; display: flex; flex-direction: column; justify-content: space-between; gap: 18px; padding: clamp(18px, 1.8vw, 26px); }
.f-next-in { color: var(--key); text-decoration: none; }
.f-next-name { display: flex; align-items: center; gap: 12px; font-weight: 800; font-size: clamp(30px, 3vw, 46px); letter-spacing: -.035em; line-height: 1.06; }
.f-arrow { width: 26px; height: 26px; transition: translate .35s var(--ease-out); }
.f-next-in:hover .f-arrow { translate: 6px 0; }

.f-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; }
.f-list a {
  display: flex; align-items: center; gap: 12px; padding: 7px 10px; margin: 0 -10px; border-radius: 10px;
  color: var(--fg-2); text-decoration: none; font-weight: 600; transition: background-color .2s, color .2s;
}
.f-list a:hover, .f-list a[aria-current] { color: var(--fg); background: var(--raised); }
.f-list svg { width: 18px; height: 18px; flex: none; }
.f-list kbd { margin-left: auto; display: grid; place-items: center; min-width: 22px; height: 22px; border-radius: 6px; background: var(--raised); color: var(--fg-2); font: 700 11px/1 var(--sans); }
.f-list a[aria-current] kbd { background: var(--surface); }
.f-else .f-list a .arrow { margin-left: auto; width: 16px; height: 16px; }
.f-else .f-list .mark { width: 17px; height: 17px; }

.f-base { grid-column: 1 / -1; display: flex; justify-content: space-between; align-items: center; gap: 24px; padding: 2px clamp(8px, 1.8vw, 26px) 0; color: var(--fg-2); }
.f-top { display: inline-flex; align-items: center; gap: 6px; border: 0; background: none; padding: 0; cursor: pointer; color: var(--fg); font: inherit; }
.up { width: 15px; height: 15px; rotate: -90deg; }

@media (max-width: 1023px) {
  .foot, .foot.bare { height: auto; min-height: 0; grid-template-rows: none; } /* .bare too: its desktop row (≤250px) cut into the 240px tile, eating the gap */
  .f-close { height: 86vh; }
  .f-close-in { align-content: end; padding: 40% 24px 28px; }
  .f-next { grid-column: 1 / -1; height: 240px; }
  .f-nav, .f-else { grid-column: span 6; }
}
@media (max-width: 767px) {
  .f-nav, .f-else { grid-column: 1 / -1; }
}
</style>
