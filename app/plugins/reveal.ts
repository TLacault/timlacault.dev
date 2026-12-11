// v-reveal: plays once, the first time the element enters the viewport.
//   v-reveal="i"       a window opening (Hyprland popin): scale .92 → 1 and fade, staggered i × 80 ms.
//   v-reveal.rise="i"  text: fade and rise 48px, staggered i × 100 ms.
//   data-cover         on a window that appears under the loader's cover (first load or switch): no pop-in, the cover
//                      opening is its entrance (the hero, whose mark the loader hands over).
// Web Animations API on `transform`, so it never clobbers the element's own CSS transitions. Hidden before that
// by html.reveal (head script) so nothing flashes; reduced motion just shows it.
export default defineNuxtPlugin((nuxt) => {
  let io: IntersectionObserver | undefined
  const still = import.meta.client && matchMedia('(prefers-reduced-motion: reduce)').matches
  // Held back while the loader is up (html.loading), then played when it hands over (tl:ready).
  const show = (el: HTMLElement) => {
    const html = document.documentElement
    if (el.dataset.cover !== undefined && html.matches('.loading, .ld-shut')) { el.dataset.shown = ''; return } // shown as the cover opens
    if (html.classList.contains('loading')) {
      addEventListener('tl:ready', () => show(el), { once: true })
      return
    }
    el.dataset.shown = ''
    if (still) return
    const i = Number(el.dataset.reveal || 0)
    const rise = el.dataset.rise !== undefined
    el.animate(
      rise
        ? [{ opacity: 0, transform: 'translateY(48px)' }, { opacity: 1, transform: 'none' }]
        : [{ opacity: 0, transform: 'scale(.92)' }, { opacity: 1, transform: 'none' }],
      { duration: rise ? 650 : 600, delay: i * (rise ? 100 : 80), easing: 'cubic-bezier(.3, .95, .85, 1)', fill: 'backwards' },
    )
  }
  nuxt.vueApp.directive<HTMLElement, number | undefined>('reveal', {
    getSSRProps: (b) => ({ 'data-reveal': b.value ?? '', ...(b.modifiers.rise ? { 'data-rise': '' } : {}) }),
    mounted(el, b) {
      el.dataset.reveal = String(b.value ?? '')
      if (b.modifiers.rise) el.dataset.rise = ''
      io ??= new IntersectionObserver((entries) => {
        for (const e of entries) if (e.isIntersecting) { io!.unobserve(e.target); show(e.target as HTMLElement) }
      }, { rootMargin: '0px 0px -6% 0px' })
      io.observe(el)
    },
    unmounted: (el) => io?.unobserve(el),
  })
})
