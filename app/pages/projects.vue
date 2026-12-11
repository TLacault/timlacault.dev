<script setup lang="ts">
import gsap from 'gsap'
import type Lenis from 'lenis'
import { projects, side } from '~/data/projects'

// Workspace 2, Projects. First screen: the hello, an index of every project (jumps to it), the stack Tim
// reaches for, and his latest push. Then each featured project as a chapter: wide shot and card, what it is
// and how it's built in two windows, then three more screens. Then the smaller builds, each in its own field.
const { t, L, lang } = useLang()
useHead({ title: () => t('Projects · Tim Lacault', 'Projets · Tim Lacault') })
const presence = usePresence()

const FIELDS = ['pebbles', 'pool', 'rings'] as const
const SIDE_FIELDS = ['rings', 'pool', 'pebbles', 'blobs'] as const // shapes kept to the right and top, clear of the text
const all = [...projects.map((p) => ({ slug: p.slug, title: p.title, kind: p.kind })), ...side.map((s) => ({ slug: s.slug, title: s.title, kind: s.kind }))]
const stack = ['Nuxt', 'Vue', 'TypeScript', 'Node', 'PostgreSQL', 'Supabase', 'Docker', 'GSAP', 'three.js', 'React', 'Svelte', 'C++']
// How Claude sits in Tim's work. Icons: Lucide (ISC).
const ai: { i: string[], t: string, d: { en: string, fr: string } }[] = [
  { t: 'Skills', d: { en: 'Audit, build, review, ship', fr: 'Audit, build, revue, mise en ligne' },
    i: ['M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z', 'M20 2v4', 'M22 4h-4', 'M2 20a2 2 0 1 0 4 0a2 2 0 1 0 -4 0'] },
  { t: 'RAG', d: { en: 'Over my notes and my code', fr: 'Sur mes notes et mon code' },
    i: ['M3 5a9 3 0 1 0 18 0a9 3 0 1 0 -18 0', 'M3 5V19A9 3 0 0 0 21 19V5', 'M3 12A9 3 0 0 0 21 12'] },
  { t: 'Second brain', d: { en: 'My Obsidian vault, kept by Claude', fr: 'Mon vault Obsidian, tenu par Claude' },
    i: ['M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z', 'M9 13a4.5 4.5 0 0 0 3-4', 'M6.003 5.125A3 3 0 0 0 6.401 6.5', 'M3.477 10.896a4 4 0 0 1 .585-.396', 'M6 18a4 4 0 0 1-1.967-.516', 'M12 13h4', 'M12 18h6a2 2 0 0 1 2 2v1', 'M12 8h8', 'M16 8V5a2 2 0 0 1 2-2', 'M15.5 13a0.5 0.5 0 1 0 1 0a0.5 0.5 0 1 0 -1 0', 'M17.5 3a0.5 0.5 0 1 0 1 0a0.5 0.5 0 1 0 -1 0', 'M19.5 21a0.5 0.5 0 1 0 1 0a0.5 0.5 0 1 0 -1 0', 'M19.5 8a0.5 0.5 0 1 0 1 0a0.5 0.5 0 1 0 -1 0'] },
  { t: 'Jarvis', d: { en: 'My desktop assistant', fr: 'Mon assistant de bureau' },
    i: ['M12 8V4H8', 'M6 8h12a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-8a2 2 0 0 1 2 -2z', 'M2 14h2', 'M20 14h2', 'M15 13v2', 'M9 13v2'] },
]
const pad = (i: number) => String(i + 1).padStart(2, '0')
const sectionOf = (p: (typeof projects)[number], en: string) => p.sections.find((s) => s.title.en === en)

function jump(slug: string) {
  const el = document.getElementById(slug)
  if (!el) return
  const lenis = useNuxtApp().$lenis as Lenis | null
  lenis ? lenis.scrollTo(el, { offset: -16, duration: 1.4 }) : el.scrollIntoView({ behavior: 'smooth' })
}

