<script setup lang="ts">
import gsap from 'gsap'

// The logo in 3D: its four pieces extruded and bevelled in glossy black. They reflect an environment painted
// in the workspace's colourway (soft coloured light panels in the dark) that slowly turns, so the reflections
// keep moving and every workspace tints the logo its own way.
//   hero:   once the loader hands over (tl:ready) the pieces start locked together behind the name, then
//           drift apart to float around it at different depths, spreading further as you scroll.
//   footer: the pieces come tumbling from all sides and lock together as the page nears its bottom (whole
//           once it's reached); the pointer on the logo bursts it apart, floating, until it leaves.
//   icon:   locked together, swaying slowly (the bar); hovering its link spins it once around, upright.
//   loader: the pieces fly in and lock each time `run` changes (not on mount: the loader decides when);
//           renders only while `active`.
// Shaders compile before the first frame (compileAsync), so the first frames don't stall.
// Mouse and scroll move the camera and the pieces: the depth gives the parallax. three.js loads on demand;
// reduced motion gets the final state, still.
const props = withDefaults(defineProps<{ ramp: string[], mode: 'hero' | 'footer' | 'icon' | 'loader', run?: number, active?: boolean }>(), { run: 0, active: true })
const host = useTemplateRef<HTMLDivElement>('host')
const emit = defineEmits<{ ready: [] }>()

// Scattered positions: x, y as a share of the visible width and height, z in world units.
const SCATTER: Record<string, Record<string, [number, number, number]>> = {
  hero: { chevron: [-0.34, 0.3, 0.6], corner: [0.35, 0.32, -0.9], bracket: [-0.31, -0.3, -0.5], arrow: [0.34, -0.28, 0.9] },
  footer: { chevron: [-0.55, 0.45, 2.2], corner: [0.6, 0.5, -2.5], bracket: [-0.6, -0.5, -1.8], arrow: [0.55, -0.55, 2.6] },
}
SCATTER.loader = SCATTER.footer!
SCATTER.icon = SCATTER.hero!
const CAM_Z = { hero: 10, footer: 8.5, icon: 4.4, loader: 5.4 }

