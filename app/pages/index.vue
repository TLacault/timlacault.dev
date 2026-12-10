<script setup lang="ts">
// Workspace 1 · Me. The first screen is tiled to fill the viewport like a real desktop; below it the
// workspace scrolls: selected work, client sites, then the close. Layout: docs/v3-guidelines.md §8.
import gsap from 'gsap'
import { clients, projects, type Project } from '~/data/projects'

const { t, L, lang } = useLang()
const [badminton, mobilit] = projects as [Project, Project]
const featured = ['chez-agathe', 'lbc-boxing', 'la-terrasse-doree', 'fournil-de-birdy', 'latelier-de-christophe']
  .map((s) => clients.find((c) => c.slug === s)!)
const presence = usePresence()

// Parallax: screenshots sit a little larger than their windows and slide inside them as the page scrolls.
const root = useTemplateRef<HTMLElement>('root')
useGsap(root, (mm) => {
  mm.add(MOTION_OK, () => {
    for (const img of root.value!.querySelectorAll<HTMLElement>('.p-shot img, .p-third img, .p-half img, .site-in img')) {
      gsap.fromTo(img, { yPercent: -4, scale: 1.1 }, { yPercent: 4, scale: 1.1, ease: 'none', scrollTrigger: { trigger: img.closest('.win'), start: 'top bottom', end: 'bottom top', scrub: true } })
    }
  })
})
const cap = (x: string) => x[0]!.toUpperCase() + x.slice(1)
</script>