// Parallax: screenshots sit a little larger than their windows and slide inside them as the page scrolls.
const root = useTemplateRef<HTMLElement>('root')
useGsap(root, (mm) => {
  mm.add(MOTION_OK, () => {
    for (const img of root.value!.querySelectorAll<HTMLElement>('.shot img')) {
      gsap.fromTo(img, { yPercent: -4, scale: 1.1 }, { yPercent: 4, scale: 1.1, ease: 'none', scrollTrigger: { trigger: img.closest('.win'), start: 'top bottom', end: 'bottom top', scrub: true } })
    }
  })
})
const cap = (x: string) => x[0]!.toUpperCase() + x.slice(1)
</script>

<template>
  <div ref="root" class="pj">
    <section class="screen">
      <Win field="arcs" class="hello" active cover>
        <Mark3D :ramp="workspaces[1]!.ramp" mode="hero" aside />
        <div class="hello-in">
          <p class="chrome eyebrow" v-reveal.rise="0">{{ t('Projects', 'Projets') }} · {{ all.length }}</p>
          <h1 class="display hello-h" v-reveal.rise="1">{{ t('Built for my club, my school, and me.', 'Construits pour mon club, mon école, et moi.') }}</h1>
          <p class="lede" v-reveal.rise="2">{{ t('A startup, side projects, a hackathon and the tools I use every day. Built end to end.', 'Une startup, des projets perso, un hackathon et les outils dont je me sers chaque jour. Construits de bout en bout.') }}</p>
        </div>
      </Win>

      <Win field="pool" class="index" :order="1">
        <nav class="index-in" :aria-label="t('All projects', 'Tous les projets')">
          <p class="chrome lab">{{ t('Index', 'Sommaire') }}</p>
          <ol class="idx">
            <li v-for="(p, i) in all" :key="p.slug">
              <a :href="`#${p.slug}`" @click.prevent="jump(p.slug)">
                <span class="n accent">{{ pad(i) }}</span>
                <span class="nm">{{ p.title }}<small class="chrome">{{ L(p.kind) }}</small></span>
                <Arrow class="go" />
              </a>
            </li>
          </ol>
        </nav>
      </Win>

      <Win class="ai" :order="2">
        <div class="ai-in">
          <p class="chrome lab">{{ t('How I work with AI', 'Comment je travaille avec l’IA') }}</p>
          <ul class="ai-list">
            <li v-for="a in ai" :key="a.t">
              <span class="ai-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path v-for="d in a.i" :key="d" :d="d" /></svg></span>
              <span class="ai-t">{{ a.t }}<small class="chrome">{{ L(a.d) }}</small></span>
            </li>
          </ul>
        </div>
      </Win>

      <Win class="tools" :order="3">
        <div class="tools-in">
          <p class="chrome lab">{{ t('What I reach for', 'Ce que j’utilise') }}</p>
          <ul class="marks">
            <li v-for="s in stack" :key="s" :title="s">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" :d="TECH[s]" /></svg>
              <span class="chrome">{{ s }}</span>
            </li>
          </ul>
        </div>
      </Win>

      <Win field="rings" class="push" :order="4">
        <a :href="presence.github?.url ?? 'https://github.com/TLacault'" target="_blank" rel="noopener" class="push-in">
          <svg class="gh" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" :d="SOCIAL.github" /></svg>
          <p class="chrome lab">{{ t('Latest push', 'Dernier push') }}</p>
          <ClientOnly>
            <p v-if="presence.github" class="push-t">{{ cap(eventText(presence.github, lang)) }}</p>
            <p v-else class="push-t">{{ t('Code on GitHub', 'Le code sur GitHub') }}</p>
            <p v-if="presence.github" class="chrome muted">{{ ago(presence.github.at, presence.now, lang) }}</p>
          </ClientOnly>
          <Arrow out class="out" />
        </a>
      </Win>
    </section>

    <!-- Featured -->
    <article v-for="(p, i) in projects" :id="p.slug" :key="p.slug" class="chapter" :class="{ flip: i % 2 }">
      <header class="ch-head">
        <span class="accent ch-n" v-reveal.rise>{{ pad(i) }}</span>
        <h2 class="display ch-t" v-reveal.rise="1">{{ p.title }}</h2>
      </header>
      <div class="tiles">
        <Win class="shot wide" :order="0">
          <div class="zoom"><img :src="p.images[0]" :alt="t(`${p.title}, main screen`, `${p.title}, écran principal`)" width="1600" height="900" loading="lazy"></div>
        </Win>
        <Win :field="FIELDS[i % 3]" class="card" :order="1"><ProjectInfo :p="p" /></Win>

        <Win class="text" :order="0">
          <div class="text-in">
            <p class="chrome lab">{{ L(p.sections[0]!.title) }}</p>
            <p class="lead">{{ L(p.sections[0]!.body!) }}</p>
            <template v-if="sectionOf(p, 'Architecture')">
              <p class="chrome lab sub">{{ t('Architecture', 'Architecture') }}</p>
              <p class="para">{{ L(sectionOf(p, 'Architecture')!.body!) }}</p>
            </template>
          </div>
        </Win>
        <Win class="text" :order="1">
          <div class="text-in">
            <p class="chrome lab">{{ L((sectionOf(p, 'The hard parts') ?? sectionOf(p, 'What it does'))!.title) }}</p>
            <ol class="points">
              <li v-for="(pt, k) in (sectionOf(p, 'The hard parts') ?? sectionOf(p, 'What it does'))!.points" :key="k"><span class="accent pn">{{ pad(k) }}</span>{{ L(pt) }}</li>
            </ol>
          </div>
        </Win>

        <Win v-for="(img, k) in p.images.slice(1, 4)" :key="img" class="shot third" :order="k">
          <div class="zoom"><img :src="img" alt="" width="1600" height="900" loading="lazy"></div>
        </Win>
      </div>
    </article>

    <!-- Smaller builds -->
    <header class="beat">
      <h2 class="display beat-h" v-reveal.rise>{{ t('Smaller builds', 'Plus petits projets') }}</h2>
      <p class="beat-p" v-reveal.rise="1">{{ t('A party game, a hackathon, a course I wrote for myself, and the dashboard I start my days on.', 'Un jeu de soirée, un hackathon, un cours écrit pour moi, et le tableau de bord sur lequel je commence mes journées.') }}</p>
    </header>
    <section class="tiles sides">
      <Win v-for="(s, i) in side" :id="s.slug" :key="s.slug" :field="SIDE_FIELDS[i]" class="side" :order="i">
        <div class="side-in">
          <div class="side-top">
            <span class="accent side-n">{{ pad(projects.length + i) }}</span>
            <span class="chrome side-k">{{ L(s.kind) }} · {{ s.year }}</span>
          </div>
          <h3 class="side-t">{{ s.title }}</h3>
          <p class="side-p">{{ L(s.tagline) }}</p>
          <div class="side-foot">
            <Stack :items="s.stack" />
            <a v-if="s.link" :href="s.link" class="pill accent" target="_blank" rel="noopener">{{ t('See it', 'Voir') }}<Arrow out /></a>
          </div>
        </div>
      </Win>
    </section>
  </div>
