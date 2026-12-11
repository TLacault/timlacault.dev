<script setup lang="ts">
import gsap from 'gsap'
import type Lenis from 'lenis'
import { bespoke, clients } from '~/data/projects'
import type { Txt } from '~/composables/useLang'

// Workspace 3, Freelance: websites for shops and trades. First screen: the offer, how many sites are live
// (counts up), the trades they're for, and the demo-before-you-sign promise. Then what you get, how it goes
// (a line draws through the four steps as you scroll), every site in the carousel, and a bespoke build.
const { t, L } = useLang()
useHead(() => ({
  title: t('Freelance · Tim Lacault', 'Freelance · Tim Lacault'),
  meta: [{ name: 'description', content: t('I design and build websites for shops and trades in Bordeaux. Your real photos, prices and reviews.', 'Je conçois et je code des sites pour les commerces et les artisans de Bordeaux. Vos vraies photos, vos vrais prix, vos vrais avis.') }],
}))

// Trades, most common first.
const trades = computed(() => {
  const m = new Map<string, { label: Txt, n: number }>()
  for (const c of clients) { const k = c.trade.en; m.set(k, { label: c.trade, n: (m.get(k)?.n ?? 0) + 1 }) }
  return [...m.values()].sort((a, b) => b.n - a.n)
})
// The trades as three endless rows of cards, alternating direction. Each row is drawn twice so the loop is seamless.
const tradeRows = computed(() => [0, 1, 2].map((r) => trades.value.filter((_, i) => i % 3 === r)))
// Trade icons, keyed by the English label (Lucide shapes, ISC licence). Unknown trades get the shop.
const TRADE: Record<string, string[]> = {
  'Hair salon': ['M3 6a3 3 0 1 0 6 0a3 3 0 1 0 -6 0', 'M8.12 8.12 12 12', 'M20 4 8.12 15.88', 'M3 18a3 3 0 1 0 6 0a3 3 0 1 0 -6 0', 'M14.8 14.8 20 20'],
  'Barber': ['M5.42 9.42 8 12', 'M2 8a2 2 0 1 0 4 0a2 2 0 1 0 -4 0', 'm14 6-8.58 8.58', 'M2 16a2 2 0 1 0 4 0a2 2 0 1 0 -4 0', 'M10.8 14.8 14 18', 'M16 12h-2', 'M22 12h-2'],
  'Restaurant': ['M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2', 'M7 2v20', 'M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7'],
  'Bakery': ['M10.2 18H4.774a1.5 1.5 0 0 1-1.352-.97 11 11 0 0 1 .132-6.487', 'M18 10.2V4.774a1.5 1.5 0 0 0-.97-1.352 11 11 0 0 0-6.486.132', 'M18 5a4 3 0 0 1 4 3 2 2 0 0 1-2 2 10 10 0 0 0-5.139 1.42', 'M5 18a3 4 0 0 0 3 4 2 2 0 0 0 2-2 10 10 0 0 1 1.42-5.14', 'M8.709 2.554a10 10 0 0 0-6.155 6.155 1.5 1.5 0 0 0 .676 1.626l9.807 5.42a2 2 0 0 0 2.718-2.718l-5.42-9.807a1.5 1.5 0 0 0-1.626-.676'],
  'Beauty institute': ['M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z', 'M20 2v4', 'M22 4h-4', 'M2 20a2 2 0 1 0 4 0a2 2 0 1 0 -4 0'],
  'Indoor cycling': ['M15 17.5a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0', 'M2 17.5a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0', 'M14 5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0', 'M12 17.5V14l-3-3 4-3 2 3h2'],
  'Brasserie': ['M17 11h1a3 3 0 0 1 0 6h-1', 'M9 12v6', 'M13 12v6', 'M14 7.5c-1 0-1.44.5-3 .5s-2-.5-3-.5-1.72.5-2.5.5a2.5 2.5 0 0 1 0-5c.78 0 1.57.5 2.5.5S9.44 2 11 2s2 1.5 3 1.5 1.72-.5 2.5-.5a2.5 2.5 0 0 1 0 5c-.78 0-1.5-.5-2.5-.5Z', 'M5 8v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8'],
  'Boxing club': ['M12.035 17.012a3 3 0 0 0-3-3l-.311-.002a.72.72 0 0 1-.505-1.229l1.195-1.195A2 2 0 0 1 10.828 11H12a2 2 0 0 0 0-4H9.243a3 3 0 0 0-2.122.879l-2.707 2.707A4.83 4.83 0 0 0 3 14a8 8 0 0 0 8 8h2a8 8 0 0 0 8-8V7a2 2 0 1 0-4 0v2a2 2 0 1 0 4 0', 'M13.888 9.662A2 2 0 0 0 17 8V5A2 2 0 1 0 13 5', 'M9 5A2 2 0 1 0 5 5V10', 'M9 7V4A2 2 0 1 1 13 4V7.268'],
  'Board-game café': ['M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2z', 'M16 8h.01', 'M8 8h.01', 'M8 16h.01', 'M16 16h.01', 'M12 12h.01'],
  'Nail salon': ['m14.622 17.897-10.68-2.913', 'M18.376 2.622a1 1 0 1 1 3.002 3.002L17.36 9.643a.5.5 0 0 0 0 .707l.944.944a2.41 2.41 0 0 1 0 3.408l-.944.944a.5.5 0 0 1-.707 0L8.354 7.348a.5.5 0 0 1 0-.707l.944-.944a2.41 2.41 0 0 1 3.408 0l.944.944a.5.5 0 0 0 .707 0z', 'M9 8c-1.804 2.71-3.97 3.46-6.583 3.948a.507.507 0 0 0-.302.819l7.32 8.883a1 1 0 0 0 1.185.204C12.735 20.405 16 16.792 16 15'],
  'Plumbing and heating': ['M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4'],
  'Grill': ['M16.4 13.7A6.5 6.5 0 1 0 6.28 6.6c-1.1 3.13-.78 3.9-3.18 6.08A3 3 0 0 0 5 18c4 0 8.4-1.8 11.4-4.3', 'm18.5 6 2.19 4.5a6.48 6.48 0 0 1-2.29 7.2C15.4 20.2 11 22 7 22a3 3 0 0 1-2.68-1.66L2.4 16.5', 'M10 8.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0'],
  'Gym': ['M17.596 12.768a2 2 0 1 0 2.829-2.829l-1.768-1.767a2 2 0 0 0 2.828-2.829l-2.828-2.828a2 2 0 0 0-2.829 2.828l-1.767-1.768a2 2 0 1 0-2.829 2.829z', 'm2.5 21.5 1.4-1.4', 'm20.1 3.9 1.4-1.4', 'M5.343 21.485a2 2 0 1 0 2.829-2.828l1.767 1.768a2 2 0 1 0 2.829-2.829l-6.364-6.364a2 2 0 1 0-2.829 2.829l1.768 1.767a2 2 0 0 0-2.828 2.829z', 'm9.6 14.4 4.8-4.8'],
  'Plumber': ['M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z'],
  'Snack bar': ['m2.37 11.223 8.372-6.777a2 2 0 0 1 2.516 0l8.371 6.777', 'M21 15a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1h-5.25', 'M3 15a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h9', 'm6.67 15 6.13 4.6a2 2 0 0 0 2.8-.4l3.15-4.2', 'M3 11h18a1 1 0 0 1 1 1v2a1 1 0 0 1 -1 1h-18a1 1 0 0 1 -1 -1v-2a1 1 0 0 1 1 -1z'],
  shop: ['M15 21v-5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5', 'M17.774 10.31a1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.451 0 1.12 1.12 0 0 0-1.548 0 2.5 2.5 0 0 1-3.452 0 1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.77-3.248l2.889-4.184A2 2 0 0 1 7 2h10a2 2 0 0 1 1.653.873l2.895 4.192a2.5 2.5 0 0 1-3.774 3.244', 'M4 10.95V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8.05'],
}

