import { z } from 'zod'
import { site } from '@/content/site'
import { furniture, type FurnitureKind } from './furniture'
import { initialSolar, solarSchema } from './solar'

const color = z.string().regex(/^#[0-9a-f]{6}$/i)
const unit = z.number().min(0).max(1)
const length = z.number().min(0.05).max(50)
const price = z.number().min(0).max(1e8)
const angle = z.number().min(0).max(360)
const line = z.object({ x: unit, z: unit, x2: unit, z2: unit })
const room = line
  .extend({ name: z.string().max(45), color, finish: z.enum(['wood', 'tile', 'stone']) })
  .refine((r) => r.x < r.x2 && r.z < r.z2)
const wall = line.extend({
  color,
  thick: z.number().min(0.06).max(0.5),
  height: z.number().min(0).max(6),
  opening: z.enum(['none', 'door', 'window', 'glass']),
  span: length,
  position: unit,
})
const item = z.object({
  kind: z.custom<FurnitureKind>((k) => typeof k === 'string' && Object.hasOwn(furniture, k)),
  x: z.number().min(-60).max(100),
  z: z.number().min(-60).max(100),
  rotation: angle,
  w: length,
  d: length,
  h: z.number().min(0.005).max(50),
  color,
  price,
})
const level = z.object({
  rooms: z.array(room).min(1).max(40),
  walls: z.array(wall).max(150),
  items: z.array(item).max(200),
})
const photo = z
  .string()
  .max(2500000)
  .regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/)
export const projectSchema = z.object({
  version: z.literal(1),
  name: z.string().max(60),
  width: z.number().min(2).max(50),
  depth: z.number().min(2).max(50),
  height: z.number().min(2.2).max(6),
  yard: z.number().min(0).max(12),
  levels: z.array(level).min(1).max(4),
  trim: color,
  roof: color,
  lawn: color,
  style: z.string().max(32),
  photos: z
    .object({ plan: photo, front: photo, left: photo, right: photo, back: photo, interior: photo })
    .partial(),
  lat: z.number().min(5.5).max(20.5),
  lng: z.number().min(97).max(106),
  bearing: angle,
  solar: solarSchema,
  buildPrice: price,
  extra: price,
})

export type Project = z.infer<typeof projectSchema>
export type Level = z.infer<typeof level>
export type Room = z.infer<typeof room>
export type Wall = z.infer<typeof wall>
export type Item = z.infer<typeof item>
export type Point = { x: number; z: number }
export type Picked = { kind: 'room' | 'wall' | 'item'; i: number }
export type View = 'inside' | 'outside' | 'frame' | 'plan' | 'walk'
export type PhotoSlot = keyof Project['photos']
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max))
export const round = (n: number) => Math.round(n * 1000) / 1000
export function resizeProject(p: Project, width: number, depth: number) {
  return {
    width,
    depth,
    levels: p.levels.map((level) => ({
      ...level,
      items: level.items.map((item) => ({
        ...item,
        x: round(clamp((item.x / p.width) * width, -p.yard, width + p.yard)),
        z: round(clamp((item.z / p.depth) * depth, -p.yard, depth + p.yard)),
      })),
    })),
  }
}
export const styles = [
  {
    name: 'โมเดิร์นอบอุ่น',
    wall: '#f6eee0',
    trim: '#664733',
    roof: '#384953',
    floor: '#d9b487',
    finish: 'wood',
  },
  {
    name: 'มินิมอล',
    wall: '#f7f6f1',
    trim: '#c1a581',
    roof: '#989993',
    floor: '#eddfcc',
    finish: 'tile',
  },
  {
    name: 'ลอฟต์',
    wall: '#bdc0c1',
    trim: '#242c31',
    roof: '#25303b',
    floor: '#9c9792',
    finish: 'stone',
  },
  {
    name: 'ทรอปิคอล',
    wall: '#d9e1cd',
    trim: '#714633',
    roof: '#9b5039',
    floor: '#b47c51',
    finish: 'wood',
  },
] as const