</template>

<style scoped>
.tiles { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: var(--gap); }
.lab { color: var(--fg-2); }

/* First screen */
.screen {
  display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); grid-template-rows: repeat(6, minmax(0, 1fr));
  gap: var(--gap); height: calc(100dvh - var(--gap-out) * 2); min-height: 680px;
}
.hello { grid-column: 1 / 9; grid-row: 1 / 5; }
.index { grid-column: 9 / 13; grid-row: 1 / 5; }
.ai { grid-column: 9 / 13; grid-row: 5 / 7; }
.tools { grid-column: 1 / 6; grid-row: 5 / 7; }
.push { grid-column: 6 / 9; grid-row: 5 / 7; }
.hello-in { position: relative; z-index: 1; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: start; gap: 18px; padding: clamp(24px, 3vw, 44px); }
.eyebrow { color: var(--fg-2); margin-bottom: auto; }
.hello-h { font-size: clamp(2.8rem, 5.4vw, 6.2rem); color: var(--key); max-width: 13ch; }
.lede { max-width: 44ch; font-size: clamp(17px, 1.3vw, 20px); line-height: 1.4; text-wrap: pretty; }

.index-in { height: 100%; display: flex; flex-direction: column; gap: 14px; padding: clamp(18px, 1.8vw, 26px); }
.idx { list-style: none; margin: 0; padding: 0; display: grid; flex: 1; align-content: space-between; }
.idx a {
  display: grid; grid-template-columns: 34px 1fr auto; align-items: center; gap: 10px; padding: 10px 12px; margin: 0 -12px;
  border-radius: 12px; color: var(--fg); text-decoration: none; transition: background-color .25s;
}
.idx a:hover { background: var(--raised); }
.n { font-size: 15px; color: var(--key); font-variant-numeric: tabular-nums; }
.nm { display: grid; gap: 2px; font-weight: 700; font-size: clamp(15px, 1.15vw, 18px); letter-spacing: -.01em; }
.nm small { color: var(--fg-2); font-weight: 500; }
.go { width: 18px; height: 18px; color: var(--fg-2); opacity: 0; translate: -6px 0; transition: opacity .25s, translate .35s var(--ease-out), color .25s; }
.idx a:hover .go { opacity: 1; translate: 0 0; color: var(--key); }

