// Tim's logo, traced from dev/pro/img/logo/old/dark.png (potrace, polygon mode): four pieces in a
// [-1, 1] square, y up. Used flat by <Logo> (bar, loader) and extruded by the 3D mark in the hero.
export const LOGO: { name: string, points: [number, number][] }[] = [
  { name: 'chevron', points: [[-0.144, 0.339], [-0.546, -0.063], [-0.546, -0.431], [0.227, 0.342], [-0.431, 1.0], [-0.805, 1.0]] },
  { name: 'corner', points: [[0.169, 0.772], [0.772, 0.772], [0.772, 0.169], [1.0, -0.056], [1.0, 1.0], [-0.059, 1.0]] },
  { name: 'bracket', points: [[-1.0, -0.695], [-0.695, -1.0], [0.397, -1.0], [0.171, -0.774], [-0.547, -0.774], [-0.772, -0.549], [-0.772, 0.169], [-1.0, 0.397]] },
  { name: 'arrow', points: [[-0.431, -0.546], [-0.061, -0.546], [0.34, -0.145], [1.0, -0.805], [1.0, -0.431], [0.343, 0.226]] },
]
