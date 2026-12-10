// Records the first load (loader → hero) as frames.  usage: node test/load.mjs [outdir]
import puppeteer from 'puppeteer-core'
const out = process.argv[2] ?? '.impeccable/review'
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome-stable', headless: true, args: ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist'] })
const p = await b.newPage(); await p.setViewport({ width: 1440, height: 900 })
p.on('pageerror', (e) => console.log('[pageerror]', e.message))
p.goto('http://localhost:3300/')
const t0 = Date.now()
for (let i = 0; i < 8; i++) { await new Promise((r) => setTimeout(r, i ? 350 : 500)); await p.screenshot({ path: `${out}/load-${i}.png` }).catch(() => {}); console.log(i, Date.now() - t0) }
console.log('scrollWidth', await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]))
await b.close()
