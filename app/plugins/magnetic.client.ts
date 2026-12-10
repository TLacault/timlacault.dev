import gsap from 'gsap'

// Magnetic CTAs: every .pill (and [data-magnetic]) leans toward the pointer while it's over it, then springs
// back when it leaves. One delegated listener for the whole site; pointer devices only, not reduced motion.
export default defineNuxtPlugin(() => {
  if (!matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return
  let cur: HTMLElement | null = null
  const release = (el: HTMLElement) => gsap.to(el, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1, .45)', overwrite: true })
  addEventListener('pointermove', (e) => {
    const el = (e.target as Element | null)?.closest<HTMLElement>('.pill, [data-magnetic]') ?? null
    if (el !== cur) { if (cur) release(cur); cur = el }
    if (!el) return
    const r = el.getBoundingClientRect()
    gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * 0.28, y: (e.clientY - r.top - r.height / 2) * 0.4, duration: 0.4, ease: 'power3.out', overwrite: true })
  }, { passive: true })
  document.addEventListener('pointerleave', () => { if (cur) { release(cur); cur = null } })
})
