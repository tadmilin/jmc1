import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const furniture = {
  sofa: { label: 'โซฟา', w: 2.25, d: 0.92, h: 0.86, color: '#548b89' },
  chair: { label: 'เก้าอี้', w: 0.5, d: 0.54, h: 0.85, color: '#e6ba75' },
  table: { label: 'โต๊ะอาหาร', w: 1.7, d: 0.86, h: 0.76, color: '#c08c59' },
  coffee: { label: 'โต๊ะกลาง', w: 1.1, d: 0.6, h: 0.5, color: '#b8794c' },
  bed: { label: 'เตียงคู่', w: 1.85, d: 2.15, h: 1.08, color: '#89a8bb' },
  cabinet: { label: 'ตู้เสื้อผ้า', w: 1.6, d: 0.58, h: 2.1, color: '#c0916a' },
  kitchen: { label: 'เคาน์เตอร์ครัว', w: 2.4, d: 0.65, h: 1.2, color: '#58736e' },
  tv: { label: 'ทีวีและชั้นวาง', w: 1.9, d: 0.45, h: 1.45, color: '#aa754f' },
  rug: { label: 'พรมทอ', w: 2.8, d: 1.9, h: 0.015, color: '#e4c89f' },
  plant: { label: 'ไม้กระถาง', w: 0.75, d: 0.75, h: 1.35, color: '#47805a' },
  tree: { label: 'ปาล์มประดับ', w: 3.4, d: 3.4, h: 4.7, color: '#579249' },
  toilet: { label: 'โถสุขภัณฑ์', w: 0.42, d: 0.7, h: 0.8, color: '#f6f8fc' },
  sink: { label: 'อ่างล้างหน้า', w: 0.9, d: 0.52, h: 1.1, color: '#bc855a' },
  lamp: { label: 'โคมไฟตั้งพื้น', w: 0.42, d: 0.42, h: 1.6, color: '#f4dba9' },
  car: { label: 'รถยนต์', w: 1.82, d: 4.4, h: 1.55, color: '#b7d2dd' },
}

export type FurnitureKind = keyof typeof furniture

const wood = '#996342'
const walnut = '#674436'
const brass = '#dfad6d'
const ivory = '#fff6e7'
const charcoal = '#273238'
const steel = '#a4b6bb'
const sides = [-1, 1]