const ICON = {
  hand: 'M8 11V5.5a1.5 1.5 0 0 1 3 0V10m0-1.5V4a1.5 1.5 0 0 1 3 0v6m0-4.5a1.5 1.5 0 0 1 3 0V12m0-3.5a1.5 1.5 0 0 1 3 0V15a6.5 6.5 0 0 1-6.5 6.5h-1.2a6 6 0 0 1-4.6-2.2L4.4 15.4a1.6 1.6 0 0 1 2.3-2.2L8 14.5',
  photo: 'M4 5.5h16A1.5 1.5 0 0 1 21.5 7v10a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 17V7A1.5 1.5 0 0 1 4 5.5Zm-1.5 10 5-5 4 4 3-3 7 7M15.5 9.5h.01',
  phone: 'M7.5 2.5h9A1.5 1.5 0 0 1 18 4v16a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 20V4a1.5 1.5 0 0 1 1.5-1.5ZM11 18.5h2',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Zm9.5 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
}
const offer: { t: Txt, d: Txt, i: keyof typeof ICON }[] = [
  { i: 'hand', t: { en: 'Built by hand', fr: 'Fait à la main' }, d: { en: 'No bought template: every site is designed and coded for your trade and your neighbourhood.', fr: 'Pas de modèle acheté : chaque site est dessiné et codé pour votre métier et votre quartier.' } },
  { i: 'photo', t: { en: 'Your real content', fr: 'Votre vrai contenu' }, d: { en: 'Your photos, prices, opening hours and reviews, taken from your booking page or Google.', fr: 'Vos photos, vos tarifs, vos horaires et vos avis, repris de votre page de réservation ou de Google.' } },
  { i: 'phone', t: { en: 'Made for phones', fr: 'Pensé pour le téléphone' }, d: { en: 'Your customers find you on their phone. Booking, calling or getting directions takes one tap.', fr: 'Vos clients vous trouvent sur mobile. Réserver, appeler ou venir se fait en un geste.' } },
  { i: 'eye', t: { en: 'A demo before you sign', fr: 'Une démo avant de signer' }, d: { en: 'You see your site online, with your content, before you commit to anything.', fr: 'Vous voyez votre site en ligne, avec votre contenu, avant de vous engager.' } },
]
const steps: { t: Txt, d: Txt }[] = [
  { t: { en: 'I look at your business', fr: 'Je regarde votre activité' }, d: { en: 'Your current page, your reviews, your competitors, what your customers search for.', fr: 'Votre page actuelle, vos avis, vos concurrents, ce que vos clients cherchent.' } },
  { t: { en: 'I build a demo', fr: 'Je construis une démo' }, d: { en: 'A real site online, with your photos and prices, that you can open on your phone.', fr: 'Un vrai site en ligne, avec vos photos et vos prix, que vous pouvez ouvrir sur votre téléphone.' } },
  { t: { en: 'We adjust it together', fr: 'On ajuste ensemble' }, d: { en: 'Words, colours, sections: we change it until it feels like you.', fr: 'Textes, couleurs, sections : on corrige jusqu’à ce que ce soit vous.' } },
  { t: { en: 'It goes live', fr: 'Mise en ligne' }, d: { en: 'On your own domain, ready for your customers.', fr: 'Sur votre nom de domaine, prêt à recevoir vos clients.' } },
]

