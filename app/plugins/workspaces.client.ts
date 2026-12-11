// Workspace switching: the loader's cover fades in over the workspace (in the new one's colours), the route changes
// behind it, and it fades away again (components/Loader.vue). Keys 1-4 switch like Super+N in Hyprland.
// Switches can come faster than they finish. Back to the page already shown while a cover is up (the router calls
// that a duplicate: no guard runs, and the switch under way is cancelled): no new page will arrive to open the cover,
// so it's shut in that page's colours and opened right away, without a hand-over (its mark has already split).
// During the first load, switching waits: the loader is still deciding when to open.
import { NavigationFailureType, isNavigationFailure } from 'vue-router'

export default defineNuxtPlugin((nuxt) => {
  const router = useRouter()
  const html = document.documentElement
  type Cover = { shut: (to: string) => Promise<void>, open: (hand?: boolean) => Promise<void> }
  const cover = () => nuxt.$cover as Cover | undefined
  router.beforeEach(async (to, from) => {
    if (html.classList.contains('loading')) return from.matched.length ? false : undefined // not the first navigation
    if (wsOf(from.path).n === wsOf(to.path).n) return
    to.meta.viewTransition = false // the cover is the transition
    await cover()?.shut(to.path)
  })
  nuxt.hook('page:finish', () => { cover()?.open() })
  router.afterEach((to, from, failure) => {
    if (!html.classList.contains('ld-switch')) return
    const stays = isNavigationFailure(failure, NavigationFailureType.duplicated) || (!failure && wsOf(from.path).n === wsOf(to.path).n)
    if (stays) cover()?.shut(to.path).then(() => cover()?.open(false))
  })

  // html.scrolled once the page has moved: hides the hero's call to scroll.
  addEventListener('scroll', () => html.classList.toggle('scrolled', scrollY > 40), { passive: true })

  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return
    if ((e.target as HTMLElement).closest('input, textarea, select, [contenteditable]')) return
    const w = workspaces.find((x) => e.code === `Digit${x.n}`)
    if (w) { e.preventDefault(); navigateTo(w.path) }
  })
})
