// Workspace switching: the slide direction follows the workspace numbers (Nuxt wraps the navigation in a
// view transition; main.css animates it), and keys 1-4 (or Alt+1-4) switch like Super+N in Hyprland.
export default defineNuxtPlugin((nuxt) => {
  const router = useRouter()
  const html = document.documentElement
  router.beforeEach((to, from) => {
    const a = wsOf(from.path).n, b = wsOf(to.path).n
    if (a === b) return
    html.dataset.dir = b > a ? 'next' : 'prev'
    html.classList.add('ws-vt')
  })
  nuxt.hook('page:finish', () => setTimeout(() => html.classList.remove('ws-vt'), 600))

  // html.scrolled once the page has moved: hides the hero's call to scroll.
  addEventListener('scroll', () => html.classList.toggle('scrolled', scrollY > 40), { passive: true })

  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return
    if ((e.target as HTMLElement).closest('input, textarea, select, [contenteditable]')) return
    const w = workspaces.find((x) => e.code === `Digit${x.n}`)
    if (w) { e.preventDefault(); navigateTo(w.path) }
  })
})