const jump = (id: string) => {
  const el = document.getElementById(id)
  const lenis = useNuxtApp().$lenis as Lenis | null
  if (el) lenis ? lenis.scrollTo(el, { offset: -16, duration: 1.4 }) : el.scrollIntoView({ behavior: 'smooth' })
}

// Motion: the count runs up once the page is ready; the steps' line draws with the scroll; screenshots parallax.
const root = useTemplateRef<HTMLElement>('root')
const count = ref(clients.length)
useGsap(root, (mm) => {
  mm.add(MOTION_OK, () => {
    const c = { v: 0 }
    count.value = 0
    const run = () => gsap.to(c, { v: clients.length, duration: 1.6, ease: 'expo.out', delay: 0.5, onUpdate: () => { count.value = Math.round(c.v) } })
    document.documentElement.classList.contains('loading') ? addEventListener('tl:ready', run, { once: true }) : run()
    gsap.fromTo('.rail-fill', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.steps', start: 'top 75%', end: 'bottom 55%', scrub: true } })
    for (const [i, s] of gsap.utils.toArray<HTMLElement>('.step').entries()) {
      gsap.fromTo(s, { '--lit': 0 }, { '--lit': 1, ease: 'none', scrollTrigger: { trigger: '.steps', start: `top+=${i * 18}% 75%`, end: `top+=${i * 18 + 10}% 75%`, scrub: true } })
    }
    for (const img of root.value!.querySelectorAll<HTMLElement>('.shot img')) {
      gsap.fromTo(img, { yPercent: -4, scale: 1.1 }, { yPercent: 4, scale: 1.1, ease: 'none', scrollTrigger: { trigger: img.closest('.win'), start: 'top bottom', end: 'bottom top', scrub: true } })
    }
  })
})
</script>

<template>
  <div ref="root" class="fl">
    <section class="screen">
      <Win field="arcs" class="hello" active cover>
        <Mark3D :ramp="workspaces[2]!.ramp" mode="hero" aside />
        <div class="hello-in">
          <p class="chrome eyebrow" v-reveal.rise="0">{{ t('Freelance · Bordeaux and beyond', 'Freelance · Bordeaux et ailleurs') }}</p>
          <h1 class="display hello-h" v-reveal.rise="1">{{ t('Your site, by hand.', 'Votre site, fait main.') }}</h1>
          <p class="lede" v-reveal.rise="2">{{ t('I design and build websites for shops and trades. Your real photos, your real prices, your real reviews.', 'Je conçois et je code des sites pour les commerces et les artisans. Vos vraies photos, vos vrais prix, vos vrais avis.') }}</p>
          <div class="actions" v-reveal.rise="3">
            <button class="pill primary" type="button" @click="openCal">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" :d="SOCIAL.cal" /></svg>
              {{ t('Book a call', 'Réserver un appel') }}
            </button>
            <NuxtLink to="/contact" class="pill">{{ t('Write to me', 'M’écrire') }}<Arrow /></NuxtLink>
          </div>
        </div>
      </Win>

      <Win field="rings" class="live" :order="1">
        <a href="#sites" class="live-in" @click.prevent="jump('sites')">
          <p class="chrome lab"><span class="pip" />{{ t('Online right now', 'En ligne en ce moment') }}</p>
          <p class="accent big">{{ count }}</p>
          <p class="live-t">{{ t('sites for local businesses', 'sites pour des commerces') }}<Arrow class="down" /></p>
        </a>
      </Win>

      <Win class="trades" :order="2">
        <div class="trades-in">
          <p class="chrome lab">{{ t('For', 'Pour') }}</p>
          <div class="rows">
            <div v-for="(row, r) in tradeRows" :key="r" class="row" :class="{ rev: r % 2 }" :style="{ '--dur': `${row.length * 7}s` }">
              <ul v-for="copy in 2" :key="copy" class="belt" :aria-hidden="copy === 2 || undefined">
                <li v-for="tr in row" :key="tr.label.en" class="trade">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path v-for="d in TRADE[tr.label.en] ?? TRADE.shop" :key="d" :d="d" /></svg>
                  <span>{{ L(tr.label) }}</span>
                  <b v-if="tr.n > 1">{{ tr.n }}</b>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </Win>

      <Win field="fan" class="demo" :order="3">
        <a href="#how" class="demo-in" @click.prevent="jump('how')">
          <p class="chrome lab">{{ t('How it starts', 'Comment ça commence') }}</p>
          <p class="demo-t">{{ t('You see your site online before you sign anything.', 'Vous voyez votre site en ligne avant de signer quoi que ce soit.') }}</p>
          <span class="pill accent">{{ t('How it goes', 'La méthode') }}<Arrow class="down" /></span>
        </a>
      </Win>
    </section>

    <!-- What you get -->
    <header class="beat">
      <h2 class="display beat-h" v-reveal.rise>{{ t('What you get', 'Ce que vous avez') }}</h2>
    </header>
    <section class="tiles">
      <Win v-for="(o, i) in offer" :key="o.t.en" class="offer" :order="i">
        <div class="offer-in">
          <span class="ico"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" :d="ICON[o.i]" /></svg></span>
          <h3 class="offer-t">{{ L(o.t) }}</h3>
          <p class="offer-d">{{ L(o.d) }}</p>
        </div>
      </Win>
    </section>

    <!-- How it goes -->
    <header id="how" class="beat">
      <h2 class="display beat-h" v-reveal.rise>{{ t('How it goes', 'Comment ça se passe') }}</h2>
      <p class="beat-p" v-reveal.rise="1">{{ t('Four steps, and you only commit at the third.', 'Quatre étapes, et vous ne vous engagez qu’à la troisième.') }}</p>
    </header>
    <section class="steps">
      <div class="rail" aria-hidden="true"><span class="rail-fill" /></div>
      <ol class="step-list">
        <li v-for="(s, i) in steps" :key="s.t.en" class="step">
          <Win class="step-win" :order="i">
            <div class="step-in">
              <span class="accent step-n">{{ String(i + 1).padStart(2, '0') }}</span>
              <h3 class="step-t">{{ L(s.t) }}</h3>
              <p class="step-d">{{ L(s.d) }}</p>
            </div>
          </Win>
        </li>
      </ol>
    </section>

    <!-- Sites -->
    <header id="sites" class="beat">
      <h2 class="display beat-h" v-reveal.rise>{{ clients.length }} {{ t('sites already live', 'sites déjà en ligne') }}</h2>
      <p class="beat-p" v-reveal.rise="1">{{ t('Hair salons, bakeries, restaurants, a boxing club, plumbers. Open them: they are live.', 'Coiffeurs, boulangeries, restaurants, un club de boxe, des plombiers. Ouvrez-les : ils sont en ligne.') }}</p>
    </header>
    <SiteCarousel :sites="clients" v-reveal="0" />

    <!-- Bespoke -->
    <header class="beat">
      <h2 class="display beat-h" v-reveal.rise>{{ t('And beyond shop fronts', 'Et au-delà des vitrines') }}</h2>
      <p class="beat-p" v-reveal.rise="1">{{ t('Portfolios and sites with a story to tell get their own world.', 'Les portfolios et les sites qui ont une histoire à raconter ont leur propre univers.') }}</p>
    </header>
    <section class="tiles bespoke">
      <Win class="shot b-wide" :order="0">
        <div class="zoom"><img :src="bespoke.images[0]" :alt="t('Gaël Lacault’s portfolio: the festival and Jeet Kune Do halves', 'Le portfolio de Gaël Lacault : les moitiés festival et Jeet Kune Do')" width="1600" height="900" loading="lazy"></div>
      </Win>
      <Win field="pool" class="b-card" :order="1">
        <div class="b-in">
          <p class="chrome lab">{{ L(bespoke.kind) }}</p>
          <h3 class="b-t">{{ bespoke.title }}</h3>
          <p class="b-p">{{ L(bespoke.tagline) }}</p>
          <Stack :items="bespoke.stack" />
          <a :href="bespoke.url" class="pill accent" target="_blank" rel="noopener">{{ t('Visit the site', 'Voir le site') }}<Arrow out /></a>
        </div>
      </Win>
      <Win v-for="(img, i) in bespoke.images.slice(1)" :key="img" class="shot b-half" :order="i">
        <div class="zoom"><img :src="img" alt="" width="1600" height="900" loading="lazy"></div>
      </Win>
    </section>
  </div>
</template>

<style scoped>
.tiles { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: var(--gap); }
.lab { display: flex; align-items: center; gap: 8px; color: var(--fg-2); }

/* First screen */
.screen {
  display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); grid-template-rows: repeat(6, minmax(0, 1fr));
  gap: var(--gap); height: calc(100dvh - var(--gap-out) * 2); min-height: 680px;
}
.hello { grid-column: 1 / 9; grid-row: 1 / 5; }
.live { grid-column: 9 / 13; grid-row: 1 / 4; }
.trades { grid-column: 9 / 13; grid-row: 4 / 7; }
.demo { grid-column: 1 / 9; grid-row: 5 / 7; }
.hello-in { position: relative; z-index: 1; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: start; gap: 18px; padding: clamp(24px, 3vw, 44px); }
.eyebrow { color: var(--fg-2); margin-bottom: auto; }
.hello-h { font-size: clamp(3rem, 6.4vw, 7rem); color: var(--key); max-width: 12ch; }
.lede { max-width: 44ch; font-size: clamp(17px, 1.3vw, 20px); line-height: 1.4; text-wrap: pretty; }
.actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 4px; }

