// The client carousel: at rest, mid-drag, after landing, and with the custom cursor (pointer devices).
// usage: node test/carousel.mjs [width] [outdir]
import puppeteer from 'puppeteer-core'
const [width = '1440', out = '.impeccable/review'] = process.argv.slice(2)
const w = +width, h = w > 800 ? 900 : 844, wait = (ms) => new Promise((r) => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome-stable', headless: true, args: ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist'] })
const p = await b.newPage(); await p.setViewport({ width: w, height: h })
p.on('pageerror', (e) => console.log('[pageerror]', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('[console]', m.text()))
await p.goto('http://localhost:3300/', { waitUntil: 'load' }); await wait(4000)
const y = await p.evaluate(() => document.querySelector('.carousel').getBoundingClientRect().top + scrollY - 180)
await p.evaluate((v) => scrollTo(0, v), y); await wait(2000)
await p.screenshot({ path: `${out}/car-0.png` })
const r = await p.evaluate(() => { const r = document.querySelector('.stage').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] })
await p.mouse.move(r[0] + 200, r[1]); await p.mouse.down(); await p.mouse.move(r[0] - 60, r[1], { steps: 8 })
await p.screenshot({ path: `${out}/car-1.png` })
await p.mouse.up(); await wait(1400)
await p.screenshot({ path: `${out}/car-2.png` })
console.log('active', await p.evaluate(() => document.querySelector('.count .now').textContent))
await b.close()