<template>
  <div ref="root" class="ws-me">
    <!-- First screen -->
    <section class="tiles screen">
      <Win field="arcs" class="hero" :order="0" active>
        <Mark3D :ramp="workspaces[0]!.ramp" />
        <div class="hero-in">
          <h1 class="display name" v-reveal.rise="1">Tim Lacault</h1>
          <p class="lede" v-reveal.rise="2">{{ t('Software engineer in Bordeaux. I build websites that feel alive.', 'Ingénieur logiciel à Bordeaux. Je construis des sites qui ont du vivant.') }}</p>
          <div class="actions" v-reveal.rise="3">
            <NuxtLink to="/contact" class="pill primary">{{ t('Work with me', 'Travaillons ensemble') }}</NuxtLink>
            <a href="#work" class="pill">{{ t('See the work', 'Voir le travail') }}</a>
          </div>
        </div>
        <a href="#work" class="cue chrome" :aria-label="t('Scroll to the work', 'Défiler vers le travail')">
          <span class="cue-line" aria-hidden="true" />{{ t('Scroll', 'Défiler') }}
        </a>
      </Win>

      <Win field="rings" class="avail" :order="1">
        <div class="avail-in">
          <h2 class="headline avail-h">{{ t('Open to work', 'Disponible') }}</h2>
          <ul class="avail-list">
            <li><b>{{ t('Internship, 4th year', 'Stage de 4e année') }}</b><span>{{ t('3-4 months, June to September', '3-4 mois, de juin à septembre') }}</span></li>
            <li><b>{{ t('End-of-studies internship', 'Stage de fin d’études') }}</b><span>{{ t('5-6 months, February to September', '5-6 mois, de février à septembre') }}</span></li>
            <li><b>{{ t('Freelance websites', 'Sites en freelance') }}</b><span>{{ t('Taking new projects', 'Nouveaux projets bienvenus') }}</span></li>
          </ul>
        </div>
      </Win>

      <Win class="now" :order="2">
        <div class="widget">
          <ClientOnly><p class="clock">{{ parisTime(presence.now) }}</p><template #fallback><p class="clock">&nbsp;</p></template></ClientOnly>
          <p class="chrome muted">
            <ClientOnly>Bordeaux · {{ parisStatus(presence.now, lang) }}</ClientOnly>
          </p>
        </div>
      </Win>

      <Win class="push" :order="3">
        <a :href="presence.github?.url ?? 'https://github.com/TLacault'" target="_blank" rel="noopener" class="widget">
          <svg class="gh" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 .3a12 12 0 0 0-3.8 23.38c.6.12.83-.26.83-.57L9 21.07c-3.34.72-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.08-.74.09-.73.09-.73 1.2.09 1.83 1.24 1.83 1.24 1.07 1.83 2.8 1.3 3.49 1 .1-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.14-.3-.54-1.52.1-3.18 0 0 1-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.28-1.55 3.29-1.23 3.29-1.23.64 1.66.24 2.88.12 3.18a4.65 4.65 0 0 1 1.23 3.22c0 4.61-2.8 5.63-5.48 5.92.42.36.81 1.1.81 2.22l-.01 3.29c0 .31.2.69.82.57A12 12 0 0 0 12 .3"/></svg>
          <ClientOnly>
            <p v-if="presence.github" class="push-t">{{ cap(eventText(presence.github, lang)) }}</p>
            <p v-else class="push-t">{{ t('Code on GitHub', 'Le code sur GitHub') }}</p>
            <p v-if="presence.github" class="chrome muted">{{ ago(presence.github.at, presence.now, lang) }}</p>
          </ClientOnly>
          <Arrow out class="go" />
        </a>
      </Win>
    </section>

    <!-- Selected work -->
    <header id="work" class="beat">
      <h2 class="display beat-h" v-reveal.rise>{{ t('Selected work', 'Projets choisis') }}</h2>
      <p class="beat-p" v-reveal.rise="1">{{ t('Built end to end: the product, the code and the servers it runs on.', 'Construits de bout en bout : le produit, le code et les serveurs qui le font tourner.') }}</p>
    </header>

    <section class="tiles project">
      <Win expand class="p-shot wide" :label="t('Open Badminton Records screenshot', 'Agrandir la capture de Badminton Records')">
        <img :src="badminton.images[0]" :alt="t('Badminton Records: a match with the live scoreboard over the video', 'Badminton Records : un match avec le score en direct sur la vidéo')" width="1600" height="907" loading="lazy">
      </Win>
      <Win class="p-info" :order="1">
        <div class="info">
          <p class="accent year">{{ badminton.year }}</p>
          <h3 class="headline title">{{ badminton.title }}</h3>
          <p class="chrome meta">{{ L(badminton.kind) }} · {{ L(badminton.role) }}</p>
          <p class="body">{{ L(badminton.tagline) }}</p>
          <ul class="stack chrome"><li v-for="s in badminton.stack" :key="s">{{ s }}</li></ul>
          <div class="links">
            <a :href="badminton.live" class="pill" target="_blank" rel="noopener">{{ t('Live site', 'Le site') }}<Arrow out /></a>
            <a :href="badminton.demo" class="pill" target="_blank" rel="noopener">{{ t('Demo', 'Démo') }}<Arrow out /></a>
          </div>
        </div>
      </Win>
      <Win v-for="(img, i) in badminton.images.slice(1, 4)" :key="img" expand class="p-third" :order="i" :label="t('Open screenshot', 'Agrandir la capture')">
        <img :src="img" alt="" width="1600" height="900" loading="lazy">
      </Win>
    </section>

    <section class="tiles project flip">
      <Win field="blobs" class="p-info" :order="0">
        <div class="info on-field">
          <p class="accent year">{{ mobilit.year }}</p>
          <h3 class="headline title">{{ mobilit.title }}</h3>
          <p class="chrome meta">{{ L(mobilit.kind) }} · {{ L(mobilit.role) }}</p>
          <p class="body">{{ L(mobilit.tagline) }}</p>
          <ul class="stack chrome"><li v-for="s in mobilit.stack" :key="s">{{ s }}</li></ul>
          <div class="links">
            <a :href="mobilit.live" class="pill" target="_blank" rel="noopener">{{ t('Live site', 'Le site') }}<Arrow out /></a>
            <a :href="mobilit.demo" class="pill" target="_blank" rel="noopener">{{ t('Demo', 'Démo') }}<Arrow out /></a>
          </div>
        </div>
      </Win>
      <Win expand class="p-shot wide" :order="1" :label="t('Open Mobilit\'Eirb screenshot', 'Agrandir la capture de Mobilit\'Eirb')">
        <img :src="mobilit.images[0]" :alt="t('Mobilit\'Eirb: a student mobility and the carbon footprint of each leg', 'Mobilit\'Eirb : une mobilité étudiante et l\'empreinte carbone de chaque étape')" width="1600" height="905" loading="lazy">
      </Win>
      <Win v-for="(img, i) in mobilit.images.slice(1, 3)" :key="img" expand class="p-half" :order="i" :label="t('Open screenshot', 'Agrandir la capture')">
        <img :src="img" alt="" width="1600" height="900" loading="lazy">
      </Win>
    </section>

    <section class="tiles">
      <Win field="fan" class="more" :order="0">
        <NuxtLink to="/projects" class="more-in">
          <span class="display more-h">{{ t('More projects', 'Plus de projets') }}</span>
          <span class="chrome more-k"><kbd>2</kbd>{{ t('Projects workspace', 'Espace Projets') }}<Arrow /></span>
        </NuxtLink>
      </Win>
    </section>

    <!-- Client sites -->
    <header class="beat">
      <h2 class="display beat-h" v-reveal.rise>{{ t('Sites for local businesses', 'Des sites pour les commerces du coin') }}</h2>
      <p class="beat-p" v-reveal.rise="1">
        {{ t(`Hair salons, bakeries, restaurants, a boxing club, plumbers: ${clients.length} sites, all live.`, `Coiffeurs, boulangeries, restaurants, un club de boxe, des plombiers : ${clients.length} sites, tous en ligne.`) }}
        <NuxtLink to="/freelance" class="inline">{{ t('Freelance', 'Freelance') }}<Arrow /></NuxtLink>
      </p>
    </header>

    <section class="tiles sites">
      <Win v-for="(c, i) in featured" :key="c.slug" class="site" :class="{ big: i === 0 }" :order="i">
        <a :href="c.url" target="_blank" rel="noopener" class="site-in">
          <img :src="`/clients/${c.slug}.webp`" :alt="t(`${c.name} website`, `Site de ${c.name}`)" width="960" height="540" loading="lazy">
          <span class="site-cap chrome"><b>{{ c.name }}</b> {{ L(c.trade) }}<Arrow out /></span>
        </a>
      </Win>
    </section>

    <!-- Close -->
    <section class="tiles">
      <Win field="arcs" class="close" :order="0">
        <div class="hero-in">
          <h2 class="display close-h" v-reveal.rise="1">{{ t('A project, or an internship?', 'Un projet, ou un stage ?') }}</h2>
          <p class="lede" v-reveal.rise="2">{{ t('Tell me about it. French or English, both work.', 'Parlez-m’en. En français ou en anglais.') }}</p>
          <div class="actions" v-reveal.rise="3">
            <NuxtLink to="/contact" class="pill primary">{{ t('Work with me', 'Travaillons ensemble') }}</NuxtLink>
            <a href="mailto:lacault.tim@gmail.com" class="pill">lacault.tim@gmail.com</a>
          </div>
        </div>
      </Win>
    </section>

    <footer class="foot chrome">
      <span>Tim Lacault · Bordeaux · 2026</span>
      <a href="/resume_tim_lacault.pdf" target="_blank">{{ t('Résumé (PDF)', 'CV (PDF)') }}</a>
    </footer>
  </div>