let stop = () => {}
onBeforeUnmount(() => stop())
onMounted(async () => {
  await nextTick() // .client components render after mount
  const el = host.value
  if (!el) return
  const THREE = await import('three')

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  el.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  // The environment the black reflects: a dark room with soft panels of the colourway around it.
  let envRT: THREE.WebGLRenderTarget | undefined
  const environment = (r: string[]) => {
    const room = new THREE.Scene()
    room.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(r[0]!).multiplyScalar(0.6), side: THREE.BackSide })))
    const panel = (c: string, x: number, y: number, z: number, w: number, h: number, k: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }))
      m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m)
    }
    panel(r[5]!, 0, 6, 2, 14, 4, 2.4) // above, like the arcs
    panel(r[3]!, 1, -6, 2, 14, 4, 2.4) // below
    panel(r[6]!, -7, 1, 1, 4, 9, 1.8)
    panel(r[4]!, 7, -1, 0, 4, 9, 2)
    panel(r[2]!, 0, 0, -8, 10, 6, 1.6) // behind: what the faces turned to the camera reflect
    panel('#ffffff', 2, 3, 7, 3, 1.2, 1.4) // a white softbox in front, for the glossy highlight
    envRT?.dispose()
    envRT = pmrem.fromScene(room, 0.03)
    scene.environment = envRT.texture
    room.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); o.material.dispose() } })
  }
  environment(props.ramp)
  const unwatch = watch(() => props.ramp, environment)
  scene.environmentIntensity = props.mode === 'icon' ? 1.8 : 1.3

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100)
  const camZ = CAM_Z[props.mode]
  camera.position.z = camZ

  const material = new THREE.MeshPhysicalMaterial({
    color: 0x3a3a42, metalness: 0.6, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.12, // between matte and mirror: satin black
  })
  const group = new THREE.Group()
  scene.add(group)
  const pieces = LOGO.map((p, i) => {
    const shape = new THREE.Shape(p.points.map(([x, y]) => new THREE.Vector2(x, y)))
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.26, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.04, bevelSegments: 5, curveSegments: 1 })
    geo.computeBoundingBox()
    const c = geo.boundingBox!.getCenter(new THREE.Vector3())
    geo.translate(-c.x, -c.y, -c.z)
    const mesh = new THREE.Mesh(geo, material)
    group.add(mesh)
    return { name: p.name, mesh, logo: c.clone().setZ(0), phase: i * 1.7, spin: (i % 2 ? 1 : -1) * (0.12 + i * 0.03) }
  })

  let viewW = 1, viewH = 1, fit = 1 // fit: smaller pieces in narrow (portrait) windows
  const resize = () => {
    const w = el.clientWidth, h = el.clientHeight
    renderer.setSize(w, h, false)
    camera.aspect = w / h; camera.updateProjectionMatrix()
    viewH = 2 * camZ * Math.tan((camera.fov * Math.PI) / 360); viewW = viewH * camera.aspect
    fit = Math.min(Math.max(camera.aspect, 0.62), 1)
  }
  const ro = new ResizeObserver(resize); ro.observe(el); resize()

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const state = { open: props.mode === 'hero' && still ? 1 : 0 } // 0 = locked together as the logo, 1 = scattered
  if (props.mode === 'hero' && !still) {
    const start = () => gsap.to(state, { open: 1, duration: 2.2, ease: 'expo.inOut', delay: 0.35 })
    if (document.documentElement.classList.contains('loading')) addEventListener('tl:ready', start, { once: true })
    else start()
  }
  const flyIn = () => { if (!still) gsap.fromTo(state, { open: 1 }, { open: 0, duration: 1.1, ease: 'expo.out' }) }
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
  const smooth = (x: number) => x * x * (3 - 2 * x)
  let t = 0
  const v = new THREE.Vector3(), v2 = new THREE.Vector3()
  const render = (_: number, dt: number) => {
    if (!visible || !props.active) return
    if (!still) t += dt / 1000
    eased.x += (pointer.x - eased.x) * 0.05; eased.y += (pointer.y - eased.y) * 0.05
    scene.environmentRotation.set(0.2, t * 0.18, 0) // the reflections drift across the black
    const r = el.getBoundingClientRect()
    let away = 0
    if (props.mode === 'hero') away = Math.min(Math.max(-r.top / r.height, 0), 1) // 0 → 1 as the hero scrolls out
    else if (props.mode === 'footer' && !still) {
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
    // footer: the logo sits in the close's right part (wide window) or its top (narrow)
    if (props.mode === 'footer') camera.aspect > 1.2 ? group.position.set(viewW * 0.27, 0, 0) : group.position.set(0, viewH * 0.24, 0)
    // Locked together, the logo turns slowly as one object and leans toward the pointer.
    const turn = props.mode === 'icon' ? Math.sin(t * 0.5) * 0.6 : Math.sin(t * 0.45) * 0.35 + eased.x * 0.35
    group.rotation.set((1 - k) * eased.y * 0.25 * tilt, (1 - k) * turn + turnY.a, 0)
    for (const p of pieces) {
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
    pieces.forEach((p) => p.mesh.geometry.dispose()); material.dispose(); envRT?.dispose(); pmrem.dispose(); renderer.dispose()
  }
  await renderer.compileAsync(scene, camera).catch(() => {})
  if (alive) gsap.ticker.add(render)
})
</script>

<template>
  <div ref="host" class="mark3d" aria-hidden="true" />
</template>

<style scoped>
.mark3d { position: absolute; inset: 0; pointer-events: none; }
.mark3d :deep(canvas) { display: block; width: 100%; height: 100%; }
</style>