.tools-in { height: 100%; display: flex; flex-direction: column; gap: 14px; padding: clamp(18px, 1.8vw, 26px); }
/* Rows share the window's height, so the tiles never push past its bottom padding. */
.marks { flex: 1; min-height: 0; list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(6, 1fr); grid-auto-rows: 1fr; gap: 8px; }
.marks li { position: relative; display: grid; place-items: center; min-height: 0; border-radius: 12px; background: var(--raised); color: var(--fg-2); transition: color .25s, background-color .25s, scale .3s var(--ease-out); }
.marks li:hover { color: var(--key); background: var(--raised-2); scale: 1.06; }
.marks svg { width: 42%; height: 42%; max-width: 40px; }
.marks span { position: absolute; bottom: calc(100% + 6px); left: 50%; translate: -50% 4px; padding: 5px 9px; border-radius: 8px; background: var(--fg); color: #111; white-space: nowrap; opacity: 0; pointer-events: none; transition: opacity .2s, translate .25s var(--ease-out); }
.marks li:hover span { opacity: 1; translate: -50% 0; }

.ai-in { height: 100%; display: flex; flex-direction: column; gap: 12px; padding: clamp(18px, 1.8vw, 26px); }
.ai-list { list-style: none; margin: 0; padding: 0; display: grid; flex: 1; align-content: space-between; gap: 8px; }
.ai-list li { display: grid; grid-template-columns: 34px 1fr; align-items: center; gap: 12px; }
.ai-ico { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 10px; background: var(--raised); color: var(--key); transition: background-color .25s, color .25s, rotate .4s var(--ease-out); }
.ai-list li:hover .ai-ico { background: var(--key); color: #111; rotate: -6deg; }
.ai-ico svg { width: 18px; height: 18px; }
.ai-t { display: grid; gap: 1px; font-weight: 700; font-size: 15px; letter-spacing: -.01em; line-height: 1.2; }
.ai-t small { color: var(--fg-2); font-weight: 500; }
.push-in { position: relative; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; gap: 6px; padding: clamp(18px, 1.8vw, 26px); color: var(--fg); text-decoration: none; }
.gh { position: absolute; top: clamp(18px, 1.8vw, 26px); left: clamp(18px, 1.8vw, 26px); width: 22px; height: 22px; }
.out { position: absolute; top: clamp(18px, 1.8vw, 26px); right: clamp(18px, 1.8vw, 26px); width: 18px; height: 18px; color: var(--fg-2); transition: translate .35s var(--ease-out), color .25s; }
.push-in:hover .out { translate: 2px -2px; color: var(--fg); }
.push-t { font-weight: 700; font-size: clamp(16px, 1.25vw, 19px); line-height: 1.25; }
.muted { color: var(--fg-2); }

/* Chapters */
.chapter { margin-top: clamp(140px, 22vh, 260px); }
.ch-head { display: flex; align-items: baseline; gap: clamp(14px, 2vw, 28px); padding: 0 4px clamp(24px, 4vh, 44px); }
.ch-n { font-size: clamp(40px, 4vw, 64px); color: var(--key); }
.ch-t { font-size: clamp(2.6rem, 5.6vw, 6rem); }
.wide { grid-column: 1 / 9; aspect-ratio: 16 / 9; }
.card { grid-column: 9 / 13; }
.flip .card { grid-column: 1 / 5; grid-row: 1; }
.flip .wide { grid-column: 5 / 13; }
.text { grid-column: span 6; }
.third { grid-column: span 4; aspect-ratio: 16 / 9; }
.shot img { width: 100%; height: 100%; object-fit: cover; object-position: top; }
.zoom { height: 100%; transition: scale .9s var(--ease-out); }
.shot:hover .zoom { scale: 1.05; }
.text-in { height: 100%; display: flex; flex-direction: column; gap: 14px; padding: clamp(22px, 2.4vw, 36px); }
.lead { font-size: clamp(18px, 1.4vw, 22px); line-height: 1.45; text-wrap: pretty; }
.sub { margin-top: 10px; }
.para { color: var(--fg-2); text-wrap: pretty; }
.points { list-style: none; margin: 0; padding: 0; display: grid; gap: 14px; }
.points li { display: grid; grid-template-columns: 30px 1fr; gap: 8px; padding-top: 14px; border-top: 1px solid var(--hair); color: var(--fg); text-wrap: pretty; }
.pn { font-size: 14px; color: var(--key); padding-top: 3px; }

/* Smaller builds */
.beat { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: var(--gap); align-items: end; padding: clamp(140px, 22vh, 260px) 4px clamp(28px, 5vh, 56px); }
.beat-h { grid-column: 1 / 9; font-size: clamp(2.6rem, 5.6vw, 6rem); }
.beat-p { grid-column: 9 / 13; color: var(--fg-2); max-width: 36ch; text-wrap: pretty; }
.side { grid-column: span 6; min-height: clamp(340px, 46vh, 460px); }
.side-in { position: relative; z-index: 1; height: 100%; display: flex; flex-direction: column; gap: 14px; padding: clamp(22px, 2.4vw, 36px); }
.side-top { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.side-n { font-size: clamp(40px, 3.6vw, 60px); color: var(--key); }
.side-k { color: var(--fg); text-align: right; }
.side-t { margin-top: auto; font-weight: 800; font-size: clamp(30px, 2.8vw, 46px); line-height: 1.06; letter-spacing: -.035em; }
.side-p { max-width: 46ch; text-wrap: pretty; }
.side-foot { display: flex; flex-wrap: wrap; align-items: end; justify-content: space-between; gap: 12px; }

@media (max-width: 1023px) {
  .screen { height: auto; min-height: 0; grid-template-rows: none; }
  .hello { grid-column: 1 / -1; grid-row: auto; height: 64vh; }
  .index { grid-column: 1 / -1; grid-row: auto; }
  .ai { grid-column: 1 / -1; grid-row: auto; }
  .marks li { aspect-ratio: 1; }
  .tools { grid-column: 1 / 8; grid-row: auto; }
  .push { grid-column: 8 / -1; grid-row: auto; min-height: 200px; }
  .wide, .card, .flip .wide, .flip .card, .text { grid-column: 1 / -1; grid-row: auto; }
  .third { grid-column: span 6; }
  .beat-h, .beat-p { grid-column: 1 / -1; }
  .side { grid-column: 1 / -1; }
}
@media (max-width: 767px) {
  .tools, .push { grid-column: 1 / -1; }
  .third { grid-column: 1 / -1; }
  .third:nth-child(n + 7) { display: none; }
}
</style>