</template>

<style scoped>
.tiles { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: var(--gap); margin-bottom: var(--gap); }

/* First screen: fills the viewport exactly. */
.screen { height: calc(100dvh - var(--gap-out) * 2); grid-template-rows: repeat(6, minmax(0, 1fr)); }
.hero { grid-column: 1 / 9; grid-row: 1 / 7; }
.avail { grid-column: 9 / 13; grid-row: 1 / 5; }
.now { grid-column: 9 / 11; grid-row: 5 / 7; }
.push { grid-column: 11 / 13; grid-row: 5 / 7; }

.hero-in {
  position: relative; z-index: 1; height: 100%; display: grid; place-content: center; justify-items: center; gap: 22px;
  padding: 48px clamp(24px, 5vw, 72px); text-align: center;
}
.name { font-size: clamp(3.2rem, 7vw, 7.5rem); color: var(--key); }
.lede { max-width: 30ch; font-size: clamp(18px, 1.45vw, 22px); line-height: 1.35; color: var(--key); text-wrap: balance; }
/* Call to scroll: a drop running down a hairline, gone once the page moves (html.scrolled). */
.cue {
  position: absolute; z-index: 1; left: 50%; bottom: 22px; translate: -50% 0;
  display: flex; flex-direction: column; align-items: center; gap: 10px;
  color: var(--fg-2); text-decoration: none; transition: opacity .4s, translate .5s var(--ease-out);
}
.cue:hover { color: var(--fg); }
:global(html.scrolled .cue) { opacity: 0; translate: -50% 12px; pointer-events: none; }
.cue-line { position: relative; width: 1.5px; height: 46px; border-radius: 2px; background: rgb(255 255 255 / .14); overflow: hidden; }
.cue-line::after {
  content: ''; position: absolute; inset: 0 0 auto; height: 16px; border-radius: inherit;
  background: linear-gradient(transparent, var(--key));
  animation: cue-drop 1.9s var(--ease-io) infinite;
}
@keyframes cue-drop { from { translate: 0 -16px; } to { translate: 0 46px; } }
.cue { flex-direction: column-reverse; }
.actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin-top: 10px; }

