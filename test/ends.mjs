// Captures the hero once the 3D mark has scattered, a mid-way frame of the footer assembling, and the page bottom.
// usage: node test/ends.mjs [width] [path] [outdir]
import puppeteer from 'puppeteer-core'
const [width = '1440', path = '/', out = '.impeccable/review'] = process.argv.slice(2)
const w = +width, h = w > 800 ? 900 : 844, wait = (ms) => new Promise((r) => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome-stable', headless: true, args: ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist'] })
const p = await b.newPage(); await p.setViewport({ width: w, height: h, isMobile: w < 800, hasTouch: w < 800 })
p.on('pageerror', (e) => console.log('[pageerror]', e.message))
await p.goto('http://localhost:3300' + path, { waitUntil: 'load' }); await wait(5000)
await p.screenshot({ path: `${out}/end-top-${w}.png` })
const H = await p.evaluate(() => document.documentElement.scrollHeight)
await p.evaluate((y) => window.scrollTo(0, y), H - h - 280); await wait(3000)
await p.screenshot({ path: `${out}/end-mid-${w}.png` })
await p.evaluate((y) => window.scrollTo(0, y), H); await wait(1500)
await p.screenshot({ path: `${out}/end-bottom-${w}.png` })
await b.close()
