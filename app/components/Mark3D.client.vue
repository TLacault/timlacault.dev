<script setup lang="ts">
import gsap from 'gsap'

// The logo in 3D: its four pieces extruded and bevelled in glossy black. They reflect an environment painted
// in the workspace's colourway (soft coloured light panels in the dark) that slowly turns, so the reflections
// keep moving and every workspace tints the logo its own way.
//   hero:   once the loader hands over (tl:ready) the pieces start locked together behind the name, then
//           drift apart to float around it at different depths, spreading further as you scroll.
//           aside: locked, the logo sits out of the way of text at the bottom left (top right in a wide window,
//           top in a narrow one) and its pieces spread over the whole window as it splits. The host's data-at gives
//           where the locked logo's centre is, as a share of the window, for the loader's hand-over.
//   footer: the pieces come tumbling from all sides and lock together as the page nears its bottom (whole
//           once it's reached); the pointer on the logo bursts it apart, floating, until it leaves.
//   icon:   locked together, swaying slowly (the bar); hovering its link spins it once around, upright.
//   loader: the pieces fly in and lock each time `run` changes (not on mount: the loader decides when), the way the
//           destination workspace (`theme`, its path) moves its background pieces: Home's logo closing up from open,
//           Projects' pieces arriving from depth layer after layer, Freelance's spiralling in on an orbit, Contact's
//           flying in from the bottom left like the send icon. Renders only while `active`. Its canvas is the whole
//           cover; `frame` (cover px, read every frame) is the box its camera frames, as if the canvas were that box:
//           the loader moves it from a square in the middle onto the hero's window to hand its logo over.
// Shaders compile before the first frame (compileAsync), so the first frames don't stall.
// Mouse and scroll move the camera and the pieces: the depth gives the parallax. three.js loads on demand;
// reduced motion gets the final state, still.
const props = withDefaults(defineProps<{ ramp: string[], mode: 'hero' | 'footer' | 'icon' | 'loader', run?: number, active?: boolean, theme?: string, aside?: boolean, frame?: { x: number, y: number, w: number, h: number, fit: number, ax: number, ay: number } }>(), { run: 0, active: true, theme: '/', aside: false, frame: undefined })
const host = useTemplateRef<HTMLDivElement>('host')
// The host carries its mode as data-mode, not a class: a parent's scoped .loader or .hero would style it.
const emit = defineEmits<{ ready: [] }>()

// Scattered positions: x, y as a share of the visible width and height, z in world units.
const SCATTER: Record<string, Record<string, [number, number, number]>> = {
  hero: { chevron: [-0.34, 0.3, 0.6], corner: [0.35, 0.32, -0.9], bracket: [-0.31, -0.3, -0.5], arrow: [0.34, -0.28, 0.9] },
  footer: { chevron: [-0.55, 0.45, 2.2], corner: [0.6, 0.5, -2.5], bracket: [-0.6, -0.5, -1.8], arrow: [0.55, -0.55, 2.6] },
}
SCATTER.loader = SCATTER.footer!
SCATTER.icon = SCATTER.hero!
const CAM_Z = { hero: 10, footer: 8.5, icon: 4.4, loader: 10 } // loader = hero: it hands its mark over to the hero's

