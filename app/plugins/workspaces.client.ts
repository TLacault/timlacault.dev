// Workspace switching: the loader's cover irises shut over the workspace (in the new one's colours, with its
// name), the route changes behind it, and it opens again (components/Loader.vue). Keys 1-4 switch like
// Super+N in Hyprland.
export default defineNuxtPlugin((nuxt) => {
  const router = useRouter()
  const html = document.documentElement
  type Cover = { shut: (to: string) => Promise<void>, open: () => Promise<void> }
  router.beforeEach(async (to, from) => {
    if (wsOf(from.path).n === wsOf(to.path).n || html.classList.contains('loading')) return
    to.meta.viewTransition = false // the cover is the transition
    await (nuxt.$cover as Cover | undefined)?.shut(to.path)
  })
  nuxt.hook('page:finish', () => { (nuxt.$cover as Cover | undefined)?.open() })

  // html.scrolled once the page has moved: hides the hero's call to scroll.
  addEventListener('scroll', () => html.classList.toggle('scrolled', scrollY > 40), { passive: true })

  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return
    if ((e.target as HTMLElement).closest('input, textarea, select, [contenteditable]')) return
    const w = workspaces.find((x) => e.code === `Digit${x.n}`)
    if (w) { e.preventDefault(); navigateTo(w.path) }
  })
})
