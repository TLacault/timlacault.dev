<script setup lang="ts">
import gsap from 'gsap'
import type Lenis from 'lenis'

// One WebGL2 canvas, fixed behind the page. Every frame it reads the rects of the registered field windows
// (utils/workspaces.ts) and draws a contour field of each window's kind inside its rounded rect; everywhere
// else it draws the wallpaper, a dim field that glows through the gaps between windows.
// Drawn at SCALE × CSS px and scaled up: the softness is intended. Scroll speed drives the ripples.
const props = defineProps<{ ramp: string[] }>()
const canvas = useTemplateRef<HTMLCanvasElement>('cv')
const SCALE = 0.6
const MAX = 8

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uT, uClock, uR, uWall;
uniform vec3 uRamp[8];
uniform vec4 uRect[${MAX}];
uniform float uKind[${MAX}], uGain[${MAX}];
uniform int uN;
out vec4 o;

vec3 ramp(float x) {
  x = clamp(x, 0., 1.) * 7.;
  int i = int(floor(x));
  return mix(uRamp[i], uRamp[min(i + 1, 7)], fract(x));
}
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float sdBox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }

// One family of contour bands: phase sets where the bands are, env how strong they are there.
// Colour climbs the ramp with strength and shifts across each band's width (the iridescent fringe).
vec3 bands(float phase, float env, float hue) {
  float f = fract(phase);
  float b = 1. - smoothstep(0., .92, abs(f - .5) * 2.);
  b *= b;
  hue += .05 * sin(floor(phase) * 1.7);
  return ramp(env * .9 + (f - .5) * .32 + hue) * b * env * 1.35 + ramp(env * .45) * env * env * .5;
}

// q: window-local, centred, in units of the window's height (x spans ±a/2).
vec3 field(float k, vec2 q, float a, float t) {
  if (k < .5) { // arcs: wide ripples rising from the top and bottom edges
    vec2 e1 = vec2(q.x * .38, q.y - .6), e2 = vec2(q.x * .38, q.y + .6);
    float d1 = length(e1), d2 = length(e2);
    return bands(d1 * 12. - t * .55, smoothstep(.5, .06, d1), .04)
         + bands(d2 * 12. - t * .55, smoothstep(.5, .06, d2), -.02);
  }
  if (k < 1.5) { // rings: a huge ring from the top corner, a disc from the opposite bottom corner
    float d1 = length(q - vec2(a * .5 + .05, .62)), d2 = length(q - vec2(-a * .5 - .1, -.6));
    float ring = exp(-pow((d1 - .78) / .3, 2.)) * (.9 + .1 * sin(t * 1.6));
    return bands(d1 * 6.5 - t * .3, ring, .05) + bands(d2 * 7. + t * .25, smoothstep(.75, .05, d2), -.1);
  }
  if (k < 2.5) { // blobs: nested contour eyes drifting down a diagonal from the top-right corner
    float s = 0.;
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      vec2 c = vec2(a * .5 - .1 - fi * .17 + sin(t * .23 + fi * 2.1) * .04, .4 - fi * .14 + cos(t * .19 + fi) * .04);
      s += .035 / (dot(q - c, q - c) + .01);
    }
    return bands(log(s) * 2.6 - t * .35, smoothstep(1.1, 4., s), 0.);
  }
  // fan: leaning petals from the bottom corner
  vec2 p = q - vec2(-a * .5 - .15, -.65);
  float r = length(p), ang = atan(p.y, p.x);
  return bands(ang * 11. + sin(r * 3.2 - t * .6) * .55 - t * .12, smoothstep(1.9, .35, r) * smoothstep(.05, .45, r), 0.);
}

