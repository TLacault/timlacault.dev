// Screenshots the v3 home: first viewport and full page at a width, logs console errors.
// usage: node test/shoot.mjs [width] [path] [outdir]   (dev server on :3000)
// Headless Chrome on the real GPU (ANGLE GL-EGL); without one: CHROME_ARGS='--use-angle=swiftshader --enable-unsafe-swiftshader'
import puppeteer from 'puppeteer-core'
const [width = '1440', path = '/', out = '.impeccable/review'] = process.argv.slice(2)
const w = +width, h = w > 800 ? 900 : 844
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome-stable', headless: true,
  args: (process.env.CHROME_ARGS ?? '--use-gl=angle --use-angle=gl-egl --ignore-gpu-blocklist').split(' ') })
const p = await b.newPage()
if (process.env.LANG_FR) await p.evaluateOnNewDocument(() => localStorage.setItem('tl-lang', 'fr'))
await p.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: w < 800, hasTouch: w < 800 })
p.on('console', (m) => ['error', 'warn'].includes(m.type()) && console.log(`[${m.type()}]`, m.text().slice(0, 600), m.args().length))
p.on('pageerror', (e) => console.log('[pageerror]', e.message))
await p.goto('http://localhost:3300' + path, { waitUntil: 'load' })
await wait(2500)
const tag = w > 800 ? 'desktop' : 'mobile'
await p.screenshot({ path: `${out}/${tag}-fold.png` })
// Scroll through so every window pops in, then back to the top for the full-page capture.
const H = await p.evaluate(() => document.body.scrollHeight)
let i = 0
for (let y = 0; y < H; y += h / 2) { await p.evaluate((y) => window.scrollTo(0, y), y); await wait(350); if (process.env.STEPS && y % h === 0) await p.screenshot({ path: `${out}/${tag}-step${i++}.png` }) }
await p.evaluate(() => window.scrollTo(0, 0)); await wait(800)
await p.screenshot({ path: `${out}/${tag}.png`, fullPage: true })
console.log('scrollWidth', await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]))
await b.close()
