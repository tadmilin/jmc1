import { opening, round, type Item, type Project, type Room } from './design'
import { furniture } from './furniture'

function footprint(x: number, z: number, w: number, d: number, angle: number) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  return {
    x,
    z,
    c,
    s,
    a: w / 2,
    b: d / 2,
    rx: (Math.abs(c) * w + Math.abs(s) * d) / 2,
    rz: (Math.abs(s) * w + Math.abs(c) * d) / 2,
  }
}
type Box = ReturnType<typeof footprint>

function itemBox(item: Item) {
  // Use the trunk at floor level so fronds can overhang a path.
  const scale = item.kind === 'tree' ? 0.12 : 1
  return footprint(item.x, item.z, item.w * scale, item.d * scale, (item.rotation * Math.PI) / 180)
}

// Separation on any of the four local axes is enough. Touching edges are allowed.
const epsilon = 1e-8
function overlaps(a: Box, b: Box) {
  const x = b.x - a.x,
    z = b.z - a.z
  if (Math.abs(x) >= a.rx + b.rx - epsilon || Math.abs(z) >= a.rz + b.rz - epsilon) return false
  const c = Math.abs(a.c * b.c + a.s * b.s),
    s = Math.abs(a.s * b.c - a.c * b.s)
  return (
    Math.abs(x * a.c + z * a.s) < a.a + c * b.a + s * b.b - epsilon &&
    Math.abs(z * a.c - x * a.s) < a.b + c * b.b + s * b.a - epsilon &&
    Math.abs(x * b.c + z * b.s) < b.a + c * a.a + s * a.b - epsilon &&
    Math.abs(z * b.c - x * b.s) < b.b + c * a.b + s * a.a - epsilon
  )
}

function obstacles(p: Project, floor: number, item: Item, ignore?: number) {
  const level = p.levels[floor]!
  const boxes: { box: Box; message: string }[] = []
  for (const [i, w] of level.walls.entries()) {
    const { total, start, width, top } = opening(w, p)
    const angle = Math.atan2((w.z2 - w.z) * p.depth, (w.x2 - w.x) * p.width)
    const span = (from: number, to: number, door = false) => {
      if (to <= from) return
      const mid = (from + to) / 2
      const box = footprint(
        w.x * p.width + Math.cos(angle) * mid,
        w.z * p.depth + Math.sin(angle) * mid,
        to - from,
        w.thick,
        angle,
      )
      boxes.push({ box, message: door ? `ขวางประตูที่ผนัง ${i + 1}` : `ชนผนัง ${i + 1}` })
    }
    if (width && (w.opening === 'door' || w.opening === 'glass')) {
      span(0, start)
      if (item.kind !== 'rug' || item.h >= top) span(start, start + width, true)
      span(start + width, total)
    } else span(0, total)
  }
  for (const [i, other] of level.items.entries()) {
    if (i === ignore || (item.kind === 'rug') !== (other.kind === 'rug')) continue
    boxes.push({
      box: itemBox(other),
      message: `ทับ${furniture[other.kind].label} ชิ้นที่ ${i + 1}`,
    })
  }
  return boxes
}

export function placementWarnings(p: Project, floor: number, i: number) {
  const item = p.levels[floor]!.items[i]!
  const b = itemBox(item)
  const yard = floor === 0 ? p.yard : 0
  const warnings: string[] = []
  if (
    b.x - b.rx < -yard - epsilon ||
    b.z - b.rz < -yard - epsilon ||
    b.x + b.rx > p.width + yard + epsilon ||
    b.z + b.rz > p.depth + yard + epsilon
  )
    warnings.push(floor ? 'ยื่นออกนอกพื้นชั้นนี้' : 'ยื่นออกนอกขอบที่ดิน')
  if (item.h > p.height && item.x >= 0 && item.x <= p.width && item.z >= 0 && item.z <= p.depth)
    warnings.push('สูงเกินเพดาน')
  for (const { box, message } of obstacles(p, floor, item, i)) {
    if (overlaps(b, box) && !warnings.includes(message)) warnings.push(message)
  }
  return warnings
}

export function findPlacement(p: Project, floor: number, room: Room, item: Item) {
  const b = itemBox(item)
  const outside = floor === 0 && p.yard > 0 && (item.kind === 'tree' || item.kind === 'car')
  const x = ((room.x + room.x2) * p.width) / 2,
    z = ((room.z + room.z2) * p.depth) / 2
  const house = footprint(p.width / 2, p.depth / 2, p.width, p.depth, 0)
  const boxes = obstacles(p, floor, item)
  // Bound the search cost on large lots. Exact coordinates remain editable.
  function samples(min: number, max: number, center: number) {
    if (min > max + epsilon) return []
    const steps = Math.min(100, Math.max(1, Math.ceil((max - min) / 0.05)))
    const points = [center]
    for (let k = 0; k <= steps; k++) points.push(min + ((max - min) * k) / steps)
    return [...new Set(points.map(round))]
      .filter((v) => v >= min - epsilon && v <= max + epsilon)
      .sort((a, b) => Math.abs(a - center) - Math.abs(b - center))
  }
  const xs = samples(
    (outside ? -p.yard : room.x * p.width) + b.rx,
    (outside ? p.width + p.yard : room.x2 * p.width) - b.rx,
    x,
  )
  const zs = samples(
    (outside ? -p.yard : room.z * p.depth) + b.rz,
    (outside ? p.depth + p.yard : room.z2 * p.depth) - b.rz,
    z,
  )
  let best = Infinity
  let result = item
  for (b.x of xs) {
    for (b.z of zs) {
      const distance = (b.x - x) ** 2 + (b.z - z) ** 2
      if (distance >= best) break
      if (outside && overlaps(b, house)) continue
      if (boxes.some(({ box }) => overlaps(b, box))) continue
      result = { ...item, x: b.x, z: b.z }
      best = distance
    }
  }
  return result
}