.avail-in { height: 100%; display: flex; flex-direction: column; justify-content: flex-end; gap: 18px; padding: clamp(20px, 2vw, 30px); }
.avail-h { font-size: clamp(26px, 2.3vw, 36px); color: var(--key); }
.avail-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; }
.avail-list li { display: grid; gap: 2px; padding-top: 12px; border-top: 1px solid var(--hair); }
.avail-list b { font-weight: 700; font-size: 15.5px; }
.avail-list span { color: var(--fg-2); font-size: 14.5px; }
.widget { position: relative; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; gap: 6px; padding: 18px 20px; color: var(--fg); text-decoration: none; }
.clock { font-weight: 250; font-size: clamp(40px, 4.2vw, 64px); letter-spacing: -.05em; line-height: 1; font-variant-numeric: tabular-nums; }
.muted { color: var(--fg-2); }
.gh { position: absolute; top: 18px; left: 20px; width: 22px; height: 22px; color: var(--fg-2); }
.push-t { font-weight: 700; font-size: 15.5px; line-height: 1.3; text-wrap: balance; }
.go { position: absolute; top: 18px; right: 18px; width: 20px; height: 20px; color: var(--fg-2); transition: translate .3s var(--ease-out), color .2s; }
.push:hover .go { translate: 2px -2px; color: var(--fg); }

/* Beats: headings set straight on the wallpaper between window rows. */
.beat {
  display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: var(--gap); align-items: end;
  padding: clamp(140px, 22vh, 260px) clamp(8px, 2vw, 28px) clamp(36px, 5vh, 56px);
}
.beat-h { grid-column: 1 / 9; font-size: clamp(2.6rem, 5.6vw, 6rem); }
.beat-p { grid-column: 9 / 13; color: var(--fg-2); max-width: 36ch; text-wrap: pretty; }
.inline { display: inline-flex; align-items: center; gap: 4px; color: var(--fg); font-weight: 600; text-underline-offset: 4px; }
.inline svg { width: 16px; height: 16px; }

/* Projects: a wide shot and its info window, then a strip of screens. Mirrored for the next one. */
.project { margin-bottom: clamp(72px, 12vh, 140px); }
.wide { grid-column: 1 / 9; aspect-ratio: 16 / 9; }
.p-info { grid-column: 9 / 13; }
.flip .p-info { grid-column: 1 / 5; grid-row: 1; }
.flip .wide { grid-column: 5 / 13; }
.p-third { grid-column: span 4; aspect-ratio: 16 / 9; }
.p-half { grid-column: span 6; aspect-ratio: 16 / 9; }
.media img, .p-shot img, .p-third img, .p-half img { width: 100%; height: 100%; object-fit: cover; object-position: top; }
:deep(.win.full) img { object-fit: contain; object-position: center; background: var(--surface); transform: none !important; }

