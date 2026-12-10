<script setup lang="ts">
import gsap from 'gsap'

// The logo in 3D: its four pieces extruded and bevelled in matte black, lit only by the workspace's colours,
// so the bevels catch the same lilac, cyan and green as the contour field behind them.
// Once the loader hands over (tl:ready) the pieces start locked together as the logo behind the name, then
// drift apart to float around it at different depths. Mouse and scroll move the camera and the pieces:
// the depth gives the parallax. three.js loads on demand; reduced motion gets the still, scattered layout.
const props = defineProps<{ ramp: string[] }>()
const host = useTemplateRef<HTMLDivElement>('host')

// Where each piece floats once scattered: x, y as a share of the visible width and height, z in world units.
const HOME: Record<string, [number, number, number]> = {
  chevron: [-0.34, 0.3, 0.6], corner: [0.35, 0.32, -0.9], bracket: [-0.31, -0.3, -0.5], arrow: [0.34, -0.28, 0.9],
}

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
  scene.environmentIntensity = 0.22
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100)
  camera.position.z = 10

  // Coloured lights: one above, one below (where the arcs are), one grazing from the side.
  const top = new THREE.PointLight(0xffffff, 60, 30), bottom = new THREE.PointLight(0xffffff, 60, 30), side = new THREE.PointLight(0xffffff, 30, 30)
  top.position.set(-1, 5, 4); bottom.position.set(1.5, -5, 4); side.position.set(6, 0, 2)
  scene.add(top, bottom, side, new THREE.AmbientLight(0xffffff, 0.08))
  const tint = (r: string[]) => { top.color.set(r[5]!); bottom.color.set(r[3]!); side.color.set(r[6]!) }
  tint(props.ramp)
  const unwatch = watch(() => props.ramp, tint)

  const material = new THREE.MeshPhysicalMaterial({
    color: 0x0d0d10, roughness: 0.52, metalness: 0.15, clearcoat: 0.35, clearcoatRoughness: 0.4, iridescence: 0.45, iridescenceIOR: 1.35,
  })
  const pieces = LOGO.map((p, i) => {
    const shape = new THREE.Shape(p.points.map(([x, y]) => new THREE.Vector2(x, y)))
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.26, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.04, bevelSegments: 5, curveSegments: 1 })
    geo.computeBoundingBox()
    const c = geo.boundingBox!.getCenter(new THREE.Vector3())
    geo.translate(-c.x, -c.y, -c.z)
    const mesh = new THREE.Mesh(geo, material)
    scene.add(mesh)
    return { mesh, logo: c.clone().setZ(0), home: HOME[p.name]!, phase: i * 1.7, spin: (i % 2 ? 1 : -1) * (0.12 + i * 0.03) }
  })

  let w = 1, h = 1, viewW = 1, viewH = 1
  const resize = () => {
    w = el.clientWidth; h = el.clientHeight
    renderer.setSize(w, h, false)
    camera.aspect = w / h; camera.updateProjectionMatrix()
    viewH = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360); viewW = viewH * camera.aspect
  }
  const ro = new ResizeObserver(resize); ro.observe(el); resize()

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const state = { open: still ? 1 : 0 } // 0 = locked together as the logo, 1 = scattered
  const start = () => { if (!still) gsap.to(state, { open: 1, duration: 2.2, ease: 'expo.inOut', delay: 0.35 }) }
  if (document.documentElement.classList.contains('loading')) addEventListener('tl:ready', start, { once: true })
  else start()

  const pointer = { x: 0, y: 0 }, eased = { x: 0, y: 0 }
  const onMove = (e: PointerEvent) => { pointer.x = (e.clientX / innerWidth) * 2 - 1; pointer.y = (e.clientY / innerHeight) * 2 - 1 }
  addEventListener('pointermove', onMove)

  let visible = true
  const io = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting }); io.observe(el)
  let t = 0
  const v = new THREE.Vector3()
  const render = (_: number, dt: number) => {
    if (!visible) return
    if (!still) t += dt / 1000
    eased.x += (pointer.x - eased.x) * 0.05; eased.y += (pointer.y - eased.y) * 0.05
    const r = el.getBoundingClientRect()
    const away = Math.min(Math.max(-r.top / r.height, 0), 1) // 0 → 1 as the hero scrolls out
    camera.position.x = eased.x * 0.6; camera.position.y = -eased.y * 0.4 + away * 0.8
    camera.lookAt(0, away * 0.8, 0)
    const k = state.open
    for (const p of pieces) {
      const [hx, hy, hz] = p.home
      v.set(hx * viewW * (1 + away * 0.35), hy * viewH * (1 + away * 0.35) + away * 0.6, hz).lerp(p.logo, 1 - k)
      v.y += Math.sin(t * 0.6 + p.phase) * 0.08 * k
      p.mesh.position.copy(v)
      p.mesh.rotation.set(
        (Math.sin(t * 0.3 + p.phase) * 0.35 + eased.y * 0.25 + away * 1.2) * k,
        (t * p.spin + Math.cos(t * 0.25 + p.phase) * 0.3 + eased.x * 0.35) * k,
        Math.sin(t * 0.2 + p.phase) * 0.12 * k,
      )
      p.mesh.scale.setScalar(1 - 0.25 * k)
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