void main() {
  vec2 px = gl_FragCoord.xy;
  // Wallpaper: a slow blob field over the whole screen, kept dim.
  vec2 w = (px - uRes * .5) / uRes.y;
  vec3 col = vec3(.047, .047, .055) + field(2., w * .7, uRes.x / uRes.y, uT * .4) * uWall;
  for (int i = 0; i < ${MAX}; i++) {
    if (i >= uN) break;
    vec4 r = uRect[i];
    float sd = sdBox(px - (r.xy + r.zw * .5), r.zw * .5, uR);
    if (sd > 1.) continue;
    vec2 q = (px - (r.xy + r.zw * .5)) / r.w;
    vec3 c = vec3(.086, .086, .094) + field(uKind[i], q, r.z / r.w, uT) * uGain[i];
    col = mix(col, c, smoothstep(1., -1., sd));
  }
  // Grain, re-rolled 12 times a second, stronger on colour.
  float g = hash(floor(px) + floor(uClock * 12.) * vec2(37.1, 17.3)) - .5;
  col += g * (.035 + .09 * dot(col, vec3(.3, .5, .2)));
  o = vec4(col, 1.);
}`

const VERT = `#version 300 es
void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(p, 0., 1.); }`

const nuxt = useNuxtApp()
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)

let stop = () => {}
onBeforeUnmount(() => stop())
onMounted(async () => {
  await nextTick() // .client components render after mount (Nuxt docs): the canvas exists from here
  const c = canvas.value
  if (!c) return
  const gl = c.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' })
  if (!gl) return // no WebGL: the CSS wallpaper colour and window surfaces still stand
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src); gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s))
    return s
  }
  const prog = gl.createProgram()!
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG))
  gl.linkProgram(prog); gl.useProgram(prog)
  gl.bindVertexArray(gl.createVertexArray())
  const u = (n: string) => gl.getUniformLocation(prog, n)
  const U = { res: u('uRes'), t: u('uT'), clock: u('uClock'), r: u('uR'), wall: u('uWall'), ramp: u('uRamp'), rect: u('uRect'), kind: u('uKind'), gain: u('uGain'), n: u('uN') }

  const setRamp = (r: string[]) => gl.uniform3fv(U.ramp, r.flatMap(hex))
  setRamp(props.ramp)
  const unwatch = watch(() => props.ramp, setRamp)

  const resize = () => {
    c.width = Math.round(innerWidth * SCALE); c.height = Math.round(innerHeight * SCALE)
    gl.viewport(0, 0, c.width, c.height)
    gl.uniform2f(U.res, c.width, c.height)
  }
  resize()
  addEventListener('resize', resize)

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const lenis = nuxt.$lenis as Lenis | null
  const gains = new WeakMap<HTMLElement, number>()
  const rects = new Float32Array(MAX * 4), kinds = new Float32Array(MAX), gainArr = new Float32Array(MAX)
  let t = 7, energy = 0

  const render = (_time: number, dt: number) => {
    // Scroll is this site's music: speed spins the ripples up, then they settle.
    energy += (Math.min(Math.abs(lenis?.velocity ?? 0) * 0.12, 4) - energy) * 0.06
    if (!still) t += (dt / 1000) * (1 + energy)
    let n = 0
    for (const f of fieldWindows) {
      if (n >= MAX) break
      const b = f.el.getBoundingClientRect()
      if (b.bottom < 0 || b.top > innerHeight || b.width === 0) continue
      const op = +getComputedStyle(f.el).opacity // fades with the window's pop-in
      const g = (gains.get(f.el) ?? 0.7) + ((f.focused() ? 1 : 0.68) - (gains.get(f.el) ?? 0.7)) * 0.08
      gains.set(f.el, g)
      rects.set([b.left * SCALE, (innerHeight - b.bottom) * SCALE, b.width * SCALE, b.height * SCALE], n * 4)
      kinds[n] = FIELD_KINDS.indexOf(f.kind); gainArr[n] = g * op
      n++
    }
    gl.uniform4fv(U.rect, rects); gl.uniform1fv(U.kind, kinds); gl.uniform1fv(U.gain, gainArr); gl.uniform1i(U.n, n)
    gl.uniform1f(U.t, t); gl.uniform1f(U.clock, still ? 0 : performance.now() / 1000)
    gl.uniform1f(U.r, 14 * SCALE); gl.uniform1f(U.wall, 0.22)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  gsap.ticker.add(render) // after Lenis (motion plugin), so rects are read after the scroll moved
  stop = () => { gsap.ticker.remove(render); removeEventListener('resize', resize); unwatch() }
})
</script>

<template>
  <canvas ref="cv" class="field" aria-hidden="true" />
</template>

<style scoped>
.field { position: fixed; inset: 0; width: 100%; height: 100%; z-index: 0; pointer-events: none; }
</style>
