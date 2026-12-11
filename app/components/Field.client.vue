<script setup lang="ts">
import gsap from 'gsap'
import type Lenis from 'lenis'

// One hidden WebGL2 context renders every field. Each field window owns a 2D canvas (inside the window, so
// its corners, scroll and slide are the window's own); every frame the field of the window's kind is drawn
// at the window's size and copied into it. The wallpaper, a dim field glowing through the gaps, is this
// component's own fixed canvas and stays put while workspaces slide, as in Hyprland.
// Drawn at SCALE × CSS px and scaled up: the bands are soft anyway. Scroll speed drives the ripples.
// No grain (Tim, 2026-12-10: clean and new), only an invisible static dither against banding.
const props = defineProps<{ ramp: string[] }>()
const canvas = useTemplateRef<HTMLCanvasElement>('cv')
const SCALE = 0.75
const WALL = 4 // kind index of the wallpaper

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uT, uKind, uGain, uShift;
uniform vec3 uRamp[8];
out vec4 o;

vec3 ramp(float x) {
  x = clamp(x, 0., 1.) * 7.;
  int i = int(floor(x));
  return mix(uRamp[i], uRamp[min(i + 1, 7)], fract(x));
}
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

// One family of contour bands: phase sets where the bands are, env how strong they are there.
// Colour climbs the ramp with strength and shifts across each band's width (the iridescent fringe).
vec3 bands(float phase, float env, float hue) {
  float f = fract(phase);
  float b = 1. - smoothstep(0., .88, abs(f - .5) * 2.);
  b = b * b * (3. - 2. * b);
  hue += .04 * sin(floor(phase) * 1.7);
  return ramp(min(env * .82 + (f - .5) * .26 + hue, .86)) * b * env * 1.05 + ramp(env * .4) * env * env * .42;
}

// q: window-local, centred, in units of the window's height (x spans ±a/2).
vec3 field(float k, vec2 q, float a, float t) {
  if (k < .5) { // arcs: wide ripples rising from the top and bottom edges
    vec2 e1 = vec2((q.x - sin(t * .11) * .08) * .38, q.y - .6), e2 = vec2((q.x + sin(t * .09 + 1.) * .1) * .4, q.y + .62);
    float d1 = length(e1), d2 = length(e2);
    // hue shifts along each arc, so the bands turn from lilac to cyan to green across the window
    return bands(d1 * 11. - t * .4, smoothstep(.48, .06, d1), .04 + e1.x * .55)
         + bands(d2 * 11. - t * .36, smoothstep(.46, .06, d2), -.03 - e2.x * .55);
  }
  if (k < 1.5) { // rings: concentric rings swelling out of the top-right corner, the rest left clear for text
    float d = length(q - vec2(a * .5 + .08, .58));
    return bands(d * 8. - t * .28, smoothstep(.95, .12, d) * (.92 + .08 * sin(t * 1.1)), .02);
  }
  if (k < 2.5) { // blobs: nested contour eyes drifting down a diagonal from the top-right corner
    float s = 0.;
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      vec2 c = vec2(a * .5 - .1 - fi * .17 + sin(t * .23 + fi * 2.1) * .04, .4 - fi * .14 + cos(t * .19 + fi) * .04);
      s += .035 / (dot(q - c, q - c) + .01);
    }
    return bands(log(s) * 2.6 - t * .26, smoothstep(1.1, 4., s), 0.);
  }
  if (k > 4.5 && k < 5.5) { // pool: two big nested contour eyes along the right edge, kept low behind text
    float s = 0.;
    for (int i = 0; i < 2; i++) {
      float fi = float(i);
      vec2 c = vec2(a * .5 - .02 + sin(t * .17 + fi * 2.4) * .07, (fi < .5 ? .3 : -.28) + cos(t * .13 + fi) * .06);
      s += .1 / (dot(q - c, q - c) + .015);
    }
    return bands(log(s) * 2.2 - t * .22, smoothstep(.9, 3.4, s), 0.) * .72;
  }
  if (k > 5.5) { // pebbles: the same contours around five long pebbles slowly circling near the right edge
    float s = 0.;
    for (int i = 0; i < 5; i++) {
      float fi = float(i), w = t * .07 + fi * 1.2566;
      vec2 c = vec2(a * .5 + .02, .2) + vec2(cos(w), sin(w)) * .24;
      vec2 d = q - c;
      float r = fi * .9 + t * .05; // each pebble's long axis turns on its own
      d = mat2(cos(r), -sin(r), sin(r), cos(r)) * d * vec2(.55, 1.6);
      s += .022 / (dot(d, d) + .006);
    }
    return bands(log(s) * 2.4 - t * .24, smoothstep(1., 3.6, s), .03) * .6;
  }
  // fan: leaning petals from the bottom-right corner (text sits on the left)
  vec2 p = q - vec2(a * .5 + .15, -.65);
  float r = length(p), ang = atan(p.y, p.x);
  return bands(ang * 11. + sin(r * 3.2 - t * .45) * .5 - t * .09, smoothstep(1.9, .35, r) * smoothstep(.05, .45, r), 0.);
}