/** Dimensions in metres. Local origin is the floor centre, front faces +Z. */
export function makeFurniture(kind: FurnitureKind, color: string): THREE.Object3D {
  const { w, h, d } = furniture[kind]
  const parts: THREE.BufferGeometry[] = []
  const shade = (factor: number) => new THREE.Color(color).multiplyScalar(factor)

  // Bake the finishes into vertex colours to keep each pickable item to one draw call.
  function add(
    g: THREE.BufferGeometry,
    paint: THREE.ColorRepresentation,
    x: number,
    y: number,
    z: number,
  ) {
    g.deleteAttribute('uv')
    const piece = g.index ? g.toNonIndexed() : g
    if (piece !== g) g.dispose()
    const tint = new THREE.Color(paint)
    const rgb = new Float32Array(piece.getAttribute('position').count * 3)
    const pos = piece.getAttribute('position')
    for (let i = 0; i < pos.count; i++) {
      const light = 1 + THREE.MathUtils.clamp(pos.getY(i) * 1.55, -0.29, 0.1)
      rgb[i * 3] = tint.r * light
      rgb[i * 3 + 1] = tint.g * light
      rgb[i * 3 + 2] = tint.b * light
    }
    piece.setAttribute('color', new THREE.BufferAttribute(rgb, 3))
    parts.push(piece.translate(x, y, z))
  }

  function box(
    paint: THREE.ColorRepresentation,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    radius = 0,
    rx = 0,
    rz = 0,
  ) {
    const g = radius
      ? new RoundedBoxGeometry(width, height, depth, radius >= 0.055 ? 2 : 1, radius)
      : new THREE.BoxGeometry(width, height, depth)
    if (rx) g.rotateX(rx)
    if (rz) g.rotateZ(rz)
    add(g, paint, x, y, z)
  }

  function round(
    paint: THREE.ColorRepresentation,
    x: number,
    y: number,
    z: number,
    radius: number,
    height: number,
    bottom = radius,
    stretch = 1,
  ) {
    const g = new THREE.CylinderGeometry(
      radius,
      bottom,
      height,
      kind === 'coffee' ? 36 : radius < 0.065 ? 8 : 20,
    )
    add(g.scale(1, 1, stretch), paint, x, y, z)
  }

  function legs(x: number, z: number, height: number, radius: number) {
    for (const sx of sides)
      for (const sz of sides)
        round(walnut, sx * x, height / 2, sz * z, radius, height, radius * 0.66)
  }

  switch (kind) {
    case 'sofa':
      legs(0.96, 0.34, 0.15, 0.048)
      box(wood, 0, 0.15, 0, 2.2, 0.07, 0.88, 0.02)
      box(shade(0.77), 0, 0.24, 0, w, 0.13, d, 0.04)
      box(shade(0.87), 0, 0.52, -0.385, 2.16, 0.52, 0.15, 0.047)
      for (const s of sides) {
        box(color, s * 1.03, 0.44, 0, 0.19, 0.4, 0.92, 0.066)
        box(shade(1.1), s * 0.47, 0.38, 0.087, 0.93, 0.17, 0.73, 0.059)
        box(color, s * 0.47, 0.628, -0.22, 0.93, 0.46, 0.23, 0.085, -0.1)
        for (const side of sides) {
          box(shade(1.32), s * 0.47, 0.38 + side * 0.042, 0.45, 0.846, 0.006, 0.008, 0.003)
          for (let j = -1; j <= 1; j++) {
            const y = side * 0.086
            add(
              new THREE.SphereGeometry(0.012, 8, 4),
              shade(0.56),
              s * 0.47 + j * 0.207,
              0.628 + y,
              -0.108 - y * 0.1,
            )
          }
        }
        const fabric = s === 1 ? '#eaa255' : ivory
        const cushion = new RoundedBoxGeometry(0.37, 0.37, 0.17, 2, 0.078)
        const p = cushion.getAttribute('position')
        for (let i = 0; i < p.count; i++) {
          const edge = Math.hypot(p.getX(i), p.getY(i)) / 0.22
          p.setZ(i, p.getZ(i) * (1.55 - edge * 0.89))
        }
        cushion.computeVertexNormals()
        add(cushion.rotateX(-0.23).rotateZ(-s * 0.23), fabric, s * 0.699, 0.621, -0.012)
        const trim = new RoundedBoxGeometry(0.377, 0.377, 0.17, 2, 0.078).scale(1, 1, 0.06)
        add(
          trim.rotateX(-0.23).rotateZ(-s * 0.23),
          s === 1 ? '#c87b46' : '#d9c2a2',
          s * 0.699,
          0.621,
          -0.012,
        )
      }
      break
    case 'chair':
      legs(0.177, 0.175, 0.41, 0.024)
      box(wood, 0, 0.404, 0.025, 0.48, 0.048, 0.48, 0.02)
      box(color, 0, 0.451, 0.025, 0.47, 0.073, 0.49, 0.035)
      for (const s of sides) box(wood, s * 0.185, 0.59, -0.207, 0.038, 0.42, 0.036, 0, -0.14)
      box(wood, 0, 0.755, -0.237, w, 0.19, 0.05, 0.022, -0.11)
      box(color, 0, 0.759, -0.206, 0.445, 0.14, 0.028, 0.013, -0.11)
      break
    case 'table':
      legs(0.728, 0.323, 0.72, 0.05)
      box(walnut, 0, 0.677, 0, 1.49, 0.085, 0.67)
      box(color, 0, 0.727, 0, w, 0.06, d, 0.026)
      box(ivory, 0, 0.7585, 0, 0.34, 0.003, d)
      for (const s of sides) box('#b96e4c', s * 0.134, 0.76, 0, 0.016, 0.002, d)
      break
    case 'coffee':
      legs(0.32, 0.13, 0.35, 0.039)
      round(walnut, 0, 0.14, 0, 0.42, 0.028, 0.41, 0.56)
      round(shade(0.6), 0, 0.354, 0, 0.545, 0.023, 0.529, d / w)
      round(color, 0, 0.38, 0, w / 2, 0.04, 0.545, d / w)
      for (const s of sides) {
        const y = 0.415 + s * 0.015 + 0.015
        const cover = s === 1 ? '#2a4d59' : '#bb7753'
        for (const side of sides)
          add(
            new THREE.BoxGeometry(0.19, 0.004, 0.256).rotateY(s * 0.145),
            cover,
            -0.174,
            y + side * 0.013,
            0.015,
          )
        add(new THREE.BoxGeometry(0.184, 0.023, 0.247).rotateY(s * 0.145), ivory, -0.174, y, 0.015)
      }
      add(new THREE.BoxGeometry(0.121, 0.001, 0.077).rotateY(0.145), brass, -0.172, 0.4604, 0.032)
      add(
        new THREE.BoxGeometry(0.115, 0.001, 0.071).rotateY(0.145),
        '#385e66',
        -0.172,
        0.461,
        0.032,
      )
      round(walnut, 0.211, 0.404, -0.031, 0.101, 0.008)
      round(ivory, 0.211, 0.453, -0.031, 0.048, 0.09, 0.037)
      round('#684334', 0.211, 0.499, -0.031, 0.043, 0.002)
      add(new THREE.TorusGeometry(0.022, 0.006, 6, 18), ivory, 0.258, 0.457, -0.031)
      break
    case 'bed':
      box(walnut, 0, 0.11, 0, 1.64, 0.22, 1.95)
      box(wood, 0, 0.232, 0, w, 0.186, d, 0.04)
      box(wood, 0, 0.677, -1.018, w, 0.806, 0.114, 0.045)
      for (let i = -8; i <= 8; i++) box('#c89568', i * 0.101, 0.786, -0.954, 0.073, 0.51, 0.024)
      box(ivory, 0, 0.448, 0.04, 1.786, 0.26, 1.97, 0.063)
      box(color, 0, 0.573, 0.382, 1.837, 0.143, 1.374, 0.064)
      box(shade(0.8), 0, 0.646, -0.19, 1.82, 0.071, 0.245, 0.035)
      box('#d59257', 0, 0.653, 0.745, 1.814, 0.036, 0.296, 0.017)
      for (let i = -5; i <= 5; i++) {
        box(shade(0.75), i * 0.15, 0.643, 0.238, 0.003, 0.005, 0.702)
        box(shade(0.75), i * 0.15, 0.643, 0.954, 0.003, 0.005, 0.106)
      }
      for (let i = -1; i <= 1; i++)
        box(shade(0.86), 0, 0.643, 0.249 + i * 0.207, 1.695, 0.005, 0.004)
      for (const s of sides) {
        box(ivory, 0, 0.671, 0.745 + s * 0.105, 1.782, 0.003, 0.014)
        box('#925138', 0, 0.671, 0.745 + s * 0.084, 1.782, 0.003, 0.006)
      }
      for (const s of sides) {
        box(ivory, s * 0.433, 0.669, -0.665, 0.781, 0.211, 0.491, 0.101, 0.121)
        box(shade(1.25), s * 0.433, 0.72, -0.481, 0.451, 0.201, 0.245, 0.088, 0.32)
      }
      break
    case 'cabinet':
      box(walnut, 0, 0.068, 0, 1.48, 0.136, 0.47)
      box(shade(0.78), 0, 1.094, -0.035, w, 2.012, 0.51, 0.012)
      for (const s of sides) {
        box(color, s * 0.396, 1.104, 0.233, 0.775, 1.944, 0.037)
        for (let i = 0; i < 6; i++)
          box(shade(1.17), s * (0.563 + 0.036 * i), 1.1, 0.26, 0.019, 1.941, 0.019)
        box(brass, s * 0.057, 1.011, 0.269, 0.024, 0.38, 0.042, 0.009)
      }
      break
    case 'kitchen':
    case 'sink': {
      const kitchen = kind === 'kitchen'
      const n = kitchen ? 4 : 2
      const x = kitchen ? -0.55 : 0
      const faucet = kitchen ? 0.3 : 0.2
      box(charcoal, 0, 0.095, 0, w - 0.17, 0.19, d - 0.135)
      box(shade(0.68), 0, 0.488, -0.032, w - 0.024, 0.759, d - 0.07)
      box(ivory, 0, 0.87, 0, w, 0.06, d, 0.014)
      for (let i = 0; i < n; i++) {
        const cx = ((i - (n - 1) / 2) * (w - 0.03)) / n
        box(color, cx, 0.48, d / 2 - 0.045, (w - 0.03) / n - 0.011, 0.716, 0.037)
        for (const s of sides) {
          box(
            shade(0.82),
            cx + s * ((w - 0.03) / n / 2 - 0.049),
            0.48,
            d / 2 - 0.023,
            0.01,
            0.621,
            0.007,
          )
          box(shade(0.82), cx, 0.48 + s * 0.311, d / 2 - 0.023, (w - 0.03) / n - 0.09, 0.01, 0.007)
        }
        box(brass, cx, 0.742, d / 2 - 0.017, 0.18, 0.015, 0.025)
      }
      box(steel, x, 0.901, 0.033, 0.623, 0.027, 0.383, 0.013)
      box(kitchen ? '#687781' : '#dce6ea', x, 0.915, 0.033, 0.563, 0.012, 0.323)
      round(charcoal, x, 0.922, 0.033, 0.027, 0.003)
      round(steel, x, 0.9 + faucet / 2, -d / 2 + 0.062, 0.023, faucet)
      box(steel, x, h - 0.02, -d / 2 + 0.153, 0.046, 0.04, 0.215, 0.017)
      if (kitchen) {
        box(ivory, -0.296, 0.57, 0.315, 0.174, 0.36, 0.018, 0.009)
        for (const s of sides) box('#9b634c', -0.296, 0.438 + s * 0.016, 0.324, 0.172, 0.009, 0.002)
        for (let i = 0; i < 3; i++) {
          const height = 0.16 - i * 0.038
          const z = -0.19 + 0.16 * i
          round(i === 0 ? wood : ivory, -1.014, 0.9 + height / 2, z, 0.069, height)
          round(brass, -1.014, 0.905 + height, z, 0.072, 0.01)
        }
        box(charcoal, 0.62, 0.906, 0, 0.76, 0.027, 0.46, 0.013)
        for (const s of sides) {
          round(steel, 0.62 + s * 0.182, 0.92, -0.025, 0.139, 0.008)
          round('#171e27', 0.62 + s * 0.182, 0.925, -0.025, 0.129, 0.013)
          round(steel, 0.62 + s * 0.042, 0.926, 0.174, 0.021, 0.016)
        }
      }
      break
    }
    case 'tv':
      legs(0.811, 0.143, 0.133, 0.036)
      box(color, 0, 0.28, -0.01, w, 0.34, d - 0.02, 0.018)
      box(walnut, 0, 0.279, 0.204, 0.77, 0.227, 0.006)
      box(charcoal, 0, 0.223, 0.205, 0.414, 0.044, 0.012)
      for (const s of sides) {
        box(shade(0.88), s * 0.662, 0.28, 0.206, 0.502, 0.238, 0.012)
        box(brass, s * 0.662, 0.331, 0.216, 0.163, 0.011, 0.018)
        box(charcoal, s * 0.52, 0.504, -0.058, 0.028, 0.14, 0.17, 0, 0, s * 0.25)
      }
      box('#152333', 0, 1, -0.061, 1.59, 0.9, 0.057, 0.022)
      box('#293c50', 0, 1.007, -0.031, 1.555, 0.852, 0.005)
      break
    case 'rug':
      box(color, 0, 0.005, 0, w, 0.01, d)
      box(shade(0.55), 0, 0.01, 0, 2.661, 0.002, 1.777)
      box(color, 0, 0.012, 0, 2.616, 0.002, 1.731)
      for (const s of sides) {
        box(ivory, s * 1.099, 0.014, 0, 0.041, 0.002, 1.731)
        for (let i = -5; i <= 5; i++) box(shade(0.72), s * 1.21, 0.014, i * 0.149, 0.1, 0.002, 0.04)
      }
      break
    case 'toilet':
      round(color, 0, 0.16, 0.029, 0.128, 0.32, 0.15, 1.49)
      round(color, 0, 0.31, 0.079, 0.21, 0.18, 0.125, 1.29)
      round('#a0aeb7', 0, 0.411, 0.079, 0.2, 0.022, 0.2, 1.31)
      round(color, 0, 0.44, 0.079, 0.197, 0.038, 0.204, 1.32)
      box(color, 0, 0.549, -0.26, 0.389, 0.447, 0.18, 0.048)
      box(color, 0, 0.776, -0.26, 0.4, 0.039, 0.18, 0.016)
      round(steel, 0, 0.795, -0.26, 0.034, 0.01)
      break
    case 'lamp':
      round(charcoal, 0, 0.022, 0, 0.157, 0.044, 0.18)
      round(brass, 0, 0.722, 0, 0.015, 1.407)
      round(color, 0, 1.446, 0, 0.138, 0.29, 0.21)
      round(brass, 0, 1.591, 0, 0.139, 0.018)
      round(ivory, 0, 1.598, 0, 0.128, 0.005)
      break
    case 'plant':
    case 'tree': {
      const palm = kind === 'tree'
      const crown = palm ? 3.33 : 0.61
      if (palm) {
        round('#987251', 0, crown / 2, 0, 0.114, crown, 0.204)
        for (let i = 0; i < 12; i++)
          round('#76543b', 0, 0.19 + i * 0.258, 0, 0.21 - i * 0.007, 0.036)
      } else {
        round('#dc9d73', 0, 0.175, 0, 0.216, 0.35, 0.144)
        round(ivory, 0, 0.347, 0, 0.229, 0.066)
        round(walnut, 0, 0.38, 0, 0.206, 0.009)
        round('#43634b', 0, 0.504, 0, 0.023, 0.258, 0.035)
      }
      for (let i = 0; i < 20; i++) {
        const tier = Math.floor(i / 8)
        const spread = (w / 2) * (1 - tier * (palm ? 0.22 : 0.32))
        const rise =
          (h - crown) * (tier / 2) - (palm && tier < 2 ? 0.44 + 0.08 * Math.sin(i * 2.4) : 0)
        const bend = (palm ? 2.88 : 0.675) * (1 - tier * 0.43)
        const vertices: number[] = []
        const triangles: number[] = []
        // The raised midrib sheds light differently on each half of a frond.
        for (const s of sides) {
          const steps = palm ? 21 : 12
          for (let j = 0; j <= steps; j++) {
            const t = j / steps
            const y = rise * t + bend * t * (1 - t)
            const z = spread * t
            const width = w * 0.102 * Math.sin(t * Math.PI)
            const a = vertices.length / 3
            if (palm) {
              const spreadY = y - width * (0.43 + 0.13 * Math.cos(i + j * 4))
              const tipZ = z + width * 0.34
              vertices.push(0, y, z, s * 0.014 * (1 - t), y - 0.008, z)
              if (j > 0) triangles.push(a - 5, a - 4, a, a, a - 4, a + 1)
              if (j === steps) break
              vertices.push(
                s * width * 0.52,
                y - width * 0.086,
                z + width * 0.18,
                s * width,
                spreadY,
                tipZ,
                s * width * 0.57,
                y - width * 0.144,
                z + width * 0.17 + (spread / steps) * 0.78,
              )
              if (j > 0) triangles.push(a, a + 2, a + 5, a + 5, a + 2, a + 4, a + 2, a + 3, a + 4)
            } else {
              vertices.push(0, y, z, s * width, y - width * 0.51, z - width * 0.34)
              if (j > 1) triangles.push(a - 2, a - 1, a)
              if (j > 0 && j < steps) triangles.push(a, a - 1, a + 1)
            }
          }
          if (s < 0) triangles.reverse()
        }
        const leaf = new THREE.BufferGeometry()
        leaf.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
        leaf.setIndex(triangles)
        leaf.computeVertexNormals()
        leaf.rotateY((i * Math.PI) / 4 + (tier * Math.PI) / 8)
        add(leaf, shade(0.7 + tier * 0.23 + (i % 3) * 0.1), 0, crown, 0)
      }
      break
    }
    case 'car': {
      box(charcoal, 0, 0.31, 0, 1.69, 0.25, 4.28, 0.105)
      box(color, 0, 0.664, 0, 1.749, 0.71, 4.37, 0.196)
      const glass = new THREE.BoxGeometry(1.69, 0.606, 2.995)
      const p = glass.getAttribute('position')
      for (let i = 0; i < p.count; i++) {
        if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * 0.825, p.getY(i), p.getZ(i) * 0.612 - 0.094)
      }
      glass.computeVertexNormals()
      add(glass, '#304959', 0, 1.174, -0.218)
      box(color, 0, 1.481, -0.308, 1.413, 0.138, 1.893, 0.067)
      for (const s of sides) {
        box(color, s * 0.766, 1.197, -0.211, 0.062, 0.53, 0.114, 0, 0, s * 0.24)
        box(ivory, s * 0.552, 0.776, 2.167, 0.451, 0.115, 0.066, 0.032)
        box('#c53833', s * 0.577, 0.737, -2.168, 0.392, 0.157, 0.064, 0.028)
        for (const z of [-1.403, 1.406]) {
          add(
            new THREE.CylinderGeometry(0.354, 0.354, 0.221, 20).rotateZ(Math.PI / 2),
            '#1b2329',
            s * 0.797,
            0.354,
            z,
          )
          add(
            new THREE.CylinderGeometry(0.213, 0.213, 0.025, 16).rotateZ(Math.PI / 2),
            steel,
            s * 0.898,
            0.354,
            z,
          )
        }
      }
      box(charcoal, 0, 0.521, 2.18, 0.889, 0.211, 0.04, 0.019)
      break
    }
  }

  const geometry = mergeGeometries(parts)
  for (const part of parts) part.dispose()
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.81 })
  if (kind === 'plant' || kind === 'tree') material.side = THREE.DoubleSide
  const mesh = new THREE.Mesh(geometry, material)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}
