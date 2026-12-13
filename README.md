<a href="https://timlacault.dev"><img src=".github/readme/banner.webp" alt="timlacault.dev: my portfolio as a desktop" width="100%"></a>

<p align="center">
  <a href="https://timlacault.dev"><img src="https://img.shields.io/badge/live-timlacault.dev-ada2ff?style=flat-square" alt="Live"></a>
  <img src="https://img.shields.io/badge/Nuxt-4-c9f26b?style=flat-square&logo=nuxt&logoColor=white" alt="Nuxt 4">
  <img src="https://img.shields.io/badge/three.js-WebGL-ff9a8a?style=flat-square&logo=threedotjs&logoColor=white" alt="three.js">
  <img src="https://img.shields.io/badge/license-MIT-d9a2ff?style=flat-square" alt="MIT">
</p>

My portfolio, built as a desktop instead of a one-pager. Four workspaces (Home, Projects, Freelance, Contact), each with its own colourway, switched from a dock like a real OS. Windows of frosted glass float over a live WebGL wallpaper, and the 3D logo assembles itself every time you switch.

It's written for two kinds of visitors: local businesses deciding whether to hire me for their website, and engineering leads looking at me for an internship. Both should find **Work with me** within one screen.

## Workspaces

<table>
  <tr>
    <td width="50%"><img src=".github/readme/home.webp" alt="Home workspace"><br><b>Home</b> · who I am, what I'm open to, a live clock and my latest push.</td>
    <td width="50%"><img src=".github/readme/projects.webp" alt="Projects workspace"><br><b>Projects</b> · case studies for the big builds, contour fields for the smaller ones.</td>
  </tr>
  <tr>
    <td width="50%"><img src=".github/readme/freelance.webp" alt="Freelance workspace"><br><b>Freelance</b> · the offer, the 25 client sites live, how a project goes.</td>
    <td width="50%"><img src=".github/readme/contact.webp" alt="Contact workspace"><br><b>Contact</b> · a message form, a Cal.com booking widget, and where I am right now.</td>
  </tr>
</table>

<img src=".github/readme/mobile.webp" alt="Home on a phone" width="240" align="right">

## What's going on under the glass

- **The wallpaper** is a mesh gradient shader ([paper-design/shaders](https://github.com/paper-design/shaders)) tinted with the workspace's key colour, with film grain on top. The frosted windows take their colour from it.
- **The contour fields** inside some windows all come from one hidden WebGL2 context: each frame, the field for each visible window is drawn at that window's size and copied onto its own canvas. Scroll speed winds the ripples up.
- **The 3D logo** is the mark's four pieces, extruded and bevelled in satin black (three.js). They reflect a small room lit with soft panels in the workspace's colours, so every workspace tints the logo its own way. Each colourway's reflections are built once, while the browser is idle, so a switch only swaps them.
- **Switching workspaces** shows a loader whose logo flies in the destination's way (closing up, rising from depth, spiralling in, flying in from the bottom left), then hands over to the hero's logo on the same camera, so the handover is seamless.
- **Behind the windows**, more pieces drift: whole logos opening as they cross the screen on Home, a deep parallax field on Projects, an orbit on Freelance, a flight path on Contact.
- **Respectful by default**: `prefers-reduced-motion` gets everything placed and still, the whole site is in English and French, and the workspaces can be reached by keyboard.

The phone layout keeps the same desktop: the dock moves to the bottom and the windows stack.

## Stack

Nuxt 4 (static generation) · TypeScript · three.js · [@paper-design/shaders](https://github.com/paper-design/shaders) · GSAP · motion-v · Lenis · EmailJS · Cal.com embed

```text
app/
  pages/          index, projects, freelance, contact: one workspace each
  components/     Field (wallpaper + contour fields), Mark3D (the logo), Drift3D (background pieces),
                  Loader, Bar (the dock), Win (a glass window), Foot
  utils/          workspaces.ts (routes, colourways), mark3d.ts (shared 3D parts), logo.ts (the mark's geometry)
  data/           projects.ts: projects, client sites, smaller builds
test/             headless Chrome checks: switches, loading, carousel, screenshots
```

## Run it

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm test         # unit tests (Vitest)
pnpm generate     # static build in .output/public
```

The checks in `test/` drive headless Chrome against the dev server: `node test/switches.mjs` stress-tests workspace switches and fails if a WebGL context is lost, and `node test/shoot.mjs 1440 /` takes screenshots.

`pnpm ship` deploys: it refuses uncommitted changes, generates the site, keeps the previous version on the server as a rollback, uploads with rsync and checks that the live site answers.

## License

MIT. The code is free to read and reuse. The content (text, photos, client screenshots) is mine and my clients'.
