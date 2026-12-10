import type { Txt } from '~/composables/useLang'

// The site is a desktop: one workspace per route, each with its own colourway (8-stop ramp, dark → light,
// for the contour fields, plus a key colour for text on them). Neighbours never share a colourway.
export interface Workspace { n: number, path: string, label: Txt, ramp: string[], key: string }

export const workspaces: Workspace[] = [
  { n: 1, path: '/', label: { en: 'Me', fr: 'Moi' }, key: '#ada2ff',
    ramp: ['#1b1736', '#3b2c8f', '#5a4be0', '#4b86f2', '#3ec7da', '#5ee3a1', '#c7f36b', '#f5f2b4'] },
  { n: 2, path: '/projects', label: { en: 'Projects', fr: 'Projets' }, key: '#ff9a8a',
    ramp: ['#2a1316', '#6d1e2e', '#c2394d', '#f0665a', '#ff9b5d', '#ffd17b', '#ffeac6', '#bba8ff'] },
  { n: 3, path: '/freelance', label: { en: 'Freelance', fr: 'Freelance' }, key: '#c9f26b',
    ramp: ['#16200f', '#2e4c1a', '#4d8a2a', '#8fcf3b', '#d8f26b', '#6fe3d0', '#8cb7ff', '#e7ddff'] },
  { n: 4, path: '/contact', label: { en: 'Contact', fr: 'Contact' }, key: '#94d9ff',
    ramp: ['#0e1926', '#15395c', '#2463a8', '#3e9be0', '#7fd6f5', '#c3f3ff', '#e8c9ff', '#ff9fc9'] },
]

export const wsOf = (path: string) => workspaces.find((w) => w.path === path) ?? workspaces[0]!

/** CSS custom properties for a workspace: --r1..--r8 and --key. Set on <html> by app.vue. */
export const wsVars = (w: Workspace) => Object.fromEntries([...w.ramp.map((c, i) => [`--r${i + 1}`, c]), ['--key', w.key]])

// Field windows register here; <Field> reads their rects every frame. Plain Set on purpose: it changes
// as windows mount and unmount and nothing should re-render because of it.
export type FieldKind = 'arcs' | 'rings' | 'blobs' | 'fan'
export const FIELD_KINDS: FieldKind[] = ['arcs', 'rings', 'blobs', 'fan']
export const fieldWindows = new Set<{ el: HTMLElement, kind: FieldKind, focused: () => boolean }>()
