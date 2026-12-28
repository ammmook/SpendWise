// Building blocks for the icon models: rounded, slightly inflated shapes in the app's glossy plastic.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export const C = {
  white: '#fbf4f2', cream: '#fbe9d8', ink: '#4a1235', yellow: '#fbbf1c', orange: '#ff7a3c', red: '#ee4a55', pink: '#ff6aa6',
  blush: '#ffb0cc', violet: '#7f5cf6', lilac: '#b99cf0', blue: '#3c88f5', sky: '#cfe8f4', teal: '#12b3c6', green: '#25bd8e', brown: '#9a5a35', metal: '#b5a8c0',
}
export const V = (x, y, z = 0) => new THREE.Vector3(x, y, z)

const mat = (color, o) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.36, clearcoat: 0.55, clearcoatRoughness: 0.16, ...o })
const mesh = (g, color, o) => new THREE.Mesh(g, mat(color, o))

export const box = (w, h, d, r, color) => mesh(new RoundedBoxGeometry(w, h, d, 10, Math.min(r, w / 2, h / 2, d / 2) * 0.999), color)
export const ball = (r, color, sx = 1, sy = 1, sz = 1) => { const m = mesh(new THREE.SphereGeometry(r, 64, 48), color); m.scale.set(sx, sy, sz); return m }
export const pill = (r, len, color) => mesh(new THREE.CapsuleGeometry(r, len, 16, 40), color)
export const ring = (r, t, color, arc = Math.PI * 2) => mesh(new THREE.TorusGeometry(r, t, 28, 80, arc), color)
export const tube = (pts, r, color, closed = false) => {
  const g = group(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), 90, r, 24, closed), color))
  if (!closed) for (const p of [pts[0], pts.at(-1)]) g.add(put(ball(r, color), p.x, p.y, p.z))
  return g
}

/** Straight bar with round ends from a to b. */
export const rod = (a, b, r, color) => {
  const d = b.clone().sub(a), m = pill(r, d.length(), color)
  m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1), d.normalize())
  return m
}
/** Flat-sided pieces: an n-sided plate, and a cut stone. */
export const prism = (r, h, n, color) => mesh(new THREE.CylinderGeometry(r, r, h, n), color, { flatShading: true })
export const gem = (r, color) => mesh(new THREE.LatheGeometry([[0, -r], [r, 0.1 * r], [0.62 * r, 0.5 * r], [0, 0.5 * r]].map(([x, y]) => new THREE.Vector2(x, y)), 8), color, { flatShading: true, roughness: 0.12 })
/** The 12 corners of an icosahedron, one unit out. */
export const corners = () => {
  const t = (1 + Math.sqrt(5)) / 2
  return [-1, 1].flatMap((a) => [-t, t].flatMap((b) => [V(a, b, 0), V(0, a, b), V(b, 0, a)])).map((v) => v.normalize())
}

/** Round disc or drum with soft edges, axis along y. */
export const drum = (r, h, edge, color, top = r) => {
  const p = [new THREE.Vector2(0, -h / 2)]
  for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI / 2; p.push(new THREE.Vector2(r - edge + Math.sin(a) * edge, -h / 2 + edge - Math.cos(a) * edge)) }
  for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI / 2; p.push(new THREE.Vector2(top - edge + Math.cos(a) * edge, h / 2 - edge + Math.sin(a) * edge)) }
  p.push(new THREE.Vector2(0, h / 2))
  return mesh(new THREE.LatheGeometry(p, 80), color)
}
/** Turned shape from a smooth [radius, y] profile. */
export const lathe = (pts, color) => {
  const c = new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y)))
  return mesh(new THREE.LatheGeometry(c.getPoints(90).map((p) => new THREE.Vector2(Math.max(p.x, 0), p.y)), 80), color, { side: THREE.DoubleSide })
}

/** Closed outline with every corner rounded. */
export function outline(pts, r) {
  const s = new THREE.Shape(), n = pts.length
  pts.forEach(([x, y], i) => {
    const [ax, ay] = pts[(i + n - 1) % n], [bx, by] = pts[(i + 1) % n]
    const la = Math.hypot(ax - x, ay - y), lb = Math.hypot(bx - x, by - y), k = Math.min(r, la / 2, lb / 2)
    const from = [x + ((ax - x) / la) * k, y + ((ay - y) / la) * k], to = [x + ((bx - x) / lb) * k, y + ((by - y) / lb) * k]
    i ? s.lineTo(...from) : s.moveTo(...from)
    s.quadraticCurveTo(x, y, ...to)
  })
  s.closePath()
  return s
}
/** Flat outline turned into a pillow: depth d, edges rounded by b. Centred on z. */
export const slab = (shape, d, b, color) => {
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(d - 2 * b, 0.001), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 12, curveSegments: 40 })
  g.translate(0, 0, -Math.max(d - 2 * b, 0.001) / 2)
  return mesh(g, color)
}

export const group = (...m) => { const g = new THREE.Group(); g.add(...m); return g }
export const put = (m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m }
/** Final pose of a model: turned a little so two sides show. */
export const pose = (m, ry = 0.45, rx = 0.12, rz = 0) => { m.rotation.set(rx, ry, rz); return group(m) }
