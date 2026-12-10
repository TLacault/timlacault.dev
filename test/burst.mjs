// The close's logo: 60% of a screen above the bottom, at the bottom, then with the pointer on it.
// usage: node test/burst.mjs [width] [outdir]
import puppeteer from 'puppeteer-core'
const [width = '1440', out = '.impeccable/review'] = process.argv.slice(2)
const w = +width, h = w > 800 ? 900 : 844, wait = (ms) => new Promise((r) => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome-stable', headless: true, args: ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist'] })
const p = await b.newPage(); await p.setViewport({ width: w, height: h })
p.on('pageerror', (e) => console.log('[pageerror]', e.message))
await p.goto('http://localhost:3300/', { waitUntil: 'load' }); await wait(4000)
const H = await p.evaluate(() => document.documentElement.scrollHeight)
await p.evaluate((y) => window.scrollTo(0, y), H - h - h * 0.5); await wait(2500)
await p.screenshot({ path: `${out}/burst-0.png` })
await p.evaluate((y) => window.scrollTo(0, y), H); await wait(2500)
await p.screenshot({ path: `${out}/burst-1.png` })
const box = await p.evaluate(() => { const r = document.querySelector('.f-close').getBoundingClientRect(); return [r.left + r.width * 0.77, r.top + r.height / 2] })
await p.mouse.move(box[0], box[1]); await wait(1200)
await p.screenshot({ path: `${out}/burst-2.png` })
await b.close()
