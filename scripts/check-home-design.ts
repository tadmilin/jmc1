import assert from 'node:assert/strict'
import * as T from 'three'
import {
  blank,
  example,
  makeWall,
  opening,
  projectSchema,
  splitRoom,
  totals,
} from '../src/app/home-design/design'
import { furniture, makeFurniture, type FurnitureKind } from '../src/app/home-design/furniture'
import { detectLines } from '../src/app/home-design/Photos'
import { dispose } from '../src/app/home-design/house'
import { customerFile, readDesign, type CameraState } from '../src/app/home-design/delivery'
import { shell } from '../src/app/home-design/shell'

const p = example()
const camera: CameraState = {
  date: '2026-12-26',
  hour: 14.5,
  floor: 0,
  view: 'outside',
  room: 0,
  fullWalls: true,
}
const privateDesign = {
  ...p,
  name: 'บ้านหลวง </script> & ๒',
  lat: 17.12345,
  lng: 102.95678,
  photos: { front: 'data:image/jpeg;base64,/9j/AAAA' },
}
const template = shell('', '', '', '', '')
for (const include of [false, true]) {
  const file = customerFile(template, privateDesign, camera, include, include)
  const html = await file.text()
  const text = html.match(/id="jmc-data">(.*?)<\/script>/)![1]!
  assert.equal(text.includes('<'), false)
  assert.equal(html.includes(privateDesign.photos.front), include)
  assert.equal(html.includes('17.12345'), include)
  const restored = readDesign(text)
  assert.equal(restored.project.name, privateDesign.name)
  assert.deepEqual(restored.camera, camera)
  assert.deepEqual(restored.project.photos, include ? privateDesign.photos : {})
}
assert.throws(() => readDesign(JSON.stringify({ ...p, camera: { ...camera, floor: 3 } })))
assert.deepEqual(readDesign(JSON.stringify(p)).project, p)
assert.deepEqual(projectSchema.parse(JSON.parse(JSON.stringify(p))), p)
assert.equal(totals(p).floor, 80)
assert.equal(totals({ ...p, buildPrice: 100, extra: 20 }).base, 8020)
for (const bad of [
  { width: -1 },
  { levels: [] },
  { photos: { plan: 'https://example.org/file.jpg' } },
  { lat: 48 },
  { levels: [{ ...blank(), items: [{ ...p.levels[0]!.items[0], kind: 'unknown' }] }] },
]) {
  assert.equal(projectSchema.safeParse({ ...p, ...bad }).success, false)
}
const level = splitRoom(splitRoom(blank(), 0, 'x', 0.4), 1, 'z', 0.6)
assert.equal(level.walls.length, 6)
assert.equal(
  level.rooms.reduce((area, r) => area + (r.x2 - r.x) * (r.z2 - r.z), 0),
  1,
)
const diagonal = opening(makeWall(0, 0, 0.3, 0.5, 'door', 7), p)
assert.equal(diagonal.total, 5)
assert.equal(diagonal.width, 4.8)
assert.ok(diagonal.start > 0)
const rgba = new Uint8ClampedArray(128 * 128 * 4).fill(255)
for (let x = 10; x < 118; x++) {
  for (let z = 62; z < 65; z++) {
    const offset = (128 * z + x) * 4
    rgba.fill(0, offset, offset + 3)
  }
}
const walls = detectLines(rgba, 128)
assert.equal(walls.length, 1)
assert.equal(walls[0]!.x, 10 / 128)
assert.equal(walls[0]!.z, walls[0]!.z2)
for (const key of Object.keys(furniture) as FurnitureKind[]) {
  const { w, d, h, color } = furniture[key]
  const obj = makeFurniture(key, color)
  const bounds = new T.Box3().setFromObject(obj)
  assert.ok(bounds.getSize(new T.Vector3()).distanceTo(new T.Vector3(w, h, d)) < 0.005, key)
  assert.ok(Math.abs(bounds.min.y) < 0.005, key)
  dispose(obj)
}
console.log('Design, dimensions, editable wall detection and 15 furniture bounds passed.')
