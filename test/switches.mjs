// Stress test for workspace switches: keys pressed during the first load, then 25 random sequences of 1-4
// switches with random gaps. After each, the cover must be gone and the page be the last one asked for. At the end,
// no WebGL context but a released mark's may have been lost (browsers keep ~16, then drop the oldest: the wallpaper).
// usage: node test/switches.mjs   (dev server on :3300)
import puppeteer from 'puppeteer-core'
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome-stable', headless: true, args: ['--use-gl=angle','--use-angle=gl-egl','--ignore-gpu-blocklist'] })
const p = await b.newPage(); await p.setViewport({ width: 1440, height: 900 })
await p.evaluateOnNewDocument(() => {
  window.__lost = []
  addEventListener('webglcontextlost', (e) => { if (!e.target.closest?.('.mark3d')) window.__lost.push(e.target.parentElement?.className || '?') }, true)
})
p.on('pageerror', (e) => console.log('[pageerror]', e.message))
const PATH = { 1: '/', 2: '/projects', 3: '/freelance', 4: '/contact' }
const state = () => p.evaluate(() => ({ path: location.pathname, cls: document.documentElement.className, vis: getComputedStyle(document.querySelector('.loader')).visibility }))
const good = (s, want) => s.path === want && !/ld-on|ld-shut|ld-switch|loading/.test(s.cls) && s.vis === 'hidden'
// keys during the first load: ignored, the load finishes on the page it started on
await p.goto('http://localhost:3300/projects', { waitUntil: 'domcontentloaded' })
for (const n of [1, 3, 4]) { await wait(400); await p.keyboard.press(`Digit${n}`) }
await wait(9000)
let s = await state(); console.log(good(s, '/projects') ? 'ok  ' : 'BAD ', 'keys during first load', JSON.stringify(s))
let bad = good(s, '/projects') ? 0 : 1
for (let i = 0; i < 25; i++) {
  const seq = Array.from({ length: 1 + Math.floor(rnd() * 4) }, () => [1 + Math.floor(rnd() * 4), Math.floor(rnd() * 2600)])
  for (const [n, gap] of seq) { await p.keyboard.press(`Digit${n}`); await wait(gap) }
  await wait(4500)
  s = await state()
  const ok = good(s, PATH[seq.at(-1)[0]]); if (!ok) bad++
  if (!ok) console.log('BAD ', seq.map(([n, g]) => `${n}(+${g})`).join(' '), JSON.stringify(s))
}
// 24 switches a second apart: each mounts a hero, past the browser's context limit
for (let i = 0; i < 24; i++) { await p.keyboard.press(`Digit${1 + (i % 4)}`); await wait(1000) }
await wait(4500)
const lost = await p.evaluate(() => window.__lost)
if (lost.length) { bad++; console.log('BAD  contexts lost:', lost.join(', ')) }
console.log(bad ? `${bad} failing` : 'fuzz: all ok')
await b.close()