.info { height: 100%; display: flex; flex-direction: column; gap: 12px; padding: clamp(22px, 2.2vw, 34px); }
.year { font-size: clamp(56px, 6vw, 96px); color: var(--key); }
.title { font-weight: 800; font-size: clamp(28px, 2.6vw, 42px); line-height: 1; letter-spacing: -.035em; margin-top: auto; }
.meta { color: var(--fg-2); }
.body { font-size: 16px; color: var(--fg-2); text-wrap: pretty; }
.on-field .body, .on-field .meta { color: var(--fg); }
.stack { list-style: none; margin: 4px 0 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; }
.stack li { padding: 6px 11px; border-radius: 999px; background: var(--raised); }
.on-field .stack li { background: var(--scrim); }
.links { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
.links .pill { height: 42px; padding: 0 18px; font-size: 15px; }
.p-info .pill { background: var(--raised); }
.on-field .pill { background: var(--scrim); }

.more { grid-column: 1 / -1; height: clamp(180px, 26vh, 260px); }
.more-in { height: 100%; display: flex; align-items: center; justify-content: space-between; gap: 24px; padding: 0 clamp(24px, 4vw, 56px); color: var(--fg); text-decoration: none; }
.more-h { font-size: clamp(2.2rem, 4.4vw, 4.6rem); color: var(--key); }
.more-k { display: inline-flex; align-items: center; gap: 10px; padding: 12px 16px; border-radius: 999px; background: var(--scrim); }
.more-k svg { width: 18px; height: 18px; }
kbd { display: inline-grid; place-items: center; min-width: 24px; height: 24px; border-radius: 6px; background: var(--fg); color: #111; font: inherit; font-weight: 800; }

.sites { grid-template-rows: repeat(2, auto); }
.site { grid-column: span 3; aspect-ratio: 16 / 10; }
.site.big { grid-column: 1 / 7; grid-row: 1 / 3; aspect-ratio: auto; }
.site-in { display: block; height: 100%; color: var(--fg); text-decoration: none; }
.site-in img { width: 100%; height: 100%; object-fit: cover; object-position: top; transition: scale .6s var(--ease-out); }
.site-in:hover img { scale: 1.03; }
.site-cap {
  position: absolute; left: 12px; bottom: 12px; display: inline-flex; align-items: center; gap: 8px;
  padding: 9px 12px 9px 14px; border-radius: 999px; background: var(--scrim); color: var(--fg-2); max-width: calc(100% - 24px);
}
.site-cap b { color: var(--fg); font-weight: 700; }
.site-cap svg { width: 15px; height: 15px; }

.close { grid-column: 1 / -1; height: min(78vh, 720px); margin-top: clamp(140px, 22vh, 260px); }
.close-h { font-size: clamp(2.6rem, 5.6vw, 6rem); color: var(--key); max-width: 14ch; }

.foot { display: flex; justify-content: space-between; gap: 16px; padding: 18px clamp(8px, 2vw, 28px) 4px; color: var(--fg-2); }
.foot a { color: var(--fg); text-underline-offset: 4px; }

@media (max-width: 1023px) {
  .screen { grid-template-rows: repeat(6, minmax(0, 1fr)); }
  .hero { grid-column: 1 / -1; grid-row: 1 / 5; }
  .avail { grid-column: 1 / 7; grid-row: 5 / 7; }
  .now { grid-column: 7 / 10; grid-row: 5 / 7; }
  .push { grid-column: 10 / 13; grid-row: 5 / 7; }
  .wide, .flip .wide, .p-info, .flip .p-info { grid-column: 1 / -1; grid-row: auto; }
  .beat-h, .beat-p { grid-column: 1 / -1; }
  .site { grid-column: span 6; }
  .site.big { grid-column: 1 / -1; grid-row: auto; aspect-ratio: 16 / 10; }
}
@media (max-width: 767px) {
  .screen { height: auto; display: flex; flex-direction: column; }
  .hero { height: 82svh; }
  .avail { min-height: 52svh; }
  .now, .push { height: 150px; }
  .screen { display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: none; }
  .hero, .avail { grid-column: 1 / -1; grid-row: auto; }
  .now { grid-column: 1; grid-row: auto; }
  .push { grid-column: 2; grid-row: auto; }
  .p-third, .p-half { grid-column: span 12; }
  .more-in { flex-direction: column; align-items: start; justify-content: center; }
  .site { grid-column: 1 / -1; }
}
</style>