export function makeItem(kind: FurnitureKind, x: number, z: number, rotation = 0): Item {
  const { w, d, h, color } = furniture[kind]
  return { kind, x: round(x), z: round(z), rotation, w, d, h, color, price: 0 }
}
export function makeWall(
  x: number,
  z: number,
  x2: number,
  z2: number,
  opening: Wall['opening'] = 'none',
  span = 1,
  position = 0.5,
): Wall {
  return { x, z, x2, z2, color: styles[0].wall, thick: 0.15, height: 0, opening, span, position }
}
export function blank(): Level {
  return {
    rooms: [{ x: 0, z: 0, x2: 1, z2: 1, name: 'ห้องหลัก', color: styles[0].floor, finish: 'wood' }],
    walls: [makeWall(0, 0, 1, 0), makeWall(1, 0, 1, 1), makeWall(0, 1, 1, 1), makeWall(0, 0, 0, 1)],
    items: [],
  }
}
export function splitRoom(level: Level, i: number, axis: 'x' | 'z', at: number): Level {
  const r = level.rooms[i]!
  const edge = axis === 'x' ? 'x2' : 'z2'
  const pos = r[axis] + (r[edge] - r[axis]) * at
  const a = { ...r, [edge]: pos }
  const b = { ...r, [axis]: pos, name: 'ห้อง ' + (level.rooms.length + 1) }
  const divider =
    axis === 'x'
      ? makeWall(pos, r.z, pos, r.z2, 'door', 0.95)
      : makeWall(r.x, pos, r.x2, pos, 'door', 0.95)
  return {
    ...level,
    rooms: [...level.rooms.map((v, index) => (index === i ? a : v)), b],
    walls: [...level.walls, divider],
  }
}
export function example(): Project {
  const level: Level = {
    rooms: [
      { x: 0, z: 0.45, x2: 0.6, z2: 1, name: 'ห้องนั่งเล่น', color: '#dbb891', finish: 'wood' },
      { x: 0.6, z: 0, x2: 1, z2: 1, name: 'ห้องนอน', color: '#cc9d72', finish: 'wood' },
      { x: 0, z: 0, x2: 0.38, z2: 0.45, name: 'ครัวและทานข้าว', color: '#e6dac9', finish: 'tile' },
      { x: 0.38, z: 0, x2: 0.6, z2: 0.45, name: 'ห้องน้ำ', color: '#b9ccce', finish: 'tile' },
    ],
    walls: [
      makeWall(0, 0, 0.38, 0, 'window', 2.2),
      makeWall(0.38, 0, 0.6, 0, 'window', 1),
      makeWall(0.6, 0, 1, 0, 'window', 1.45, 0.76),
      makeWall(1, 0, 1, 1, 'glass', 3.1),
      makeWall(0.6, 1, 1, 1, 'window', 2.65),
      makeWall(0, 1, 0.6, 1, 'glass', 3.8),
      makeWall(0, 0, 0, 1, 'window', 2.6, 0.62),
      makeWall(0.6, 0, 0.6, 1, 'door', 1, 0.69),
      makeWall(0.38, 0, 0.38, 0.45),
      makeWall(0.38, 0.45, 0.6, 0.45, 'door', 0.88, 0.62),
    ],
    items: [
      makeItem('sofa', 2.7, 4.45),
      makeItem('rug', 2.7, 5.93),
      makeItem('coffee', 2.7, 5.83),
      makeItem('chair', 4.6, 5.65, 95),
      makeItem('lamp', 1.14, 4.36),
      makeItem('plant', 0.63, 6.94),
      makeItem('bed', 7.7, 1.32),
      makeItem('rug', 7.7, 3.48),
      makeItem('cabinet', 6.42, 3.31, 270),
      makeItem('tv', 9.57, 6.76, 90),
      makeItem('plant', 9.47, 0.58),
      makeItem('lamp', 6.48, 0.7),
      makeItem('kitchen', 1.81, 0.46),
      makeItem('table', 1.93, 2.37),
      makeItem('chair', 0.74, 2.37, 270),
      makeItem('chair', 3.12, 2.37, 90),
      makeItem('chair', 1.94, 3.12, 180),
      makeItem('toilet', 5.37, 0.59),
      makeItem('sink', 4.24, 1.89, 270),
      makeItem('tree', -1.55, 1.05),
      makeItem('tree', 11.25, 6.45),
    ],
  }
  return {
    version: 1,
    name: 'บ้านของฉัน',
    width: 10,
    depth: 8,
    height: 2.9,
    yard: 2.2,
    levels: [level],
    style: styles[0].name,
    trim: styles[0].trim,
    roof: styles[0].roof,
    lawn: '#96b57c',
    photos: {},
    lat: site.geo.lat,
    lng: site.geo.lng,
    bearing: 180,
    solar: { ...initialSolar },
    buildPrice: 0,
    extra: 0,
  }
}
export function wallLength(w: Wall, p: Project) {
  return Math.hypot((w.x2 - w.x) * p.width, (w.z2 - w.z) * p.depth)
}
export function opening(w: Wall, p: Project) {
  const total = wallLength(w, p)
  const width = w.opening === 'none' ? 0 : clamp(w.span, 0, Math.max(0, total - 0.2))
  const start = (total - width) * w.position
  const height = Math.min(w.height || p.height, p.height)
  const bottom = w.opening === 'window' ? Math.min(1, height * 0.35) : 0
  const top = Math.min(height, w.opening === 'glass' ? 2.45 : 2.15)
  return { total, width, start, bottom, top, height }
}
export function totals(p: Project) {
  const floor = p.width * p.depth * p.levels.length
  let wall = 0,
    items = 0
  for (const l of p.levels) {
    for (const w of l.walls) {
      const { total, width, bottom, top, height } = opening(w, p)
      wall += total * height - width * (top - bottom)
    }
    for (const item of l.items) items += item.price
  }
  return { floor, wall, items, base: floor * p.buildPrice + items + p.extra }
}
