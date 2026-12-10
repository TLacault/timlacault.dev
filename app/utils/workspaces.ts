import type { Txt } from '~/composables/useLang'

// The site is a desktop: one workspace per route, each with its own colourway (8-stop ramp, dark → light,
// for the contour fields, plus a key colour for text on them). Neighbours never share a colourway.
// icon: SVG path data on a 24px grid, 1.75 round stroke (Lucide shapes, ISC licence).
export interface Workspace { n: number, path: string, label: Txt, icon: string[], ramp: string[], key: string }

const ICONS = {
  home: ['M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8', 'M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'],
  layers: ['M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z', 'M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12', 'M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17'],
  briefcase: ['M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16', 'M4 6h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z'],
  send: ['M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z', 'm21.854 2.147-10.94 10.939'],
}

export const workspaces: Workspace[] = [
  { n: 1, icon: ICONS.home, path: '/', label: { en: 'Home', fr: 'Accueil' }, key: '#ada2ff',
    ramp: ['#1b1736', '#3b2c8f', '#5a4be0', '#4b86f2', '#3ec7da', '#5ee3a1', '#c7f36b', '#f5f2b4'] },
  { n: 2, icon: ICONS.layers, path: '/projects', label: { en: 'Projects', fr: 'Projets' }, key: '#ff9a8a',
    ramp: ['#2a1316', '#6d1e2e', '#c2394d', '#f0665a', '#ff9b5d', '#ffd17b', '#ffeac6', '#bba8ff'] },
  { n: 3, icon: ICONS.briefcase, path: '/freelance', label: { en: 'Freelance', fr: 'Freelance' }, key: '#c9f26b',
    ramp: ['#16200f', '#2e4c1a', '#4d8a2a', '#8fcf3b', '#d8f26b', '#6fe3d0', '#8cb7ff', '#e7ddff'] },
  { n: 4, icon: ICONS.send, path: '/contact', label: { en: 'Contact', fr: 'Contact' }, key: '#94d9ff',
    ramp: ['#0e1926', '#15395c', '#2463a8', '#3e9be0', '#7fd6f5', '#c3f3ff', '#e8c9ff', '#ff9fc9'] },
]

export const wsOf = (path: string) => workspaces.find((w) => w.path === path) ?? workspaces[0]!

/** CSS custom properties for a workspace: --r1..--r8 and --key. Set on <html> by app.vue. */
export const wsVars = (w: Workspace) => Object.fromEntries([...w.ramp.map((c, i) => [`--r${i + 1}`, c]), ['--key', w.key]])

// Field windows register here with their own canvas; <Field> paints into it every frame. Plain Set on purpose: it changes
// as windows mount and unmount and nothing should re-render because of it.
export type FieldKind = 'arcs' | 'rings' | 'blobs' | 'fan' | 'wall' | 'pool' | 'pebbles' // index = shader kind; 4 is the wallpaper
export const FIELD_KINDS: FieldKind[] = ['arcs', 'rings', 'blobs', 'fan', 'wall', 'pool', 'pebbles']
export interface FieldWindow { el: HTMLElement, canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, kind: FieldKind, focused: () => boolean, ramp: () => string[] | undefined }
export const fieldWindows = new Set<FieldWindow>()
