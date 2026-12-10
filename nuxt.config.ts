export default defineNuxtConfig({
  compatibilityDate: '2026-10-01',
  devtools: { enabled: false },
  modules: ['motion-v/nuxt'],
  css: [
    'lenis/dist/lenis.css',
    '~/assets/css/main.css',
  ],
  experimental: { viewTransition: true },
  app: {
    head: {
      title: 'Tim Lacault · Software engineer',
      meta: [
        { name: 'description', content: 'Tim Lacault, software engineer in Bordeaux. I build websites that feel alive.' },
        { name: 'theme-color', content: '#0c0c0e' },
      ],
      // html.reveal hides v-reveal elements before first paint so nothing flashes before they pop in.
      // html.loading shows <Loader> from the first paint; it gives up after 6 s whatever happens.
      script: [{ innerHTML: "var h=document.documentElement;h.classList.add('reveal','loading','ld-shut');setTimeout(function(){h.classList.remove('loading','ld-shut')},6000)" }],
      // Fonts are declared here, in a static <style> in the head, not through CSS modules: in dev, Vite
      // re-injects module CSS on hydration and the faces re-register for a frame (the loader's 000 blinked).
      style: [{ innerHTML: "@font-face{font-family:'Manrope';font-style:normal;font-display:swap;font-weight:200 800;src:url(/fonts/manrope-latin-ext-wght-normal.woff2) format('woff2-variations');unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}@font-face{font-family:'Manrope';font-style:normal;font-display:swap;font-weight:200 800;src:url(/fonts/manrope-latin-wght-normal.woff2) format('woff2-variations');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}" }],
      link: [
        { rel: 'preload', href: '/fonts/manrope-latin-wght-normal.woff2', as: 'font', type: 'font/woff2', crossorigin: '' },
      ],
    },
  },
})