let stop = () => {}, gone = false
onBeforeUnmount(() => { gone = true; stop() })
onMounted(async () => {
  await nextTick() // .client components render after mount
  const el = host.value
  if (!el) return
  const THREE = await import('three')
  // Set up over several frames, not in one long task: a hero mounts mid-switch, while the loader's pieces fly in,
  // and on a phone the context, the environment and the geometry together stalled them. A mark unmounted meanwhile
  // (a fast switch) stops there, releasing its context.
  const frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r)))
  await frame()
  if (gone) return

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  el.appendChild(renderer.domElement)
  await frame()
  if (gone) { renderer.dispose(); renderer.forceContextLoss(); return }

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  // The loader and the bar's icon change colourway with every switch: each colourway's environment is built once
  // (the others while the browser is idle), so a switch only swaps them.
  const envs = logoEnvironments(THREE, pmrem)
  const environment = (r: string[]) => { scene.environment = envs.get(r).texture }
  environment(props.ramp)
  if (props.mode === 'loader' || props.mode === 'icon') envs.warm(workspaces.map((w) => w.ramp))
  await frame()
  if (gone) { envs.dispose(); pmrem.dispose(); renderer.dispose(); renderer.forceContextLoss(); return }
  const unwatch = watch(() => props.ramp, environment)
  scene.environmentIntensity = props.mode === 'icon' ? 1.8 : 1.3

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100)
  const camZ = CAM_Z[props.mode]
  camera.position.z = camZ

  const material = logoMaterial(THREE)
  const group = new THREE.Group()
  scene.add(group)
  const pieces = logoPieces(THREE).map((p, i) => {
    const mesh = new THREE.Mesh(p.geo, material)
    group.add(mesh)
    return { i, name: p.name, mesh, logo: p.logo, out: p.logo.clone().normalize(), lift: i % 2 ? 1 : -1, phase: i * 1.7, spin: (i % 2 ? 1 : -1) * (0.12 + i * 0.03) }
  })

  let viewW = 1, viewH = 1, fit = 1 // fit: smaller pieces in narrow (portrait) windows
  let W = 1, H = 1 // the canvas, kept here: read every frame from layout, it forced one while a page mounted
  const resize = () => {
    const w = W = el.clientWidth, h = H = el.clientHeight
    renderer.setSize(w, h, false)
    camera.aspect = w / h; camera.updateProjectionMatrix()
    viewH = 2 * camZ * Math.tan((camera.fov * Math.PI) / 360); viewW = viewH * camera.aspect
    fit = Math.min(Math.max(camera.aspect, 0.62), 1)
  }
  let at: [number, number] = [0, 0] // aside: the locked logo's centre, as a share of the view (y up)
  const place = () => {
    at = props.aside ? (camera.aspect > 1.2 ? [0.27, 0.16] : [0, 0.24]) : [0, 0]
    el.dataset.at = `${at[0]},${at[1]}`
  }
  const ro = new ResizeObserver(() => { resize(); place() }); ro.observe(el); resize(); place()

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const state = { open: props.mode === 'hero' && still ? 1 : 0 } // 0 = locked together as the logo, 1 = scattered
  if (props.mode === 'hero' && !still) {
    const start = () => gsap.to(state, { open: 1, duration: 2.2, ease: 'expo.inOut', delay: 0.35 })
    // Under the cover (first load, or a switch into Home): wait for it to hand over.
    if (document.documentElement.matches('.loading, .ld-shut')) addEventListener('tl:ready', start, { once: true })
    else start()
  }
  // power3, gentler than expo: the themed path has to read
  const flyIn = () => { if (!still) gsap.fromTo(state, { open: 1 }, { open: 0, duration: 1.3, ease: 'power3.out', overwrite: true }) }
  const unrun = watch(() => props.run, () => props.mode === 'loader' && flyIn())

  const turnY = { a: 0 }
  const spin = () => { if (!still && !gsap.isTweening(turnY)) gsap.to(turnY, { a: turnY.a + Math.PI * 2, duration: 1.1, ease: 'power3.inOut' }) }
  const link = props.mode === 'icon' ? el.parentElement : null
  link?.addEventListener('pointerenter', spin)
  const pointer = { x: 0, y: 0, px: -1e4, py: -1e4 }, eased = { x: 0, y: 0 }, burst = { k: 0, on: false }
  const onMove = (e: PointerEvent) => { pointer.x = (e.clientX / innerWidth) * 2 - 1; pointer.y = (e.clientY / innerHeight) * 2 - 1; pointer.px = e.clientX; pointer.py = e.clientY }
  addEventListener('pointermove', onMove)

  let visible = true
  const io = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting }); io.observe(el)
  const scatter = SCATTER[props.mode]!
  const clamp = (x: number) => Math.min(Math.max(x, 0), 1)
  // The loader's arrival in the destination's theme; k: 1 = away, 0 = locked as the logo. False: no theme, default.
  const arrive = (p: (typeof pieces)[number], k: number) => {
    const L = v2.copy(p.logo).multiplyScalar(fit), o = p.mesh.position, r = p.mesh.rotation
    if (props.theme === '/') { // Home: the logo opened along its diagonals, closing up
      o.copy(L).addScaledVector(p.out, k * 2.4).setZ(p.lift * k * 2.2)
      r.set(p.out.y * k * 1.4, -p.out.x * k * 1.4, p.lift * k * 0.6)
    } else if (props.theme === '/projects') { // Projects: out of the depth, one layer after another
      const kk = clamp(k * (1 + p.i * 0.35))
      o.copy(L).addScaledVector(p.out, kk * 1.1).setZ(-kk * 16)
      r.set(kk * 0.5, kk * 1.1 * p.lift, 0)
    } else if (props.theme === '/freelance') { // Freelance: spiralling in on a tilted orbit
      const a = p.i * (Math.PI / 2) + k * Math.PI * 2.2, rad = k * 2.3
      o.set(L.x * (1 - k) + Math.sin(a) * rad, L.y * (1 - k) + Math.cos(a) * rad * 0.3, Math.cos(a) * rad)
      r.set(0.3 * k, (a + Math.PI / 2) * k, 0)
    } else if (props.theme === '/contact') { // Contact: flying in from the bottom left in lanes, banking
      const kk = clamp(k * (1 + p.i * 0.2)), lane = (p.i - 1.5) * 0.7
      o.copy(L).add(v.set(-3.2 * kk + 0.6 * lane * kk, -2.4 * kk - 0.8 * lane * kk, -kk * 1.5))
      r.set(0, kk * 0.6, kk * 0.9)
    } else return false
    p.mesh.scale.setScalar((1 - 0.25 * k) * fit)
    return true
  }
  const smooth = (x: number) => x * x * (3 - 2 * x)
  let t = 0
  const v = new THREE.Vector3(), v2 = new THREE.Vector3()
  const render = () => {
    if (!visible || !props.active) return
    // Under a shut cover the page can't be seen: the hero and the footer rest, so a phone spends the switch on the loader.
    if ((props.mode === 'hero' || props.mode === 'footer') && document.documentElement.classList.contains('ld-shut')) return
    if (!still) t = gsap.ticker.time // one clock for every mark: the loader's and the hero's turn in step
    eased.x += (pointer.x - eased.x) * 0.05; eased.y += (pointer.y - eased.y) * 0.05
    scene.environmentRotation.set(0.2, t * 0.18, 0) // the reflections drift across the black
    // Only the hero and the footer need where they are; the loader and the icon don't read layout every frame.
    const r = props.mode === 'hero' || props.mode === 'footer' ? el.getBoundingClientRect() : undefined
    let away = 0
    if (r && props.mode === 'hero') away = Math.min(Math.max(-r.top / r.height, 0), 1) // 0 → 1 as the hero scrolls out
    else if (r && props.mode === 'footer' && !still) {
      // px left to scroll before it's whole: the page's bottom on the one-screen footer; on the stacked
      // (narrow) one, the close's own bottom reaching the screen's.
      const left = camera.aspect > 1.2 ? document.documentElement.scrollHeight - innerHeight - scrollY : r.bottom - innerHeight * 0.96
      state.open = Math.max(smooth(Math.min(Math.max(left / (innerHeight * 0.9), 0), 1)), burst.k)
      // Pointer on the logo (a circle around its centre, on screen): burst apart.
      const cx = r.left + r.width / 2 + (group.position.x / viewW) * r.width, cy = r.top + r.height / 2 - (group.position.y / viewH) * r.height
      const on = Math.hypot(pointer.px - cx, pointer.py - cy) < (r.height / viewH) * 1.25 * fit
      if (on !== burst.on) { burst.on = on; gsap.to(burst, { k: on ? 0.3 : 0, duration: on ? 0.9 : 1.2, ease: on ? 'expo.out' : 'expo.inOut', overwrite: true }) }
    }
    const tilt = props.mode === 'icon' ? 0 : 1
    camera.position.x = eased.x * 0.6 * tilt; camera.position.y = (-eased.y * 0.4 + away * 0.8) * tilt
    camera.lookAt(0, away * 0.8, 0)
    const k = state.open
    const f = props.mode === 'loader' ? props.frame : undefined
    if (f) {
      // The camera of a canvas the size of `frame`, widened to this whole canvas: the frame's box shows exactly
      // what a canvas of that box would (the hero's, at the hand-over's end).
      const n = camera.near, top = n * Math.tan((camera.fov * Math.PI) / 360), right = top * (f.w / f.h)
      camera.projectionMatrix.makePerspective(-right + (-f.x / f.w) * 2 * right, -right + ((W - f.x) / f.w) * 2 * right,
        top - (-f.y / f.h) * 2 * top, top - ((H - f.y) / f.h) * 2 * top, n, camera.far)
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
      viewW = viewH * (f.w / f.h); fit = f.fit
      group.position.set(f.ax * viewW * (1 - k), f.ay * viewH * (1 - k), 0)
    }
    // footer: the logo sits in the close's right part (wide window) or its top (narrow)
    if (props.mode === 'hero' && props.aside) group.position.set(at[0] * viewW * (1 - k), at[1] * viewH * (1 - k), 0)
    if (props.mode === 'footer') camera.aspect > 1.2 ? group.position.set(viewW * 0.27, 0, 0) : group.position.set(0, viewH * 0.24, 0)
    // Locked together, the logo turns slowly as one object and leans toward the pointer.
    const turn = props.mode === 'icon' ? Math.sin(t * 0.5) * 0.6 : Math.sin(t * 0.45) * 0.35 + eased.x * 0.35
    group.rotation.set((1 - k) * eased.y * 0.25 * tilt, (1 - k) * turn + turnY.a, 0)
    for (const p of pieces) {
      if (props.mode === 'loader' && arrive(p, k)) continue
      const [hx, hy, hz] = scatter[p.name]!
      v.set(hx * viewW * (1 + away * 0.35), hy * viewH * (1 + away * 0.35) + away * 0.6, hz).lerp(v2.copy(p.logo).multiplyScalar(fit), 1 - k)
      v.y += Math.sin(t * 0.6 + p.phase) * 0.08 * k
      p.mesh.position.copy(v)
      const tumble = props.mode === 'hero' ? 0 : p.phase * 1.4 // pieces arrive tumbling
      p.mesh.rotation.set(
        (Math.sin(t * 0.3 + p.phase) * 0.35 + eased.y * 0.25 + away * 1.2 + tumble) * k,
        (t * p.spin + Math.cos(t * 0.25 + p.phase) * 0.3 + eased.x * 0.35 + tumble) * k,
        Math.sin(t * 0.2 + p.phase) * 0.12 * k,
      )
      p.mesh.scale.setScalar((1 - 0.25 * k) * fit)
    }
    renderer.render(scene, camera)
    if (!ready) { ready = true; emit('ready') }
  }
  let ready = false
  let alive = true
  stop = () => {
    alive = false
    gsap.ticker.remove(render); removeEventListener('pointermove', onMove); link?.removeEventListener('pointerenter', spin); ro.disconnect(); io.disconnect(); unwatch(); unrun()
    pieces.forEach((p) => p.mesh.geometry.dispose()); material.dispose(); envs.dispose(); pmrem.dispose(); renderer.dispose()
    renderer.forceContextLoss() // release the context now: dispose() keeps it, and every switch mounts a hero (browsers keep ~16, then drop the oldest: the wallpaper)
  }
  await renderer.compileAsync(scene, camera).catch(() => {})
  if (alive) gsap.ticker.add(render)
})
</script>

<template>
  <div ref="host" class="mark3d" :data-mode="mode" aria-hidden="true" />
</template>

<style scoped>
.mark3d { position: absolute; inset: 0; pointer-events: none; }
.mark3d :deep(canvas) { display: block; width: 100%; height: 100%; }
</style>
