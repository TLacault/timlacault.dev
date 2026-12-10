// Records a workspace switch (1 → 2) as frames: the cover shuts over the workspace, the route changes, it opens.
// usage: node test/switch.mjs [outdir]
import puppeteer from 'puppeteer-core'
const out = process.argv[2] ?? '.impeccable/review'
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome-stable', headless: true, args: ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist'] })
const p = await b.newPage(); await p.setViewport({ width: 1440, height: 900 })
await p.goto('http://localhost:3300/', { waitUntil: 'load' }); await new Promise((r) => setTimeout(r, 4000))
const bar = () => p.evaluate(() => { const r = document.querySelector('.bar').getBoundingClientRect(); return `${r.left},${r.top},${r.width}` })
console.log('bar before', await bar())
await p.keyboard.press('2')
for (let i = 0; i < 8; i++) { await p.screenshot({ path: `${out}/switch-${i}.png` }); await new Promise((r) => setTimeout(r, 220)) }
await new Promise((r) => setTimeout(r, 600)); console.log('bar after', await bar())
await b.close()
