import type * as T from 'three'

// The 3D logo's shared parts, for <Mark3D> and <Drift3D> (three.js is loaded on demand, so it's passed in).

/** The environment the satin black reflects: a dark room with soft panels of the colourway around it. */
export function logoEnvironment(THREE: typeof T, pmrem: T.PMREMGenerator, r: string[]) {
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
  const rt = pmrem.fromScene(room, 0.03)
  room.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); o.material.dispose() } })
  return rt
}

/** Between matte and mirror: satin black. */
export const logoMaterial = (THREE: typeof T) => new THREE.MeshPhysicalMaterial({
  color: 0x3a3a42, metalness: 0.6, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.12,
})

/** The four pieces extruded and bevelled, each centred on itself; `logo` is where its centre sits in the logo. */
export const logoPieces = (THREE: typeof T) => LOGO.map((p) => {
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape(p.points.map(([x, y]) => new THREE.Vector2(x, y))),
    { depth: 0.26, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.04, bevelSegments: 5, curveSegments: 1 })
  geo.computeBoundingBox()
  const c = geo.boundingBox!.getCenter(new THREE.Vector3())
  geo.translate(-c.x, -c.y, -c.z)
  return { name: p.name, geo, logo: c.setZ(0) }
})

// Safari has no requestIdleCallback: a timeout stands in.
const idleCall = (f: () => void) => (globalThis.requestIdleCallback ? requestIdleCallback(f, { timeout: 4000 }) : setTimeout(f, 300) as unknown as number)
const idleCancel = (id: number) => (globalThis.cancelIdleCallback ? cancelIdleCallback(id) : clearTimeout(id))

/** One environment per colourway, built once and kept: a switch only swaps them. Building one (PMREM) blocks the
 *  main thread, heavily on phones, and a switch starts its fade in that same moment. `warm` builds the rest while
 *  the browser is idle, one per idle moment. */
export function logoEnvironments(THREE: typeof T, pmrem: T.PMREMGenerator) {
  const made = new Map<string, T.WebGLRenderTarget>()
  const get = (r: string[]) => {
    let rt = made.get(r.join())
    if (!rt) made.set(r.join(), rt = logoEnvironment(THREE, pmrem, r))
    return rt
  }
  let idle = 0
  const warm = (ramps: string[][]) => {
    const next = ramps.find((r) => !made.has(r.join()))
    if (next) idle = idleCall(() => { get(next); warm(ramps) })
  }
  const dispose = () => { idleCancel(idle); made.forEach((rt) => rt.dispose()); made.clear() }
  return { get, warm, dispose }
}
