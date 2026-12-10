// Captures the selected-work projects (one per frame).  usage: node test/work.mjs [width] [outdir]
import puppeteer from 'puppeteer-core'
const [width = '1440', out = '.impeccable/review'] = process.argv.slice(2)
const w = +width, h = w > 800 ? 900 : 844, wait = (ms) => new Promise((r) => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome-stable', headless: true, args: ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist'] })
const p = await b.newPage(); await p.setViewport({ width: w, height: h, isMobile: w < 800, hasTouch: w < 800 })
p.on('pageerror', (e) => console.log('[pageerror]', e.message))
p.on('console', (m) => m.type() === 'error' && console.log('[console]', m.text()))
await p.goto('http://localhost:3300/', { waitUntil: 'load' }); await wait(4000)
const ys = await p.evaluate(() => [...document.querySelectorAll('.project')].map((e) => e.getBoundingClientRect().top + scrollY - 40))
for (const [i, y] of ys.entries()) { await p.evaluate((v) => scrollTo(0, v), y); await wait(2000); await p.screenshot({ path: `${out}/work-${w}-${i}.png` }) }
await b.close()
