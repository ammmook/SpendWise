// One function per icon. The name is the icon id saved with a category, so never rename one that has shipped.
import { C, V, ball, box, corners, drum, gem, group, lathe, outline, pill, pose, prism, put, ring, rod, slab, tube } from './kit.js'

const HALF = Math.PI / 2
/** Tyre with a yellow hub, axle along z. */
const wheel = (r, x, y, z, w = 0.3) => group(put(drum(r, w, 0.1, C.ink), x, y, z, HALF), put(drum(r * 0.45, w + 0.06, 0.05, C.yellow), x, y, z, HALF))
/** Two eyes and a smile on the front of something, z = the surface. */
const face = (y, z, gap = 0.3, k = 1) => group(
  ...[-1, 1].flatMap((s) => [put(ball(0.09 * k, C.ink, 1, 1.25, 0.6), gap * s, y, z), put(ball(0.1 * k, C.pink, 1.2, 0.7, 0.35), (gap + 0.19 * k) * s, y - 0.17 * k, z - 0.02)]),
  put(ring(0.11 * k, 0.028 * k, C.ink, Math.PI), 0, y - 0.06 * k, z, 0, 0, Math.PI))

export const MODELS = {
  coffee: () => pose(group(
    lathe([[0, -1], [0.55, -1], [0.78, -0.86], [0.95, -0.2], [1.02, 0.62], [1.0, 0.72], [0.92, 0.68], [0.88, 0.5]], C.white),
    put(drum(0.93, 0.08, 0.03, '#5c2712'), 0, 0.52),
    put(ball(0.16, C.cream, 1, 0.3, 1), -0.13, 0.57, 0.2), put(ball(0.16, C.cream, 1, 0.3, 1), 0.13, 0.57, 0.2), put(ball(0.17, C.cream, 0.9, 0.28, 1.1), 0, 0.57, 0.35),
    put(ring(0.42, 0.13, C.white), 1.08, -0.02, 0),
    put(drum(1.55, 0.2, 0.09, C.orange), 0, -1.08),
  ), -0.35, 0.3),

  house: () => pose(group(
    slab(outline([[-0.95, -1], [0.95, -1], [0.95, 0.25], [0, 1.05], [-0.95, 0.25]], 0.18), 1.5, 0.16, C.cream),
    put(box(1.75, 0.3, 1.9, 0.14, C.red), -0.6, 0.72, 0, 0, 0, 0.7), put(box(1.75, 0.3, 1.9, 0.14, C.red), 0.6, 0.72, 0, 0, 0, -0.7),
    put(box(0.36, 0.75, 0.36, 0.1, C.white), 0.68, 1.12, -0.25),
    put(box(0.6, 0.98, 0.2, 0.1, C.ink), -0.3, -0.5, 0.72), put(ball(0.065, C.yellow), -0.12, -0.5, 0.85),
    put(box(0.48, 0.48, 0.18, 0.1, C.sky), 0.45, -0.25, 0.72),
  ), 0.5, 0.14),

  cat: () => {
    const cone = (r, h, c) => lathe([[0, 0], [r * 0.7, 0], [r, h * 0.12], [r * 0.72, h * 0.5], [r * 0.3, h * 0.9], [0, h]], c)
    const ear = (s) => {
      const outer = cone(0.42, 0.85, C.orange), inner = cone(0.27, 0.56, C.blush)
      outer.scale.z = 0.55; inner.scale.z = 0.35
      return put(group(outer, put(inner, 0, 0.12, 0.16)), 0.6 * s, 0.56, 0.05, 0, 0, -0.42 * s)
    }
    const side = (s) => group(
      put(ball(0.115, C.ink, 1, 1.25, 0.6), 0.4 * s, 0.1, 0.86), put(ball(0.035, C.white), 0.4 * s - 0.035, 0.16, 0.93),
      put(ball(0.14, C.pink, 1.15, 0.7, 0.4), 0.7 * s, -0.2, 0.7, 0, 0.75 * s),
      put(ball(0.25, C.white, 1.05, 0.85, 0.75), 0.17 * s, -0.24, 0.84))
    return pose(group(ball(1, C.orange, 1.12, 0.94, 0.95), ear(-1), ear(1), side(-1), side(1),
      put(ball(0.09, C.pink, 1.25, 0.85, 0.8), 0, -0.1, 1.04),
      ...[-0.24, 0, 0.24].map((x) => put(pill(0.055, 0.22 - Math.abs(x) * 0.4, '#c94f1c'), x, 0.68 - Math.abs(x) * 0.12, 0.66 - Math.abs(x) * 0.05, -0.8, 0, 0))), 0.3, 0.08)
  },

  shirt: () => pose(group(
    slab(outline([[-0.42, 1.0], [-1.0, 0.8], [-1.55, 0.05], [-1.05, -0.32], [-0.8, 0.02], [-0.8, -1.15], [0.8, -1.15], [0.8, 0.02], [1.05, -0.32], [1.55, 0.05], [1.0, 0.8], [0.42, 1.0], [0, 0.72]], 0.4), 0.56, 0.16, C.teal),
    tube([V(-0.44, 0.96, 0.12), V(-0.25, 0.74, 0.27), V(0, 0.65, 0.31), V(0.25, 0.74, 0.27), V(0.44, 0.96, 0.12)], 0.075, C.white),
    put(slab(outline([[-0.26, 0.24], [0.26, 0.24], [0.26, -0.12], [0, -0.3], [-0.26, -0.12]], 0.08), 0.1, 0.04, C.yellow), 0.36, 0.1, 0.33),
  ), -0.32, 0.06, 0.06),

  gamepad: () => pose(group(
    slab(outline([[-0.9, 0.62], [0.9, 0.62], [1.35, 0.35], [1.6, -0.75], [1.15, -0.98], [0.62, -0.42], [-0.62, -0.42], [-1.15, -0.98], [-1.6, -0.75], [-1.35, 0.35]], 0.36), 0.72, 0.33, C.violet),
    put(box(0.58, 0.19, 0.16, 0.07, C.white), -0.76, 0.12, 0.38), put(box(0.19, 0.58, 0.16, 0.07, C.white), -0.76, 0.12, 0.38),
    ...[[0, 0.2, C.yellow], [0.2, 0, C.pink], [0, -0.2, C.green], [-0.2, 0, C.sky]].map(([x, y, c]) => put(ball(0.115, c, 1, 1, 0.7), 0.76 + x, 0.12 + y, 0.4)),
    put(pill(0.05, 0.14, C.ink), -0.13, 0.2, 0.37, 0, 0, HALF), put(pill(0.05, 0.14, C.ink), 0.15, 0.2, 0.37, 0, 0, HALF),
  ), 0.3, -0.12, 0.1),

  airplane: () => {
    const wing = (s) => put(slab(outline([[0, 0.42], [1.55, -0.28], [1.55, -0.62], [0, -0.42]], 0.2), 0.2, 0.09, C.blue), 0.2 * s, 0, -0.08, HALF, s < 0 ? Math.PI : 0, 0)
    const tail = (s) => put(slab(outline([[0, 0.26], [0.72, -0.12], [0.72, -0.34], [0, -0.24]], 0.12), 0.15, 0.06, C.blue), 0.1 * s, 0.14, -1.2, HALF, s < 0 ? Math.PI : 0, 0)
    return pose(group(
      put(lathe([[0, -1.65], [0.14, -1.6], [0.3, -1.1], [0.46, -0.3], [0.48, 0.5], [0.4, 1.05], [0.2, 1.38], [0, 1.44]], C.white), 0, 0, 0, HALF, 0, 0),
      wing(1), wing(-1), tail(1), tail(-1),
      put(slab(outline([[-0.3, 0], [0.32, 0], [-0.12, 0.8], [-0.42, 0.8]], 0.12), 0.16, 0.07, C.orange), 0, 0.2, -1.2, 0, -HALF, 0),
      put(ball(0.33, C.ink, 1, 0.6, 0.8), 0, 0.26, 1.0),
      ...[-0.35, 0.05, 0.45].flatMap((z) => [-1, 1].map((s) => put(ball(0.085, C.sky, 0.5, 1, 1), 0.46 * s, 0.13, z))),
      ...[-1, 1].map((s) => put(pill(0.15, 0.3, C.yellow), 0.88 * s, -0.2, 0.05, HALF, 0, 0)),
    ), -0.75, 0.42, 0.1)
  },

  'bubble-tea': () => {
    const pearls = []
    for (let row = 0; row < 3; row++) for (let i = 0; i < 12; i++) {
      const a = ((i + row / 2) / 12) * Math.PI * 2, y = -0.74 + row * 0.24, r = 0.665 + (y + 1.2) * 0.11
      pearls.push(put(ball(0.115, C.ink), Math.sin(a) * r, y, Math.cos(a) * r))
    }
    return pose(group(
      drum(0.76, 2.0, 0.16, '#e9b384', 1.02), ...pearls,
      put(drum(1.1, 0.2, 0.09, C.white), 0, 1.02),
      put(lathe([[1.0, 0], [0.96, 0.22], [0.72, 0.46], [0.36, 0.58], [0, 0.6]], C.pink), 0, 1.08),
      put(pill(0.15, 0.95, C.violet), 0.2, 1.85, 0, 0, 0, -0.2),
      put(ball(0.3, C.white, 1, 1, 0.3), 0, 0.28, 0.93, -0.12), put(ball(0.045, C.ink), -0.1, 0.32, 1.02), put(ball(0.045, C.ink), 0.1, 0.32, 1.02),
      put(ring(0.06, 0.018, C.ink, Math.PI), 0, 0.25, 1.02, 0, 0, Math.PI),
    ), -0.25, 0.22)
  },

  gift: () => {
    const loop = (s) => put(ring(0.33, 0.13, C.yellow), 0.4 * s, 1.12, 0, 0, 0.35 * s, 0)
    const bow = [loop(-1), loop(1)]
    bow.forEach((b, i) => { b.scale.set(1.15, 0.8, 1); b.rotation.z = i ? 0.45 : -0.45 })
    return pose(group(
      put(box(1.8, 1.35, 1.8, 0.16, C.pink), 0, -0.42), put(box(2.02, 0.5, 2.02, 0.16, C.red), 0, 0.42),
      put(box(0.4, 1.36, 1.86, 0.06, C.yellow), 0, -0.42), put(box(1.86, 1.36, 0.4, 0.06, C.yellow), 0, -0.42),
      put(box(0.42, 0.54, 2.08, 0.08, C.yellow), 0, 0.42), put(box(2.08, 0.54, 0.42, 0.08, C.yellow), 0, 0.42),
      ...bow, put(ball(0.2, C.yellow, 1.1, 0.9, 1), 0, 0.88),
    ), 0.55, 0.3)
  },

  camera: () => pose(group(
    box(2.5, 1.6, 0.85, 0.3, C.sky), put(box(2.54, 0.62, 0.89, 0.2, C.ink), 0, -0.05),
    put(box(0.95, 0.42, 0.62, 0.16, C.sky), 0, 0.88), put(box(0.5, 0.2, 0.12, 0.07, C.yellow), 0, 0.9, 0.3),
    put(drum(0.2, 0.2, 0.07, C.red), 0.85, 0.86),
    put(drum(0.68, 0.45, 0.1, C.white), 0, -0.06, 0.55, HALF), put(drum(0.52, 0.2, 0.06, C.ink), 0, -0.06, 0.74, HALF),
    put(ball(0.38, C.blue, 1, 1, 0.35), 0, -0.06, 0.8), put(ball(0.09, C.white, 1, 1, 0.4), -0.14, 0.09, 0.92),
    put(ball(0.09, C.yellow, 1, 1, 0.5), 0.95, 0.5, 0.43),
  ), -0.45, 0.16),

  dumbbell: () => {
    const end = (s) => [
      put(drum(0.82, 0.42, 0.14, C.green), 0.92 * s, 0, 0, 0, 0, HALF), put(drum(0.58, 0.36, 0.12, C.yellow), 1.27 * s, 0, 0, 0, 0, HALF),
      put(drum(0.2, 0.3, 0.08, C.ink), 1.5 * s, 0, 0, 0, 0, HALF)]
    return pose(group(put(pill(0.17, 1.7, C.ink), 0, 0, 0, 0, 0, HALF), ...end(-1), ...end(1)), -0.6, 0.2, 0.35)
  },

  flower: () => {
    const leaf = (s) => put(ball(0.36, C.green, 1.25, 0.5, 0.35), 0.4 * s, -0.42, 0, 0, 0, 0.6 * s)
    const petals = Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2 + 0.26; return put(ball(0.36, C.pink, 1.12, 0.92, 0.5), Math.cos(a) * 0.56, Math.sin(a) * 0.56, 0, 0, 0, a) })
    return pose(group(
      put(group(...petals, put(ball(0.36, C.yellow, 1, 1, 0.65), 0, 0, 0.14)), 0, 0.75, 0.1, -0.12),
      put(pill(0.085, 1.0, C.green), 0, -0.35), leaf(-1), leaf(1),
      put(drum(0.52, 0.85, 0.12, C.orange, 0.68), 0, -1.35), put(drum(0.79, 0.27, 0.11, C.orange), 0, -0.93), put(drum(0.64, 0.05, 0.02, C.ink), 0, -0.79),
    ), -0.3, 0.18)
  },

  dog: () => {
    const side = (s) => group(
      put(ball(0.4, C.brown, 0.62, 1.4, 0.55), 1.06 * s, 0.12, 0.12, 0, 0, 0.22 * s),
      put(ball(0.115, C.ink, 1, 1.25, 0.6), 0.4 * s, 0.14, 0.88), put(ball(0.035, C.white), 0.4 * s - 0.035, 0.2, 0.95),
      put(ball(0.14, C.pink, 1.15, 0.7, 0.4), 0.7 * s, -0.2, 0.72, 0, 0.75 * s),
      put(ball(0.29, C.white, 1.05, 0.85, 0.8), 0.18 * s, -0.27, 0.86))
    return pose(group(ball(1, '#f3c58c', 1.08, 0.98, 0.95), side(-1), side(1),
      put(ball(1, C.brown, 0.36, 0.42, 0.5), 0.42, 0.24, 0.44),
      put(ball(0.14, C.ink, 1.3, 0.9, 0.8), 0, -0.1, 1.1),
      put(ball(0.15, C.red, 0.9, 1.3, 0.5), 0, -0.56, 0.9, 0.35)), -0.3, 0.08)
  },

  // ----- food
  noodles: () => pose(group(
    lathe([[0, -0.85], [0.5, -0.85], [0.56, -0.7], [0.98, -0.38], [1.27, 0.2], [1.3, 0.36], [1.2, 0.36], [1.1, 0.1]], C.red),
    put(ring(1.25, 0.075, C.white), 0, 0.34, 0, HALF), put(drum(1.17, 0.1, 0.04, '#f2a24b'), 0, 0.2),
    ...[[0.28, -0.35, 0.1], [0.42, -0.25, 0.15], [0.56, -0.2, 0.05], [0.3, 0.15, 0.55], [0.44, 0.1, 0.45]].map(([r, x, z], i) => put(ring(r, 0.065, '#ffd873'), x, 0.27 + i * 0.025, z, HALF + 0.08)),
    put(ball(0.36, C.white, 1, 0.45, 0.85), 0.55, 0.33, 0.05), put(ball(0.18, C.yellow, 1, 0.5, 1), 0.55, 0.46, 0.07),
    ...[[-0.65, 0.6], [-0.1, 0.85], [0.15, -0.55]].map(([x, z]) => put(drum(0.11, 0.09, 0.03, C.green), x, 0.42, z, 0.2)),
    rod(V(0.05, 0.4, -0.35), V(1.25, 1.35, -0.6), 0.065, C.ink), rod(V(0.3, 0.4, -0.3), V(1.5, 1.22, -0.45), 0.065, C.ink),
  ), -0.25, 0.32),

  cake: () => {
    const layer = (y, h, c) => put(slab(outline([[0, -1.35], [0.95, 0.85], [-0.95, 0.85]], 0.2), h, 0.07, c), 0, y, 0, -HALF)
    return pose(group(layer(-0.62, 0.46, '#f7c886'), layer(-0.29, 0.24, C.white), layer(0.04, 0.46, '#f7c886'), layer(0.4, 0.32, C.pink),
      ...[-0.5, 0, 0.5].map((x) => put(ball(0.2, C.white, 1, 0.8, 1), x, 0.62, -0.6)),
      put(lathe([[0, -0.3], [0.13, -0.24], [0.28, 0.08], [0.2, 0.26], [0, 0.29]], C.red), 0, 0.88, 0.1), put(ball(0.17, C.green, 1, 0.35, 1), 0, 1.17, 0.1)), 0.75, 0.3)
  },

  fruit: () => pose(group(
    lathe([[0, -0.78], [0.18, -0.88], [0.45, -0.9], [0.82, -0.58], [1.02, 0.05], [0.93, 0.56], [0.55, 0.82], [0.2, 0.7], [0, 0.6]], C.red),
    tube([V(0, 0.6), V(0.03, 0.9), V(0.14, 1.15)], 0.07, C.brown), put(ball(0.36, C.green, 1.15, 0.28, 0.6), 0.46, 1.06, 0.05, 0.2, 0, 0.35),
    face(0.05, 0.99, 0.28, 1.1),
  ), -0.2, 0.12),

  'ice-cream': () => pose(group(
    lathe([[0, -1.75], [0.1, -1.68], [0.36, -0.95], [0.63, -0.15], [0.66, 0]], '#e8a457'), put(ring(0.63, 0.1, '#d98f42'), 0, -0.02, 0, HALF),
    put(ball(0.76, C.pink), 0, 0.42), ...[0.2, 1.3, 2.5, 3.7, 5].map((a) => put(ball(0.2, C.pink, 1, 1.15, 1), Math.sin(a) * 0.6, 0.02, Math.cos(a) * 0.6)),
    put(ball(0.6, '#aeeedd'), 0, 1.22), put(ball(0.19, C.red), 0.05, 1.93), tube([V(0.05, 2.05), V(0.1, 2.25), V(0.26, 2.4)], 0.035, C.brown),
    ...[[-0.3, 1.45, 0.44, C.yellow], [0.2, 1.3, 0.57, C.violet], [0.42, 1.55, 0.25, C.orange], [-0.05, 1.62, 0.46, C.pink]].map(([x, y, z, c]) => put(pill(0.04, 0.09, c), x, y, z, 0, 0, x * 5)),
  ), -0.2, 0.1, -0.12),

  pizza: () => pose(group(
    slab(outline([[-1.1, 0.75], [1.1, 0.75], [0, -1.4]], 0.24), 0.34, 0.14, C.yellow),
    put(pill(0.24, 2.0, '#d98a45'), 0, 0.84, 0, 0, 0, HALF),
    ...[[-0.45, 0.3, 0.27], [0.42, 0.22, 0.25], [0, -0.42, 0.23]].map(([x, y, r]) => put(drum(r, 0.12, 0.05, C.red), x, y, 0.18, HALF)),
    put(ball(0.13, C.green, 1.3, 0.7, 0.4), 0, 0.42, 0.2, 0, 0, 0.5), put(ball(0.13, C.green, 1.3, 0.7, 0.4), -0.2, -0.12, 0.2, 0, 0, -0.6), put(ball(0.1, C.green, 1.3, 0.7, 0.4), 0.05, -0.85, 0.19, 0, 0, 0.9),
  ), -0.35, 0.05, 0.2),

  hotpot: () => pose(group(
    put(drum(0.95, 0.45, 0.12, C.ink), 0, -0.95), put(drum(0.13, 0.12, 0.04, C.yellow), 0, -0.95, 0.95, HALF),
    put(drum(1.02, 0.85, 0.2, C.orange, 1.22), 0, -0.35), put(ring(1.2, 0.09, C.white), 0, 0.08, 0, HALF), put(drum(1.13, 0.1, 0.04, '#d8452f'), 0, 0.03),
    ...[-1, 1].map((s) => put(ring(0.24, 0.09, C.ink), 1.36 * s, -0.12, 0, HALF)),
    put(ball(0.27, C.white), -0.45, 0.2, 0.45), put(ball(0.27, C.white), 0.02, 0.2, 0.66), put(ball(0.25, C.pink), 0.52, 0.2, 0.42),
    put(drum(0.11, 0.35, 0.04, C.cream), -0.55, 0.22, -0.25), put(ball(0.3, C.brown, 1, 0.62, 1), -0.55, 0.45, -0.25),
    ...[-0.5, 0, 0.5].map((a) => put(ball(0.34, C.green, 0.55, 1.1, 0.25), 0.35 + a * 0.6, 0.35, -0.45, -0.1, 0, -a)),
    put(box(0.36, 0.2, 0.36, 0.06, C.yellow), 0.05, 0.19, 0.08, 0.1, 0.5),
  ), -0.25, 0.4),

  // ----- travel
  car: () => pose(group(
    put(box(2.7, 0.72, 1.35, 0.3, C.red), 0, -0.2), put(box(1.6, 0.8, 1.2, 0.32, C.red), -0.12, 0.42),
    put(box(0.6, 0.42, 1.26, 0.12, C.sky), -0.46, 0.44), put(box(0.6, 0.42, 1.26, 0.12, C.sky), 0.24, 0.44), put(box(1.68, 0.42, 0.9, 0.12, C.sky), -0.12, 0.44),
    ...[-0.8, 0.8].flatMap((x) => [wheel(0.38, x, -0.52, 0.58), wheel(0.38, x, -0.52, -0.58)]),
    ...[-0.42, 0.42].map((z) => put(ball(0.13, C.yellow, 0.6, 1, 1), 1.34, -0.12, z)), put(box(0.12, 0.16, 1.2, 0.06, C.white), 1.33, -0.42),
  ), -0.6, 0.18),

  motorbike: () => pose(group(
    wheel(0.42, -0.95, -0.78, 0, 0.26), wheel(0.42, 1.02, -0.78, 0, 0.26),
    put(box(1.25, 0.2, 0.56, 0.09, C.teal), 0.12, -0.6), put(box(1.2, 0.72, 0.66, 0.32, C.teal), -0.72, -0.22), put(box(1.12, 0.22, 0.54, 0.1, C.ink), -0.68, 0.22),
    put(box(0.24, 1.35, 0.68, 0.11, C.teal), 0.68, 0.0, 0, 0, 0, 0.28), put(ball(0.4, C.teal, 1.1, 0.5, 0.55), 1.02, -0.42),
    rod(V(0.5, 0.62), V(0.42, 0.95), 0.09, C.ink), put(pill(0.075, 1.0, C.ink), 0.42, 0.98, 0, HALF), put(ball(0.2, C.yellow, 0.7, 1, 1), 0.64, 0.72),
    ...[-1, 1].map((s) => rod(V(0.45, 1.0, 0.36 * s), V(0.4, 1.32, 0.46 * s), 0.03, C.ink)), ...[-1, 1].map((s) => put(ball(0.13, C.white, 0.4, 1, 1), 0.4, 1.38, 0.47 * s)),
    put(ball(0.11, C.red, 0.6, 1, 1.4), -1.32, -0.12),
  ), -0.45, 0.14),

  train: () => pose(group(
    put(box(1.75, 1.95, 3.1, 0.5, C.white), 0, 0.1), put(box(1.77, 0.34, 3.12, 0.16, C.green), 0, -0.42),
    put(box(1.36, 0.82, 0.16, 0.24, C.ink), 0, 0.42, 1.52), put(box(0.5, 0.17, 0.12, 0.07, C.yellow), 0, 0.93, 1.5), ...[-0.55, 0.55].map((x) => put(ball(0.14, C.yellow, 1, 1, 0.5), x, -0.42, 1.57)),
    ...[-1.0, -0.2, 0.6].map((z) => put(box(1.8, 0.6, 0.58, 0.14, C.sky), 0, 0.42, z)),
    ...[-0.62, 0.62].map((x) => put(box(0.17, 0.17, 3.7, 0.06, C.metal), x, -1.28)), ...[-1.4, -0.7, 0, 0.7, 1.4].map((z) => put(box(1.9, 0.14, 0.26, 0.06, C.brown), 0, -1.42, z)),
    put(box(1.3, 0.4, 2.8, 0.14, C.ink), 0, -0.98),
  ), 0.6, 0.2),

  bicycle: () => {
    const rear = V(-1.0, -0.4), crank = V(-0.12, -0.42), seat = V(-0.38, 0.42), head = V(0.66, 0.46), front = V(1.0, -0.4)
    const tyre = (p) => [put(ring(0.64, 0.095, C.ink), p.x, p.y), put(ring(0.52, 0.03, C.white), p.x, p.y), put(ball(0.11, C.yellow), p.x, p.y),
      ...[0, 1, 2].map((i) => put(pill(0.018, 1.0, C.metal), p.x, p.y, 0, 0, 0, (i * Math.PI) / 3))]
    return pose(group(...tyre(rear), ...tyre(front), ...[[rear, crank], [crank, head], [seat, head], [seat, rear], [crank, seat], [head, front]].map(([a, b]) => rod(a, b, 0.08, C.orange)),
      rod(seat, V(-0.44, 0.66), 0.06, C.metal), put(ball(0.24, C.ink, 1.35, 0.42, 0.8), -0.44, 0.74), rod(head, V(0.6, 0.8), 0.07, C.metal),
      tube([V(0.72, 0.8, -0.45), V(0.6, 0.86, -0.2), V(0.6, 0.86, 0.2), V(0.72, 0.8, 0.45)], 0.07, C.ink),
      put(drum(0.19, 0.1, 0.04, C.yellow), crank.x, crank.y, 0.1, HALF), rod(V(-0.12, -0.42, 0.16), V(0.08, -0.66, 0.2), 0.04, C.metal), put(box(0.24, 0.07, 0.16, 0.03, C.ink), 0.1, -0.68, 0.26)), -0.3, 0.1)
  },

  fuel: () => pose(group(
    put(box(1.45, 0.24, 1.1, 0.1, C.ink), -0.2, -1.2), put(box(1.2, 2.1, 0.86, 0.24, C.red), -0.2, -0.1),
    put(box(0.84, 0.62, 0.14, 0.12, C.sky), -0.2, 0.42, 0.42), put(lathe([[0, -0.26], [0.13, -0.22], [0.2, -0.08], [0.12, 0.1], [0, 0.28]], C.yellow), -0.2, -0.42, 0.44),
    tube([V(0.38, -0.75), V(0.78, -0.82), V(0.92, -0.4), V(0.88, 0.25), V(0.92, 0.62)], 0.075, C.ink),
    put(box(0.24, 0.5, 0.24, 0.09, C.yellow), 0.86, 0.68, 0, 0, 0, 0.2), rod(V(0.8, 0.9), V(0.52, 1.08), 0.065, C.metal),
  ), -0.35, 0.16),

  parking: () => pose(group(
    put(drum(0.55, 0.18, 0.07, C.ink), 0, -1.6), rod(V(0, -1.5), V(0, -0.4), 0.11, C.metal),
    put(box(1.95, 1.95, 0.4, 0.38, C.white), 0, 0.55), put(box(1.72, 1.72, 0.46, 0.32, C.blue), 0, 0.55),
    put(group(rod(V(-0.28, -0.5), V(-0.28, 0.48), 0.125, C.white), tube([V(-0.28, 0.48), V(0.08, 0.48), V(0.36, 0.22), V(0.08, -0.05), V(-0.28, -0.05)], 0.125, C.white)), 0, 0.55, 0.26),
  ), -0.38, 0.1),

  // ----- home
  key: () => pose(group(
    put(ring(0.56, 0.21, C.yellow), 0, 0.85), rod(V(0, 0.2), V(0, -1.4), 0.17, C.yellow),
    put(box(0.52, 0.24, 0.26, 0.08, C.yellow), 0.3, -1.3), put(box(0.4, 0.24, 0.26, 0.08, C.yellow), 0.24, -0.86), put(drum(0.27, 0.22, 0.07, C.orange), 0, 0.12),
  ), -0.45, 0.1, 0.55),

  bulb: () => pose(group(
    lathe([[0.3, -0.62], [0.38, -0.5], [0.46, -0.2], [0.84, 0.3], [0.94, 0.78], [0.72, 1.28], [0.32, 1.52], [0, 1.57]], C.yellow),
    ...[-0.66, -0.86, -1.06].map((y, i) => put(drum(0.42 - i * 0.03, 0.19, 0.08, C.metal), 0, y)), put(ball(0.26, C.ink, 1, 0.6, 1), 0, -1.18), face(0.66, 0.92, 0.28, 1.1),
  ), -0.25, 0.08, -0.15),

  water: () => {
    const drop = (k) => { const d = lathe([[0, -1], [0.38, -0.95], [0.8, -0.6], [0.88, -0.15], [0.66, 0.35], [0.3, 0.92], [0.08, 1.35], [0, 1.42]], C.blue); d.scale.setScalar(k); return d }
    return pose(group(drop(1), put(drop(0.4), 1.12, 0.62, -0.1), face(-0.18, 0.88, 0.28, 1.1)), -0.15, 0.06)
  },

  wifi: () => {
    const arc = (r, c) => group(put(ring(r, 0.17, c, HALF), 0, 0, 0, 0, 0, Math.PI / 4), ...[-1, 1].map((s) => put(ball(0.17, c), r * Math.SQRT1_2 * s, r * Math.SQRT1_2)))
    return pose(group(put(ball(0.25, C.orange), 0, 0.02), arc(0.62, C.blue), arc(1.12, C.blue), arc(1.62, C.blue)), -0.4, 0.05)
  },

  sofa: () => pose(group(
    put(box(2.5, 1.35, 0.5, 0.24, C.violet), 0, 0.15, -0.45), put(box(2.4, 0.46, 1.2, 0.18, C.violet), 0, -0.45), ...[-1, 1].map((s) => put(box(0.46, 0.95, 1.3, 0.22, C.violet), 1.25 * s, -0.2, 0.02)),
    ...[-0.51, 0.51].map((x) => put(box(0.99, 0.34, 1.02, 0.15, C.lilac), x, -0.14, 0.12)), put(box(0.62, 0.62, 0.26, 0.13, C.yellow), -0.62, 0.3, -0.02, -0.25, 0, 0.2),
    ...[-1.15, 1.15].flatMap((x) => [0.45, -0.45].map((z) => put(drum(0.1, 0.3, 0.04, C.ink), x, -0.78, z))),
  ), -0.45, 0.22),

  washer: () => pose(group(
    box(1.8, 2.05, 1.5, 0.26, C.white), put(box(1.5, 0.3, 0.1, 0.1, C.sky), 0, 0.72, 0.74), put(drum(0.12, 0.14, 0.04, C.orange), 0.52, 0.72, 0.8, HALF),
    ...[-0.55, -0.32].map((x) => put(ball(0.06, C.ink, 1, 1, 0.5), x, 0.72, 0.8)),
    put(ring(0.6, 0.12, C.blue), 0, -0.2, 0.76), put(ball(0.56, C.ink, 1, 1, 0.22), 0, -0.2, 0.74), put(ball(0.42, C.sky, 1.05, 0.62, 0.22), 0, -0.36, 0.82),
    ...[[-0.2, -0.05, 0.1], [0.05, 0.08, 0.075], [0.22, -0.1, 0.09]].map(([x, y, r]) => put(ball(r, C.white), x, y, 0.86)),
  ), -0.42, 0.18),

  tools: () => pose(group(
    put(group(rod(V(0, -1.35), V(0, 0.75), 0.15, C.yellow), rod(V(0, -1.35), V(0, -0.6), 0.19, C.orange), put(box(0.95, 0.44, 0.44, 0.13, C.ink), 0.05, 0.95), put(drum(0.29, 0.22, 0.07, C.metal), 0.6, 0.95, 0, 0, 0, HALF), put(ball(0.22, C.ink, 1.5, 0.7, 0.8), -0.5, 0.92, 0, 0, 0, 0.3)), 0, 0, 0.18, 0, 0, -0.6),
    put(group(rod(V(0, -1.2), V(0, -0.55), 0.24, C.teal), rod(V(0, -0.4), V(0, 0.95), 0.08, C.metal), put(box(0.24, 0.32, 0.1, 0.04, C.metal), 0, 1.02)), 0, 0, -0.18, 0, 0, 0.65),
  ), -0.2, 0.08),

  // ----- shopping
  sneaker: () => pose(group(
    slab(outline([[-1.25, -0.42], [1.4, -0.42], [1.42, 0.02], [0.75, 0.22], [0.12, 0.78], [-0.28, 0.92], [-1.2, 0.95]], 0.38), 1.0, 0.26, C.blue),
    put(box(2.78, 0.32, 1.08, 0.15, C.white), 0.07, -0.5), put(ball(0.4, C.ink, 1.05, 0.3, 0.72), -0.7, 0.88), put(ball(0.46, C.white, 0.95, 0.62, 1.05), 1.0, -0.22),
    ...[[0.2, 0.68], [0.45, 0.47], [0.7, 0.29]].map(([x, y]) => put(pill(0.055, 0.5, C.white), x, y + 0.02, 0, HALF)),
    tube([V(-0.75, -0.2, 0.5), V(-0.3, -0.12, 0.52), V(0.2, 0.2, 0.5)], 0.07, C.yellow),
  ), -0.5, 0.25, 0.06),

  lipstick: () => pose(group(
    put(group(put(drum(0.5, 1.15, 0.12, C.ink), 0, -0.75), put(drum(0.42, 0.5, 0.06, C.yellow), 0, 0.0), put(lathe([[0.32, -0.4], [0.33, 0.1], [0.32, 0.45], [0.22, 0.72], [0, 0.82]], C.pink), 0, 0.5)), -0.5, 0, 0),
    put(group(drum(0.52, 1.3, 0.14, C.ink), put(drum(0.53, 0.14, 0.05, C.yellow), 0, -0.5)), 0.72, -0.66, 0.2),
  ), -0.15, 0.18, -0.08),

  basket: () => {
    const g = group(drum(0.88, 1.05, 0.14, C.red, 1.14), put(ring(1.12, 0.1, C.red), 0, 0.5, 0, HALF), put(drum(1.05, 0.06, 0.02, C.ink), 0, 0.5),
      ...Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; return put(pill(0.05, 0.42, C.white), Math.sin(a) * 1.0, -0.05, Math.cos(a) * 1.0, 0.23 * Math.cos(a), 0, -0.23 * Math.sin(a)) }))
    g.scale.x = 1.2
    return pose(group(g, put(ring(1.18, 0.085, C.ink, Math.PI), 0, 0.52), put(ball(0.4, C.green), -0.55, 0.62, 0.1), put(ball(0.36, C.orange), 0.15, 0.62, 0.35), put(ball(0.33, C.yellow), 0.68, 0.58, 0), rod(V(0.2, 0.5, -0.4), V(0.45, 1.1, -0.45), 0.15, '#e8a457')), -0.3, 0.26)
  },

  ring: () => pose(group(
    ring(0.86, 0.14, C.yellow), put(drum(0.28, 0.2, 0.07, C.yellow, 0.36), 0, 0.98), put(gem(0.56, '#9fdcf7'), 0, 1.45),
  ), -0.4, 0.14),

  parcel: () => pose(group(
    box(2.0, 1.55, 1.6, 0.14, '#e0a262'), put(box(0.42, 1.58, 1.63, 0.06, C.cream), 0, 0.0), put(box(0.62, 0.42, 0.06, 0.05, C.white), 0.62, -0.42, 0.8),
    ...[-0.34, -0.48].map((y, i) => put(pill(0.025, 0.32 - i * 0.12, C.ink), 0.6 - i * 0.06, y, 0.84, 0, 0, HALF)),
    put(group(rod(V(0, -0.14), V(0, 0.16), 0.045, C.red), rod(V(0, 0.18), V(-0.13, 0.04), 0.045, C.red), rod(V(0, 0.18), V(0.13, 0.04), 0.045, C.red)), -0.66, -0.44, 0.81),
  ), -0.5, 0.35),

  glasses: () => pose(group(
    ...[-1, 1].flatMap((s) => [put(ring(0.6, 0.12, C.pink), 0.78 * s, 0), put(ball(0.56, '#6d4bd8', 1, 1, 0.12), 0.78 * s, 0), put(ball(0.13, C.white, 1.5, 0.5, 0.3), 0.6 * s - (s > 0 ? 0 : 0.36), 0.25, 0.07, 0, 0, 0.6),
      tube([V(1.36 * s, 0.15, 0), V(1.48 * s, 0.17, -0.25), V(1.45 * s, 0.12, -1.2), V(1.42 * s, -0.15, -1.6)], 0.075, C.pink)]),
    tube([V(-0.24, 0.12), V(0, 0.24), V(0.24, 0.12)], 0.085, C.pink),
  ), -0.45, 0.25),

  // ----- health
  pill: () => {
    const cap = (r, h, a, b) => group(put(ball(r, a), 0, h), put(drum(r, h, 0.01, a), 0, h / 2), put(ball(r, b), 0, -h), put(drum(r, h, 0.01, b), 0, -h / 2), put(ring(r, 0.025, C.white), 0, 0, 0, HALF))
    return pose(group(put(cap(0.5, 0.72, C.red, C.yellow), -0.3, 0.2, 0, 0, 0, -0.75),
      put(group(drum(0.52, 0.28, 0.1, C.sky), put(box(0.76, 0.05, 0.08, 0.02, C.blue), 0, 0.14)), 0.85, -0.75, 0.35, 0.75, 0.3, -0.15)), -0.15, 0.1)
  },

  tooth: () => pose(group(
    slab(outline([[-1.02, 0.95], [-0.4, 1.12], [0, 0.88], [0.4, 1.12], [1.02, 0.95], [1.08, 0.1], [0.72, -0.5], [0.62, -1.3], [0.22, -1.3], [0, -0.45], [-0.22, -1.3], [-0.62, -1.3], [-0.72, -0.5], [-1.08, 0.1]], 0.42), 0.95, 0.4, C.white),
    face(0.3, 0.46, 0.34, 1.15), put(ball(0.13, C.yellow, 0.4, 1.7, 0.4), 1.2, 1.15), put(ball(0.13, C.yellow, 1.7, 0.4, 0.4), 1.2, 1.15),
  ), -0.3, 0.08),

  'first-aid': () => pose(group(
    box(2.3, 1.65, 0.95, 0.3, C.green), tube([V(-0.5, 0.78), V(-0.46, 1.16), V(0, 1.24), V(0.46, 1.16), V(0.5, 0.78)], 0.11, C.ink),
    put(box(0.94, 0.32, 0.14, 0.07, C.white), 0, -0.14, 0.49), put(box(0.32, 0.94, 0.14, 0.07, C.white), 0, -0.14, 0.49),
    ...[-0.75, 0.75].map((x) => put(box(0.22, 0.3, 0.1, 0.05, C.yellow), x, 0.36, 0.49)),
  ), -0.45, 0.2),

  soap: () => pose(group(
    put(box(1.25, 1.55, 0.95, 0.36, C.teal), 0, -0.45), put(drum(0.3, 0.28, 0.06, C.white), 0, 0.45), rod(V(0, 0.5), V(0, 0.95), 0.1, C.metal),
    put(box(0.6, 0.24, 0.36, 0.11, C.white), 0, 1.02), rod(V(-0.2, 1.04), V(-0.72, 0.98), 0.09, C.white), put(box(0.82, 0.7, 0.1, 0.14, C.white), 0, -0.45, 0.46),
    put(lathe([[0, -0.22], [0.12, -0.18], [0.17, -0.06], [0.1, 0.09], [0, 0.24]], C.blue), 0, -0.46, 0.5),
    ...[[-0.95, 0.3, 0.24], [-1.15, -0.2, 0.15], [0.95, 0.75, 0.2], [1.02, 0.25, 0.12]].map(([x, y, r]) => put(ball(r, C.sky), x, y, 0.1)),
  ), -0.3, 0.14),

  scissors: () => {
    const half = (s) => { const g = group(slab(outline([[-0.17, 0], [0.17, 0], s > 0 ? [0.13, 1.75] : [0.02, 1.75], s > 0 ? [-0.02, 1.75] : [-0.13, 1.75]], 0.05), 0.14, 0.05, C.metal), rod(V(0, 0), V(0.12 * s, -0.6), 0.13, C.pink), put(ring(0.36, 0.13, C.pink), 0.18 * s, -1.02)); return put(g, 0, 0, 0.08 * s, 0, 0, 0.3 * s) }
    return pose(group(half(1), half(-1), put(drum(0.13, 0.42, 0.05, C.yellow), 0, 0.02, 0, HALF)), -0.25, 0.1, -0.45)
  },

  // ----- family and pets
  paw: () => pose(group(
    slab(outline([[0, 0.42], [0.62, 0.05], [0.88, -0.75], [0.4, -0.95], [0, -0.8], [-0.4, -0.95], [-0.88, -0.75], [-0.62, 0.05]], 0.5), 0.62, 0.3, C.orange),
    ...[[-0.98, 0.22, 0.45], [-0.38, 0.86, 0.12], [0.38, 0.86, -0.12], [0.98, 0.22, -0.45]].map(([x, y, a]) => put(ball(0.33, C.orange, 0.88, 1.2, 0.85), x, y, 0, 0, 0, a)),
  ), -0.35, 0.1, -0.12),

  'baby-bottle': () => pose(group(
    put(drum(0.66, 1.75, 0.24, C.white, 0.62), 0, -0.5), put(drum(0.675, 0.95, 0.2, C.blush, 0.665), 0, -0.85),
    put(drum(0.68, 0.36, 0.1, C.pink), 0, 0.47), lathe([[0.45, 0.62], [0.42, 0.78], [0.2, 0.92], [0.16, 1.08], [0.21, 1.24], [0.12, 1.4], [0, 1.43]], '#f2b277'),
    ...[-0.15, -0.45, -0.75].map((y) => put(pill(0.035, 0.24, C.ink), 0.3, y, 0.62, 0, 0.4, HALF)), ...[-1, 1].map((s) => put(ring(0.36, 0.1, C.teal), 0.82 * s, -0.4)),
  ), -0.3, 0.12, -0.18),

  teddy: () => {
    const fur = '#c98a52', pale = '#f3d2a8'
    const side = (s) => group(put(ball(0.36, fur), 0.68 * s, 1.35), put(ball(0.21, pale, 1, 1, 0.5), 0.7 * s, 1.36, 0.27), put(ball(0.32, fur, 0.8, 1.35, 0.85), 0.86 * s, -0.42, 0.15, 0, 0, 0.6 * s),
      put(ball(0.39, fur, 0.95, 0.95, 1.1), 0.58 * s, -1.18, 0.4), put(ball(0.24, pale, 1, 1, 0.35), 0.6 * s, -1.16, 0.78), put(ball(0.1, C.ink, 1, 1.25, 0.6), 0.33 * s, 0.82, 0.77), put(ball(0.11, C.pink, 1.2, 0.7, 0.4), 0.58 * s, 0.56, 0.69, 0, 0.6 * s))
    return pose(group(ball(0.88, fur, 1.05, 0.9, 0.95).translateY(0.76), put(ball(0.82, fur, 1, 1.02, 0.85), 0, -0.55), put(ball(0.54, pale, 1, 1.05, 0.5), 0, -0.55, 0.48), side(-1), side(1),
      put(ball(0.33, pale, 1.15, 0.85, 0.7), 0, 0.52, 0.72), put(ball(0.11, C.ink, 1.3, 0.9, 0.7), 0, 0.64, 0.95),
      ...[-1, 1].map((s) => put(ball(0.22, C.red, 1.25, 0.8, 0.5), 0.24 * s, 0.04, 0.72, 0, 0, 0.3 * s)), put(ball(0.11, C.yellow), 0, 0.04, 0.82)), -0.3, 0.08)
  },

  // ----- school and work
  book: () => pose(group(
    put(box(1.7, 2.2, 0.16, 0.07, C.blue), 0, 0, 0.26), put(box(1.7, 2.2, 0.16, 0.07, C.blue), 0, 0, -0.26), put(box(0.24, 2.2, 0.68, 0.11, C.blue), -0.78, 0), put(box(1.52, 2.02, 0.42, 0.05, C.cream), 0.03, 0),
    put(box(1.0, 0.56, 0.08, 0.12, C.white), 0.06, 0.45, 0.34), ...[0.54, 0.36].map((y, i) => put(pill(0.04, 0.6 - i * 0.2, C.ink), 0.06, y, 0.39, 0, 0, HALF)),
    put(box(0.26, 0.9, 0.06, 0.03, C.red), 0.5, -0.95, 0.12), put(ball(0.24, C.yellow, 1, 1, 0.4), 0.06, -0.45, 0.33),
  ), -0.5, 0.22, 0.1),

  pencil: () => pose(group(
    prism(0.36, 1.9, 6, C.yellow), put(drum(0.37, 0.3, 0.06, C.metal), 0, 1.05), put(drum(0.36, 0.45, 0.17, C.pink), 0, 1.38),
    put(drum(0.14, 0.55, 0.01, C.cream, 0.345), 0, -1.22), put(drum(0.03, 0.24, 0.01, C.ink, 0.14), 0, -1.6),
  ), 0.3, 0.1, -0.7),

  graduation: () => pose(group(
    put(drum(0.78, 0.75, 0.12, C.violet, 0.84), 0, -0.3), put(box(2.35, 0.2, 2.35, 0.09, C.violet), 0, 0.2, 0, 0, Math.PI / 4), put(drum(0.13, 0.12, 0.05, C.yellow), 0, 0.34),
    tube([V(0, 0.36, 0), V(0.65, 0.36, 0.35), V(1.12, 0.32, 0.55), V(1.2, 0.05, 0.6), V(1.2, -0.45, 0.6)], 0.045, C.yellow), put(ball(0.13, C.yellow), 1.2, -0.48, 0.6), put(drum(0.17, 0.5, 0.04, C.yellow, 0.09), 1.2, -0.78, 0.6),
  ), -0.2, 0.42),

  laptop: () => pose(group(
    put(box(2.5, 0.17, 1.65, 0.08, C.metal), 0, -0.72, 0.4), put(box(2.1, 0.05, 0.75, 0.02, C.ink), 0, -0.63, 0.2), put(box(0.65, 0.04, 0.4, 0.02, C.white), 0, -0.63, 0.92),
    put(group(box(2.5, 1.65, 0.15, 0.1, C.metal), put(box(2.25, 1.4, 0.08, 0.07, C.blue), 0, 0, 0.06), ...[[-0.65, 0.4, C.yellow], [-0.22, 0.7, C.white], [0.21, 0.5, C.pink], [0.64, 0.9, C.white]].map(([x, h, c]) => put(box(0.26, h, 0.06, 0.03, c), x, -0.48 + h / 2, 0.12))), 0, 0.16, -0.62, -0.22),
  ), -0.4, 0.22),

  briefcase: () => pose(group(
    box(2.4, 1.65, 0.8, 0.26, C.brown), put(box(2.42, 0.8, 0.86, 0.22, '#b97043'), 0, 0.42), tube([V(-0.45, 0.8), V(-0.42, 1.14), V(0.42, 1.14), V(0.45, 0.8)], 0.1, C.ink),
    ...[-0.66, 0.66].map((x) => put(box(0.24, 0.5, 0.12, 0.05, C.yellow), x, 0.02, 0.43)),
  ), -0.42, 0.18),

  phone: () => pose(group(
    box(1.3, 2.5, 0.26, 0.13, C.ink), put(box(1.14, 2.3, 0.1, 0.05, C.sky), 0, 0, 0.11), put(pill(0.06, 0.24, C.ink), 0, 1.0, 0.16, 0, 0, HALF),
    ...[[-0.3, 0.55, C.pink], [0.3, 0.55, C.yellow], [-0.3, -0.05, C.green], [0.3, -0.05, C.violet]].map(([x, y, c]) => put(box(0.44, 0.44, 0.13, 0.06, c), x, y, 0.17)), put(box(1.0, 0.36, 0.1, 0.05, C.white), 0, -0.85, 0.16),
  ), -0.45, 0.12, 0.12),

  // ----- fun
  headphones: () => pose(group(
    ring(1.02, 0.16, C.violet, Math.PI), put(ring(1.02, 0.1, C.lilac, Math.PI * 0.5), 0, -0.1, 0, 0, 0, Math.PI / 4),
    ...[-1, 1].flatMap((s) => [rod(V(1.02 * s, 0), V(1.02 * s, -0.3), 0.15, C.violet), put(drum(0.54, 0.34, 0.14, C.violet), 1.08 * s, -0.55, 0, 0, 0, HALF), put(drum(0.46, 0.28, 0.13, C.ink), 0.8 * s, -0.55, 0, 0, 0, HALF), put(drum(0.3, 0.1, 0.04, C.yellow), 1.27 * s, -0.55, 0, 0, 0, HALF)]),
  ), -0.55, 0.12),

  ticket: () => {
    const bite = (s) => Array.from({ length: 5 }, (_, i) => { const a = -HALF + ((i + 0.0) / 4) * Math.PI; return [(1.35 - Math.cos(a) * 0.3) * s, Math.sin(a) * 0.3 * s] })
    const t = (c) => slab(outline([[-1.35, -0.72], [1.35, -0.72], ...bite(1), [1.35, 0.72], [-1.35, 0.72], ...bite(-1)], 0.13), 0.22, 0.08, c)
    return pose(group(put(t(C.pink), 0.12, 0.38, -0.22, 0, 0, 0.32), t(C.yellow), ...[-0.42, -0.14, 0.14, 0.42].map((y) => put(pill(0.035, 0.1, C.ink), 0.62, y, 0.1)),
      put(slab(outline(Array.from({ length: 10 }, (_, i) => { const a = HALF + (i * Math.PI) / 5, r = i % 2 ? 0.24 : 0.48; return [Math.cos(a) * r, Math.sin(a) * r] }), 0.06), 0.16, 0.05, C.red), -0.3, 0, 0.12)), -0.3, 0.1, 0.12)
  },

  ball: () => {
    const g = group(ball(1, C.white))
    for (const v of corners()) { const p = prism(0.36, 0.05, 5, C.ink); p.position.copy(v).multiplyScalar(0.982); p.quaternion.setFromUnitVectors(V(0, 1), v); g.add(p) }
    return pose(g, 0.35, 0.3, 0.2)
  },

  microphone: () => pose(group(
    put(ball(0.68, C.metal), 0, 0.95), ...[-0.35, 0, 0.35].flatMap((a) => [put(ring(0.68 * Math.cos(a), 0.03, C.ink), 0, 0.95 + 0.68 * Math.sin(a), 0, HALF)]), ...[0, 1, 2, 3].map((i) => put(ring(0.68, 0.03, C.ink), 0, 0.95, 0, 0, (i * Math.PI) / 4)),
    put(drum(0.6, 0.26, 0.08, C.yellow), 0, 0.42), put(drum(0.33, 1.9, 0.12, C.pink, 0.52), 0, -0.65), put(box(0.2, 0.38, 0.12, 0.06, C.white), 0, -0.2, 0.44), put(drum(0.29, 0.2, 0.07, C.ink), 0, -1.65),
  ), -0.25, 0.14, -0.6),

  // ----- money and the rest
  chart: () => pose(group(
    put(box(2.6, 0.2, 0.8, 0.09, C.ink), 0, -1.05), ...[[-0.85, 0.65, C.blue], [-0.05, 1.05, C.yellow], [0.75, 1.5, C.pink]].map(([x, h, c]) => put(box(0.56, h, 0.5, 0.13, c), x, -0.97 + h / 2)),
    tube([V(-1.15, 0.05, 0.05), V(-0.5, 0.55, 0.05), V(-0.05, 0.4, 0.05), V(0.85, 1.15, 0.05)], 0.1, C.green), put(slab(outline([[-0.32, -0.2], [0.32, -0.2], [0, 0.34]], 0.08), 0.24, 0.09, C.green), 1.0, 1.28, 0.05, 0, 0, -0.85),
  ), -0.35, 0.14),

  bank: () => pose(group(
    put(box(2.7, 0.24, 1.5, 0.09, C.metal), 0, -1.12), put(box(2.4, 0.22, 1.3, 0.09, C.white), 0, -0.9), put(box(1.9, 1.15, 0.8, 0.06, C.sky), 0, -0.25, -0.1),
    ...[-0.88, -0.3, 0.3, 0.88].map((x) => put(drum(0.18, 1.2, 0.05, C.white), x, -0.22, 0.45)), put(box(2.45, 0.24, 1.35, 0.09, C.white), 0, 0.48),
    put(slab(outline([[-1.4, 0], [1.4, 0], [0, 0.95]], 0.4), 1.4, 0.07, C.blue), 0, 0.58), put(drum(0.24, 0.14, 0.05, C.yellow), 0, 0.93, 0.7, HALF),
  ), -0.4, 0.2),

  umbrella: () => {
    const N = 8, geo = Array.from({ length: N }, (_, i) => { const m = ball(1.3, i % 2 ? C.blush : C.red, 1, 0.82, 1); m.geometry = new m.geometry.constructor(1.3, 24, 40, (i / N) * Math.PI * 2, (Math.PI * 2) / N, 0, HALF); m.material.side = 2; return m })
    const hem = Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2; return put(ball(0.09, C.yellow), Math.cos(a) * 1.3, 0, Math.sin(a) * 1.3) })
    return pose(group(put(group(...geo, ...hem), 0, 0.3), put(ball(0.12, C.yellow, 1, 1.5, 1), 0, 1.45), rod(V(0, 1.2), V(0, -1.0), 0.075, C.ink), tube([V(0, -1.0), V(0.04, -1.32), V(0.3, -1.42), V(0.52, -1.18)], 0.1, C.ink)), -0.2, 0.16, -0.32)
  },

  candle: () => pose(group(
    put(drum(0.62, 0.22, 0.08, C.yellow, 0.95), 0, -1.25), put(drum(0.42, 1.6, 0.1, C.cream), 0, -0.4), put(drum(0.45, 0.2, 0.09, C.orange), 0, -0.55),
    ...[[0.25, 0.32, 0.4], [-0.25, 0.34, 0.25], [0.02, 0.42, 0.5]].map(([x, z, l]) => put(pill(0.09, l, C.cream), x, 0.32 - l / 2, z)), rod(V(0, 0.4), V(0, 0.58), 0.035, C.ink),
    put(lathe([[0, -0.38], [0.2, -0.32], [0.31, -0.08], [0.22, 0.2], [0.08, 0.5], [0, 0.62]], C.orange), 0, 0.95), put(ball(0.17, C.yellow, 1, 1.45, 0.7), 0, 0.83, 0.2),
    ...[-1, 1].map((s) => put(ball(0.34, C.pink, 1.2, 0.55, 0.7), 0.62 * s, -1.05, 0.45, 0, 0, 0.5 * s)), put(ball(0.34, C.pink, 0.8, 0.8, 0.6), 0, -1.02, 0.72),
  ), -0.2, 0.18),

  receipt: () => {
    const zig = Array.from({ length: 9 }, (_, i) => [-0.88 + i * 0.22, i % 2 ? -1.12 : -1.38])
    return pose(group(slab(outline([...zig, [0.88, 1.3], [-0.88, 1.3]], 0.06), 0.24, 0.08, C.white),
      put(pill(0.09, 0.7, C.pink), 0, 0.95, 0.12, 0, 0, HALF), ...[0.5, 0.18, -0.14].flatMap((y, i) => [put(pill(0.05, 0.55 - i * 0.1, C.ink), -0.28 - i * 0.05, y, 0.12, 0, 0, HALF), put(pill(0.05, 0.14, C.ink), 0.5, y, 0.12, 0, 0, HALF)]),
      put(pill(0.025, 1.2, C.metal), 0, -0.42, 0.12, 0, 0, HALF), put(pill(0.085, 0.3, C.green), 0.38, -0.74, 0.12, 0, 0, HALF)), -0.4, 0.1, -0.1)
  },
}
