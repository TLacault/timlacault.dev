<script setup lang="ts">
import gsap from 'gsap'
import type Lenis from 'lenis'

// Whole logos lying behind the glass, at different depths, down the length of every workspace. A fixed layer between
// the wallpaper and the windows: they pass under the frosted tiles (blurred, their highlights glinting through), show
// sharp in the gaps and hide behind the opaque field windows.
//   Scroll is what moves them. Each logo has its place on the page and slides past slower than the content, the
//   further back the slower (parallax). As it crosses the middle of the screen it opens, its pieces drawing apart
//   along their own diagonals and turning, like the hero's mark, and closes again as it leaves. Scroll speed tilts
//   them back, as if they had weight; the pointer leans them a little. No constant spinning: still page, still logos.
// Rendered at 1× (it's mostly behind glass). Reduced motion: closed and still, not tied to scroll.
const props = defineProps<{ ws: Workspace }>()
const host = useTemplateRef<HTMLDivElement>('host')
const CAM_Z = 10
// Per logo: x across the screen (− left, + right, as a share of the width), depth, size. Sides alternate so a tile
// row always has one passing under it; each workspace mirrors the layout of the one before.
const SETS = [
  { x: 0.36, z: -2.5, s: 1.15 },
  { x: -0.3, z: -6.5, s: 1.5 },
  { x: 0.26, z: -9, s: 1.8 },
  { x: -0.38, z: -4, s: 1.3 },
]

const nuxt = useNuxtApp()
let stop = () => {}
onBeforeUnmount(() => stop())
onMounted(async () => {
  await nextTick()
  const el = host.value
  if (!el) return
  const THREE = await import('three')
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(1)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  el.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  let envRT: THREE.WebGLRenderTarget | undefined
  const environment = (r: string[]) => { envRT?.dispose(); envRT = logoEnvironment(THREE, pmrem, r); scene.environment = envRT.texture }
  environment(props.ws.ramp)
  const unwatch = watch(() => props.ws.ramp, environment)
  scene.environmentIntensity = 2.8 // brighter than the hero mark: it has to glint through the dark glass

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100)
  camera.position.z = CAM_Z
  const half = Math.tan((35 * Math.PI) / 360)
  const viewH = (z: number) => 2 * (CAM_Z - z) * half // visible height at depth z
  const resize = () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix() }
  addEventListener('resize', resize); resize()

  const material = logoMaterial(THREE)
  const kit = logoPieces(THREE)
  const sets = SETS.map((cfg, i) => {
    const group = new THREE.Group()
    scene.add(group)
    const pieces = kit.map((p, j) => {
      const mesh = new THREE.Mesh(p.geo, material)
      group.add(mesh)
      return { mesh, home: p.logo, out: p.logo.clone().normalize(), lift: j % 2 ? 1 : -1 }
    })
    return { ...cfg, i, group, pieces, k: 0 }
  })

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const lenis = nuxt.$lenis as Lenis | null
  const pointer = { x: 0, y: 0 }, eased = { x: 0, y: 0 }
  const onMove = (e: PointerEvent) => { pointer.x = (e.clientX / innerWidth) * 2 - 1; pointer.y = (e.clientY / innerHeight) * 2 - 1 }
  addEventListener('pointermove', onMove)
  const smooth = (x: number) => { x = Math.min(Math.max(x, 0), 1); return x * x * (3 - 2 * x) }
  let lean = 0
  const render = () => {
    const t = gsap.ticker.time
    eased.x += (pointer.x - eased.x) * 0.04; eased.y += (pointer.y - eased.y) * 0.04
    lean += ((still ? 0 : Math.max(Math.min((lenis?.velocity ?? 0) * 0.012, 0.5), -0.5)) - lean) * 0.08
    const mirror = props.ws.n % 2 ? 1 : -1
    const H = innerHeight, max = Math.max(document.documentElement.scrollHeight - H, 1), y = still ? 0 : scrollY
    for (const set of sets) {
      // Where it crosses the middle: spread evenly over the page's scroll; slides at `rate` of the content's speed.
      const rate = 0.75 - (-set.z - 2.5) * 0.06
      const at = (max * (set.i + 0.5)) / sets.length
      const sy = H / 2 + (at - y) * rate // its centre on screen, px
      const d = (sy - H / 2) / H // −1…1 screen-heights from the middle
      set.k += ((still ? 0 : 1 - smooth(Math.abs(d) / 0.55)) - set.k) * 0.12
      const h = viewH(set.z), k = set.k
      set.group.position.set(set.x * mirror * h * camera.aspect, -d * h, set.z)
      set.group.rotation.set(-lean + eased.y * 0.15 + d * 0.5, set.x * mirror * -0.9 + eased.x * 0.2 + Math.sin(t * 0.2 + set.i) * 0.06 * (1 - k), 0)
      set.group.scale.setScalar(set.s)
      for (const p of set.pieces) {
        // Open: drawn apart along its diagonal, lifted forward or back, turned on itself.
        p.mesh.position.copy(p.home).addScaledVector(p.out, k * 1.4).setZ(p.lift * k * 0.9)
        p.mesh.rotation.set(p.out.y * k * 0.9, -p.out.x * k * 0.9, p.lift * k * 0.35)
      }
    }
    renderer.render(scene, camera)
  }
  let alive = true
  stop = () => {
    alive = false
    gsap.ticker.remove(render); removeEventListener('resize', resize); removeEventListener('pointermove', onMove); unwatch()
    kit.forEach((p) => p.geo.dispose()); material.dispose(); envRT?.dispose(); pmrem.dispose(); renderer.dispose()
  }
  await renderer.compileAsync(scene, camera).catch(() => {})
  if (alive) gsap.ticker.add(render)
})
</script>

<template>
  <div ref="host" class="drift" aria-hidden="true" />
</template>

<style scoped>
.drift { position: fixed; inset: 0; z-index: 0; pointer-events: none; }
.drift :deep(canvas) { display: block; width: 100%; height: 100%; }
</style>
