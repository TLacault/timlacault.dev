<script setup lang="ts">
import gsap from 'gsap'
import type Lenis from 'lenis'

// The logo's pieces, loose, behind every workspace. A fixed layer
// between the wallpaper and the windows: the pieces pass under the frosted glass (blurred, their highlights
// glinting through), show sharp in the gaps and disappear behind the opaque field windows. Each workspace
// moves them its own way:
//   helix  (home):      a double helix of pieces climbing behind the tiles, turned and raised by the scroll.
//   depth  (projects):  a deep field of pieces, each layer sliding past at its own pace as you scroll (parallax).
//   orbit  (freelance): a slow carousel turning behind the tiles; scrolling turns it on.
//   flight (contact):   pieces flying up and away to the top right, like the send icon; faster while you scroll.
// Rendered at 1× (it's mostly behind glass). Reduced motion: placed, still, not tied to scroll.
const props = defineProps<{ ws: Workspace }>()
const host = useTemplateRef<HTMLDivElement>('host')
const MODES: Record<string, 'helix' | 'depth' | 'orbit' | 'flight'> = { '/': 'helix', '/projects': 'depth', '/freelance': 'orbit', '/contact': 'flight' }
const mode = computed(() => MODES[props.ws.path])
const N = 12 // three of each piece
const CAM_Z = 10
const rand = (i: number, k: number) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x) }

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
  const pieces = Array.from({ length: N }, (_, i) => {
    const mesh = new THREE.Mesh(kit[i % 4]!.geo, material)
    scene.add(mesh)
    return { mesh, a: rand(i, 1), b: rand(i, 2), c: rand(i, 3), spin: (i % 2 ? 1 : -1) * (0.08 + rand(i, 4) * 0.12) }
  })

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const lenis = nuxt.$lenis as Lenis | null
  const wrap = (x: number) => x - Math.floor(x)
  let t = 0, energy = 0
  const render = (_: number, dt: number) => {
    const m = mode.value
    if (!m) return
    energy += (Math.min(Math.abs(lenis?.velocity ?? 0) * 0.08, 3) - energy) * 0.05
    if (!still) t += (dt / 1000) * (1 + energy)
    const s = still ? 0 : scrollY / innerHeight // page scrolled, in screens
    pieces.forEach((p, i) => {
      const o = p.mesh.position, r = p.mesh.rotation
      let k = 1 // size
      if (m === 'helix') {
        // Two strands (even and odd pieces, half a turn apart) around a vertical axis, the near side under the tiles.
        const f = wrap(i / N + s * 0.3 + t * 0.004), ang = f * Math.PI * 4 + (i % 2) * Math.PI + t * 0.08 + s * 1.2
        const z = -6.5 + Math.cos(ang) * 3.5 // kept back: Home's headings sit straight on the wallpaper
        k = 0.75
        o.set(Math.sin(ang) * 4.2 * Math.min(camera.aspect, 1.6), (f - 0.5) * viewH(z) * 1.3, z)
        r.set(Math.sin(t * 0.3 + i) * 0.3, ang + Math.PI / 2 + t * p.spin, 0.4 + Math.sin(t * 0.2 + p.a * 6) * 0.2)
      } else if (m === 'depth') {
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
    renderer.render(scene, camera)
  }
  let alive = true
  stop = () => {
    alive = false
    gsap.ticker.remove(render); removeEventListener('resize', resize); unwatch()
    kit.forEach((p) => p.geo.dispose()); material.dispose(); envRT?.dispose(); pmrem.dispose(); renderer.dispose()
  }
  await renderer.compileAsync(scene, camera).catch(() => {})
  if (alive) gsap.ticker.add(render)
})
</script>

<template>
  <div ref="host" class="drift" :class="{ off: !mode }" aria-hidden="true" />
</template>

<style scoped>
.drift { position: fixed; inset: 0; z-index: 0; pointer-events: none; }
.drift.off { visibility: hidden; }
.drift :deep(canvas) { display: block; width: 100%; height: 100%; }
</style>