// The wallpaper: the whole screen. Five big soft glows of the colourway wander slowly (an aurora the frosted
// glass windows pick their tint from), with the blobs' contour bands faint on top.
vec3 wallpaper(vec2 q, float a, float t) {
  vec3 c = vec3(.028, .028, .034);
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    vec2 m = vec2(a * .48 * sin(t * (.05 + fi * .013) + fi * 1.7), .46 * cos(t * (.04 + fi * .011) + fi * 2.3));
    float d = length((q - m) * vec2(.8, 1.));
    c += ramp(.3 + fi * .1) * smoothstep(.85, 0., d) * .32;
  }
  return c + field(2., q * .7, a, t) * .22;
}

void main() {
  vec2 px = gl_FragCoord.xy;
  vec2 q = (px - uRes * .5) / uRes.y; // centred, in units of the height
  float a = uRes.x / uRes.y;
  vec3 col = abs(uKind - 4.) < .5
    // the wallpaper drifts at a fraction of the scroll
    ? wallpaper(q - vec2(0., uShift), a, uT * .4)
    : vec3(.086, .086, .094) + field(uKind, q, a, uT) * uGain;
  col += (hash(floor(px)) - .5) / 255.; // static dither against banding, not visible as grain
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
  const gc = document.createElement('canvas')
  const gl = gc.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'low-power' })
  const wall = c.getContext('2d')
  if (!gl || !wall) return // no WebGL: the wallpaper colour and window surfaces still stand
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
  const U = { res: u('uRes'), t: u('uT'), ramp: u('uRamp'), kind: u('uKind'), gain: u('uGain'), shift: u('uShift') }

  const setRamp = (r: string[]) => gl.uniform3fv(U.ramp, r.flatMap(hex))
  setRamp(props.ramp)
  const unwatch = watch(() => props.ramp, setRamp)

  // Draw one field at w × h device px and copy it onto a 2D canvas (GL's origin is bottom-left).
  const paint = (ctx: CanvasRenderingContext2D, w: number, h: number, kind: number, gain: number) => {
    if (gc.width < w || gc.height < h) { gc.width = Math.max(gc.width, w); gc.height = Math.max(gc.height, h) }
    gl.viewport(0, 0, w, h)
    gl.uniform2f(U.res, w, h); gl.uniform1f(U.kind, kind); gl.uniform1f(U.gain, gain)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    ctx.drawImage(gc, 0, gc.height - h, w, h, 0, 0, w, h)
  }
  const fit = (cv: HTMLCanvasElement, cssW: number, cssH: number) => {
    const w = Math.max(1, Math.round(cssW * SCALE)), h = Math.max(1, Math.round(cssH * SCALE))
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h }
    return [w, h] as const
  }

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const lenis = nuxt.$lenis as Lenis | null
  const gains = new WeakMap<HTMLElement, number>()
  let t = 7, energy = 0

  const render = (_time: number, dt: number) => {
    // Scroll is this site's music: speed spins the ripples up, then they settle.
    energy += (Math.min(Math.abs(lenis?.velocity ?? 0) * 0.12, 4) - energy) * 0.06
    if (!still) t += (dt / 1000) * (0.8 + energy)
    gl.uniform1f(U.t, t)
    gl.uniform1f(U.shift, (scrollY * 0.15) / innerHeight) // parallax: the wallpaper moves at 15% of the page
    paint(wall, ...fit(c, innerWidth, innerHeight), WALL, 1)
    for (const f of fieldWindows) {
      const b = f.el.getBoundingClientRect()
      if (b.bottom < 0 || b.top > innerHeight || b.width === 0) continue
      const g = (gains.get(f.el) ?? 0.7) + ((f.focused() ? 1 : 0.68) - (gains.get(f.el) ?? 0.7)) * 0.08
      gains.set(f.el, g)
      // Layout size, not the rect: the rect includes the pop-in's scale.
      const own = f.ramp()
      if (own) setRamp(own)
      paint(f.ctx, ...fit(f.canvas, f.canvas.clientWidth, f.canvas.clientHeight), FIELD_KINDS.indexOf(f.kind), g)
      if (own) setRamp(props.ramp)
    }
  }
  gsap.ticker.add(render)
  stop = () => { gsap.ticker.remove(render); unwatch() }
})
</script>

<template>
  <canvas ref="cv" class="field" aria-hidden="true" />
</template>

<style scoped>
.field { position: fixed; inset: 0; width: 100%; height: 100%; z-index: 0; pointer-events: none; }
</style>
