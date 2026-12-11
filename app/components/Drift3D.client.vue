<script setup lang="ts">
import gsap from 'gsap'
import type Lenis from 'lenis'

// The logo's pieces behind the glass. A fixed layer between the wallpaper and the windows: they pass under the
// frosted tiles (blurred, their highlights glinting through), show sharp in the gaps and hide behind the opaque field
// windows. Each workspace moves them its own way:
//   logos  (home):      whole logos at different depths down the page, opening as they cross the middle (below).
//   depth  (projects):  a deep field of pieces, each layer sliding past at its own pace as you scroll (parallax).
//   orbit  (freelance): a slow carousel turning behind the tiles; scrolling turns it on.
//   flight (contact):   pieces flying up and away to the top right, like the send icon; faster while you scroll.
// Home's logos: scroll is what moves them. Each logo has its place on the page and slides past slower than the content, the
//   further back the slower (parallax). As it crosses the middle of the screen it opens, its pieces drawing apart
//   along their own diagonals and turning, like the hero's mark, and closes again as it leaves. Scroll speed tilts
//   them back, as if they had weight; the pointer leans them a little. No constant spinning: still page, still logos.
// Rendered at 1× (it's mostly behind glass). Reduced motion: placed and still, not tied to scroll.
const props = defineProps<{ ws: Workspace }>()
const host = useTemplateRef<HTMLDivElement>('host')
const CAM_Z = 10
const MODES: Record<string, 'depth' | 'orbit' | 'flight'> = { '/projects': 'depth', '/freelance': 'orbit', '/contact': 'flight' }
const N = 12 // loose pieces: three of each
const rand = (i: number, k: number) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x) }
// Per logo: x across the screen (− left, + right, as a share of the width), depth, size. Sides alternate so a tile
// row always has one passing under it.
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
  const envs = logoEnvironments(THREE, pmrem) // each colourway built once, the others while idle: a switch only swaps
  const environment = (r: string[]) => { scene.environment = envs.get(r).texture }
  environment(props.ws.ramp)
  envs.warm(workspaces.map((w) => w.ramp))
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

  const loose = Array.from({ length: N }, (_, i) => {
    const mesh = new THREE.Mesh(kit[i % 4]!.geo, material)
    scene.add(mesh)
    return { mesh, a: rand(i, 1), b: rand(i, 2), c: rand(i, 3), spin: (i % 2 ? 1 : -1) * (0.08 + rand(i, 4) * 0.12) }
  })

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const lenis = nuxt.$lenis as Lenis | null
  const pointer = { x: 0, y: 0 }, eased = { x: 0, y: 0 }
  const onMove = (e: PointerEvent) => { pointer.x = (e.clientX / innerWidth) * 2 - 1; pointer.y = (e.clientY / innerHeight) * 2 - 1 }
  addEventListener('pointermove', onMove)
  const smooth = (x: number) => { x = Math.min(Math.max(x, 0), 1); return x * x * (3 - 2 * x) }
  let lean = 0, tl = 0, energy = 0
  const wrap = (x: number) => x - Math.floor(x)
  // The other workspaces: loose pieces, on their own clock that scroll speed winds up.
  const drift = (m: 'depth' | 'orbit' | 'flight', dt: number) => {
    energy += (Math.min(Math.abs(lenis?.velocity ?? 0) * 0.08, 3) - energy) * 0.05
    if (!still) tl += (dt / 1000) * (1 + energy)
    const t = tl, s = still ? 0 : scrollY / innerHeight // page scrolled, in screens
    loose.forEach((p, i) => {
      const o = p.mesh.position, r = p.mesh.rotation
      let k = 1 // size
      if (m === 'depth') {
        // z from far (-9) to near (2.5); near layers slide past faster, so the depth reads as you scroll.
        const z = -9 + p.c * 11.5, h = viewH(z), rate = 0.15 + ((z + 9) / 11.5) * 0.55
        o.set((p.a - 0.5) * h * camera.aspect * 0.95, (wrap(p.b + s * rate + t * 0.006) - 0.5) * h * 1.3, z)
        r.set(t * p.spin + s * rate * 2, t * p.spin * 0.7 + p.a * 6, p.b * 6)
      } else if (m === 'orbit') {
        // A ring around the screen's middle, tilted toward the camera: the near half passes under the tiles.
        const ang = (i / N) * Math.PI * 2 + t * 0.05 + s * 0.9
        o.set(Math.sin(ang) * 4.6 * Math.min(camera.aspect, 1.6), ((i % 3) - 1) * 1.7 + Math.cos(ang) * 0.9 + Math.sin(t * 0.3 + i) * 0.2, -4 + Math.cos(ang) * 6.5)
        r.set(0.3 + Math.sin(t * 0.2 + i) * 0.2, ang + Math.PI / 2 + t * p.spin, Math.sin(t * 0.25 + p.a * 6) * 0.3)
      } else {
        // Lanes running bottom left → top right at different depths; each piece loops, growing in and out.
        const z = -7 + p.c * 8, h = viewH(z), w = h * camera.aspect
        const f = wrap(p.a + t * (0.018 + p.b * 0.02) + s * 0.25)
        o.set(((f - 0.5) * 1.5 + (p.b - 0.5) * 0.7) * w, ((f - 0.5) * 1.2 - (p.b - 0.5) * 0.9) * h, z)
        k = Math.sqrt(Math.sin(f * Math.PI))
        r.set(Math.sin(t * 0.5 + i) * 0.4, t * p.spin * 2 + p.a * 6, 0.65 + Math.sin(t * 0.4 + i) * 0.15) // banking along the climb
      }
      p.mesh.scale.setScalar((0.9 + p.b * 0.8) * k)
    })
  }
  const render = (_: number, dt: number) => {
    if (document.documentElement.classList.contains('ld-shut')) return // under the cover: unseen, rests
    const m = MODES[props.ws.path]
    for (const set of sets) set.group.visible = !m
    for (const p of loose) p.mesh.visible = !!m
    if (m) { drift(m, dt); renderer.render(scene, camera); return }
    const t = gsap.ticker.time
    eased.x += (pointer.x - eased.x) * 0.04; eased.y += (pointer.y - eased.y) * 0.04
    lean += ((still ? 0 : Math.max(Math.min((lenis?.velocity ?? 0) * 0.012, 0.5), -0.5)) - lean) * 0.08
    const H = innerHeight, max = Math.max(document.documentElement.scrollHeight - H, 1), y = still ? 0 : scrollY
    for (const set of sets) {
      // Where it crosses the middle: spread evenly over the page's scroll; slides at `rate` of the content's speed.
      const rate = 0.75 - (-set.z - 2.5) * 0.06
      const at = (max * (set.i + 0.5)) / sets.length
      const sy = H / 2 + (at - y) * rate // its centre on screen, px
      const d = (sy - H / 2) / H // −1…1 screen-heights from the middle
      set.k += ((still ? 0 : 1 - smooth(Math.abs(d) / 0.55)) - set.k) * 0.12
      const h = viewH(set.z), k = set.k
      set.group.position.set(set.x * h * camera.aspect, -d * h, set.z)
      set.group.rotation.set(-lean + eased.y * 0.15 + d * 0.5, set.x * -0.9 + eased.x * 0.2 + Math.sin(t * 0.2 + set.i) * 0.06 * (1 - k), 0)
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
    kit.forEach((p) => p.geo.dispose()); material.dispose(); envs.dispose(); pmrem.dispose(); renderer.dispose(); renderer.forceContextLoss()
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
