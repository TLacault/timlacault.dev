<script setup lang="ts">
import gsap from 'gsap'

// The logo in 3D: its four pieces extruded and bevelled in a glossy, clear-coated finish, coloured by one
// gradient of the workspace's colourway laid across the whole logo (so the pieces only read as one gradient
// when they're locked together), like Wrapped's gradient chips.
//   mode 'hero':   once the loader hands over (tl:ready) the pieces start locked together behind the name,
//                  then drift apart to float around it at different depths, spreading further as you scroll.
//   mode 'footer': the pieces come from all sides and lock back together as the footer scrolls into view.
// Mouse and scroll move the camera and the pieces: the depth gives the parallax. three.js loads on demand;
// reduced motion gets the final state, still.
const props = defineProps<{ ramp: string[], mode: 'hero' | 'footer' }>()
const host = useTemplateRef<HTMLDivElement>('host')

// Scattered positions: x, y as a share of the visible width and height, z in world units.
const SCATTER = {
  hero: { chevron: [-0.34, 0.3, 0.6], corner: [0.35, 0.32, -0.9], bracket: [-0.31, -0.3, -0.5], arrow: [0.34, -0.28, 0.9] },
  footer: { chevron: [-0.55, 0.45, 2.2], corner: [0.6, 0.5, -2.5], bracket: [-0.6, -0.5, -1.8], arrow: [0.55, -0.55, 2.6] },
} as Record<string, Record<string, [number, number, number]>>

let stop = () => {}
onBeforeUnmount(() => stop())
onMounted(async () => {
  await nextTick() // .client components render after mount
  const el = host.value
  if (!el) return
  const THREE = await import('three')
  const { RoomEnvironment } = await import('three/examples/jsm/environments/RoomEnvironment.js')

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  el.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.7 // the clear coat's highlights
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100)
  const camZ = props.mode === 'footer' ? 7.5 : 10
  camera.position.z = camZ

  const key = new THREE.DirectionalLight(0xffffff, 1.6), rim = new THREE.PointLight(0xffffff, 40, 30)
  key.position.set(-3, 4, 6); rim.position.set(4, -3, 3)
  scene.add(key, rim, new THREE.AmbientLight(0xffffff, 0.5))

  const material = new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.3, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.07, iridescence: 0.3, iridescenceIOR: 1.3,
  })
  const group = new THREE.Group()
  scene.add(group)
  const pieces = LOGO.map((p, i) => {
    const shape = new THREE.Shape(p.points.map(([x, y]) => new THREE.Vector2(x, y)))
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.26, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.04, bevelSegments: 5, curveSegments: 1 })
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position!.count * 3), 3))
    geo.computeBoundingBox()
    const c = geo.boundingBox!.getCenter(new THREE.Vector3())
    const logoXY = geo.attributes.position!.array.slice() // logo-space positions, for the gradient
    geo.translate(-c.x, -c.y, -c.z)
    const mesh = new THREE.Mesh(geo, material)
    group.add(mesh)
    return { name: p.name, mesh, logoXY, logo: c.clone().setZ(0), phase: i * 1.7, spin: (i % 2 ? 1 : -1) * (0.12 + i * 0.03) }
  })

  // One diagonal gradient across the whole logo, from the colourway's palest stop to its deep blue-violet.
  const paint = (r: string[]) => {
    const stops = [7, 6, 5, 4, 3, 2].map((i) => new THREE.Color(r[i]!))
    const col = new THREE.Color()
    for (const p of pieces) {
      const attr = p.mesh.geometry.attributes.color as THREE.BufferAttribute
      for (let v = 0; v < attr.count; v++) {
        const g = Math.min(Math.max((p.logoXY[v * 3]! - p.logoXY[v * 3 + 1]!) * 0.25 + 0.5, 0), 1) * (stops.length - 1)
        const i = Math.min(Math.floor(g), stops.length - 2)
        col.copy(stops[i]!).lerp(stops[i + 1]!, g - i)
        attr.setXYZ(v, col.r, col.g, col.b)
      }
      attr.needsUpdate = true
    }
    rim.color.set(r[4]!)
  }
  paint(props.ramp)
  const unwatch = watch(() => props.ramp, paint)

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

  const pointer = { x: 0, y: 0 }, eased = { x: 0, y: 0 }
  const onMove = (e: PointerEvent) => { pointer.x = (e.clientX / innerWidth) * 2 - 1; pointer.y = (e.clientY / innerHeight) * 2 - 1 }
  addEventListener('pointermove', onMove)

  let visible = true
  const io = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting }); io.observe(el)
  const scatter = SCATTER[props.mode]!
  const smooth = (x: number) => x * x * (3 - 2 * x)
  let t = 0
  const v = new THREE.Vector3(), v2 = new THREE.Vector3()
  const render = (_: number, dt: number) => {
    if (!visible) return
    if (!still) t += dt / 1000
    eased.x += (pointer.x - eased.x) * 0.05; eased.y += (pointer.y - eased.y) * 0.05
    const r = el.getBoundingClientRect()
    let away = 0
    if (props.mode === 'hero') away = Math.min(Math.max(-r.top / r.height, 0), 1) // 0 → 1 as the hero scrolls out
    else if (!still) state.open = 1 - smooth(Math.min(Math.max((innerHeight - r.top) / (r.height * 0.95), 0), 1)) // locked once in view
    camera.position.x = eased.x * 0.6; camera.position.y = -eased.y * 0.4 + away * 0.8
    camera.lookAt(0, away * 0.8, 0)
    const k = state.open
    // Locked together, the logo turns slowly as one object and leans toward the pointer.
    group.rotation.set((1 - k) * eased.y * 0.25, (1 - k) * (Math.sin(t * 0.45) * 0.35 + eased.x * 0.35), 0)
    for (const p of pieces) {
      const [hx, hy, hz] = scatter[p.name]!
      v.set(hx * viewW * (1 + away * 0.35), hy * viewH * (1 + away * 0.35) + away * 0.6, hz).lerp(v2.copy(p.logo).multiplyScalar(fit), 1 - k)
      v.y += Math.sin(t * 0.6 + p.phase) * 0.08 * k
      p.mesh.position.copy(v)
      const tumble = props.mode === 'footer' ? p.phase * 1.4 : 0 // footer pieces arrive tumbling
      p.mesh.rotation.set(
        (Math.sin(t * 0.3 + p.phase) * 0.35 + eased.y * 0.25 + away * 1.2 + tumble) * k,
        (t * p.spin + Math.cos(t * 0.25 + p.phase) * 0.3 + eased.x * 0.35 + tumble) * k,
        Math.sin(t * 0.2 + p.phase) * 0.12 * k,
      )
      p.mesh.scale.setScalar((1 - 0.25 * k) * fit)
    }
    renderer.render(scene, camera)
  }
  gsap.ticker.add(render)

  stop = () => {
    gsap.ticker.remove(render); removeEventListener('pointermove', onMove); ro.disconnect(); io.disconnect(); unwatch()
    pieces.forEach((p) => p.mesh.geometry.dispose()); material.dispose(); pmrem.dispose(); renderer.dispose()
  }
})
</script>

<template>
  <div ref="host" class="mark3d" aria-hidden="true" />
</template>

<style scoped>
.mark3d { position: absolute; inset: 0; pointer-events: none; }
.mark3d :deep(canvas) { display: block; width: 100%; height: 100%; }
</style>