.live-in { position: relative; z-index: 1; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; gap: 4px; padding: clamp(20px, 2vw, 28px); color: var(--fg); text-decoration: none; }
.live-in .lab { margin-bottom: auto; }
.pip { width: 7px; height: 7px; border-radius: 50%; background: #6ee7a8; animation: live 2s var(--ease-out) infinite; }
@keyframes live { 0% { box-shadow: 0 0 0 0 rgb(110 231 168 / .5); } 70%, 100% { box-shadow: 0 0 0 7px rgb(110 231 168 / 0); } }
.big { font-size: clamp(88px, 9vw, 150px); line-height: .9; color: var(--key); font-variant-numeric: tabular-nums; }
.live-t { display: flex; align-items: center; gap: 8px; font-weight: 700; font-size: clamp(16px, 1.2vw, 19px); }
.down { width: 18px; height: 18px; rotate: 90deg; transition: translate .35s var(--ease-out); }
.live-in:hover .down { translate: 0 3px; }

.trades-in { height: 100%; display: flex; flex-direction: column; gap: 14px; padding: 0 0 clamp(20px, 2vw, 28px); } /* rows run edge to edge */
.trades-in .lab { padding: clamp(20px, 2vw, 28px) clamp(20px, 2vw, 28px) 0; }
.rows { flex: 1; min-height: 0; display: grid; grid-auto-rows: 1fr; gap: 8px; mask: linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent); }
.row { display: flex; gap: 8px; min-height: 0; }
.belt { flex: none; display: flex; gap: 8px; list-style: none; margin: 0; padding: 0; animation: belt var(--dur) linear infinite; }
.row.rev .belt { animation-direction: reverse; }
@media (hover: hover) { .rows:hover .belt { animation-play-state: paused; } }
@keyframes belt { to { translate: calc(-100% - 8px) 0; } }
.trade {
  position: relative; flex: none; display: flex; flex-direction: column; justify-content: space-between; gap: 10px;
  min-width: 128px; height: 100%; min-height: 84px; padding: 14px; border-radius: 12px; background: var(--raised);
  font-weight: 700; font-size: 14px; line-height: 1.15; white-space: nowrap; transition: background-color .25s, color .25s;
}
.trade svg { width: 22px; height: 22px; color: var(--key); transition: rotate .4s var(--ease-out); }
.trade:hover { background: var(--raised-2); color: var(--key); }
.trade:hover svg { rotate: -8deg; }
.trade b { position: absolute; top: 12px; right: 12px; display: grid; place-items: center; min-width: 20px; height: 20px; padding: 0 6px; border-radius: 999px; background: var(--key); color: #111; font-size: 11px; }
@media (prefers-reduced-motion: reduce) { .belt { animation: none; } .row { overflow-x: auto; scrollbar-width: none; } }

.demo-in { position: relative; z-index: 1; height: 100%; display: flex; flex-direction: column; justify-content: space-between; align-items: start; gap: 10px; padding: clamp(20px, 2.4vw, 32px); color: var(--fg); text-decoration: none; }
.demo-t { font-weight: 800; font-size: clamp(22px, 2.2vw, 34px); letter-spacing: -.03em; line-height: 1.1; max-width: 22ch; }
.demo-in .pill .down { width: 18px; height: 18px; }
.demo-in:hover .pill .down { translate: 0 3px; }

/* Beats */
.beat { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: var(--gap); align-items: end; padding: clamp(140px, 22vh, 260px) 4px clamp(28px, 5vh, 56px); }
.beat-h { grid-column: 1 / 9; font-size: clamp(2.6rem, 5.6vw, 6rem); }
.beat-p { grid-column: 9 / 13; color: var(--fg-2); max-width: 36ch; text-wrap: pretty; }

/* What you get */
.offer { grid-column: span 3; min-height: clamp(260px, 34vh, 340px); }
.offer-in { height: 100%; display: flex; flex-direction: column; gap: 12px; padding: clamp(20px, 2vw, 28px); }
.ico { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 14px; background: var(--raised); color: var(--key); margin-bottom: auto; transition: background-color .3s, color .3s, rotate .5s var(--ease-out); }
.offer:hover .ico { background: var(--key); color: #111; rotate: -6deg; }
.ico svg { width: 24px; height: 24px; }
.offer-t { font-weight: 800; font-size: clamp(20px, 1.6vw, 24px); letter-spacing: -.02em; line-height: 1.1; }
.offer-d { color: var(--fg-2); text-wrap: pretty; }

/* How it goes: a rail behind the four steps fills with the scroll; each step lights up as it's reached. */
.steps { position: relative; }
.rail { position: absolute; left: 0; right: 0; top: 46px; height: 3px; border-radius: 3px; background: rgb(255 255 255 / .08); overflow: hidden; }
.rail-fill { position: absolute; inset: 0; transform-origin: left; background: linear-gradient(90deg, var(--r4), var(--r6), var(--r8)); }
.step-list { position: relative; list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--gap); }
.step { --lit: 1; }
.step-win { height: 100%; }
.step-in { height: 100%; display: flex; flex-direction: column; gap: 12px; padding: clamp(20px, 2vw, 28px); min-height: 260px; }
.step-n {
  display: grid; place-items: center; width: 56px; height: 56px; border-radius: 50%; margin-bottom: 18px;
  font-size: 20px; color: color-mix(in oklab, var(--key) calc(var(--lit) * 100%), var(--fg-2));
  background: color-mix(in oklab, var(--key) calc(var(--lit) * 16%), var(--raised));
  box-shadow: 0 0 0 calc(var(--lit) * 1.5px) var(--key);
}
.step-t { font-weight: 800; font-size: clamp(19px, 1.5vw, 23px); letter-spacing: -.02em; line-height: 1.1; }
.step-d { color: var(--fg-2); text-wrap: pretty; }

/* Bespoke */
.b-wide { grid-column: 1 / 9; aspect-ratio: 16 / 9; }
.b-card { grid-column: 9 / 13; }
.b-half { grid-column: span 6; aspect-ratio: 16 / 9; }
.shot img { width: 100%; height: 100%; object-fit: cover; object-position: top; }
.zoom { height: 100%; transition: scale .9s var(--ease-out); }
.shot:hover .zoom { scale: 1.05; }
.b-in { position: relative; z-index: 1; height: 100%; display: flex; flex-direction: column; align-items: start; gap: 12px; padding: clamp(22px, 2.2vw, 34px); }
.b-t { margin-top: auto; font-weight: 800; font-size: clamp(28px, 2.6vw, 42px); line-height: 1.06; letter-spacing: -.035em; }
.b-p { text-wrap: pretty; }
.b-in .pill { margin-top: 8px; }

@media (max-width: 1023px) {
  .screen { height: auto; min-height: 0; grid-template-rows: none; }
  .hello { grid-column: 1 / -1; grid-row: auto; height: 64vh; }
  .live { grid-column: 1 / 7; grid-row: auto; min-height: 260px; }
  .trades { grid-column: 7 / -1; grid-row: auto; }
  .demo { grid-column: 1 / -1; grid-row: auto; min-height: 220px; }
  .offer { grid-column: span 6; }
  .step-list { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .rail { display: none; }
  .beat-h, .beat-p { grid-column: 1 / -1; }
  .b-wide, .b-card { grid-column: 1 / -1; }
}
@media (max-width: 767px) {
  .live, .trades { grid-column: 1 / -1; }
  .offer, .b-half { grid-column: 1 / -1; }
  .step-list { grid-template-columns: 1fr; }
}
</style>
