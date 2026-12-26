import assert from 'node:assert/strict'
import { blank, example, makeItem, makeWall } from '../src/app/home-design/design'
import { findPlacement, placementWarnings } from '../src/app/home-design/placement'

const p = example()
for (const i of p.levels[0]!.items.keys()) assert.deepEqual(placementWarnings(p, 0, i), [])
const level = blank()
p.levels = [level]
const free = (i: number) => placementWarnings(p, 0, i).length === 0
const room = level.rooms[0]!
const chair = makeItem('chair', 5, 4)
level.items = [chair]
const second = findPlacement(p, 0, room, chair)
level.items.push(second)
assert.ok(free(0) && free(1))
assert.ok(Math.hypot(second.x - 5, second.z - 4) < 0.7)
level.items = [makeItem('coffee', 5, 4), makeItem('rug', 5, 4)]
assert.ok(free(0) && free(1))
level.items = [makeItem('table', 4, 4, 45), makeItem('table', 3.3, 4.7, 45)]
assert.ok(
  free(0),
  'Rotated parallel tables have overlapping bounding boxes but separate footprints',
)
level.items[1]!.rotation = 135
assert.ok(!free(0))
level.walls = [makeWall(0.5, 0, 0.5, 1, 'door', 1)]
level.items = [makeItem('rug', 5, 4)]
assert.ok(!free(0), 'A rug wider than the opening clips both edges')
level.items[0]!.d = 0.8
assert.ok(free(0))
level.items = [chair]
assert.match(placementWarnings(p, 0, 0).join(), /ประตู/)
level.walls = [makeWall(0, 0, 1, 1)]
assert.match(placementWarnings(p, 0, 0).join(), /ผนัง/)
level.items = [makeItem('sofa', -p.yard + 0.5, 4, 90)]
assert.ok(free(0))
level.items[0]!.rotation = 0
assert.ok(!free(0))
level.items = []
const palm = findPlacement(p, 0, room, makeItem('tree', 5, 4))
level.items.push(palm)
assert.ok(free(0))
level.items = [makeItem('bed', 5, 4)]
const tiny = { ...room, x: 0.45, x2: 0.55, z: 0.45, z2: 0.55 }
level.items.push(findPlacement(p, 0, tiny, makeItem('bed', 5, 4)))
assert.ok(!free(1), 'A blocked room permits manual placement and warns')
console.log('Furniture placement, rotated bounds, doorways, rugs and fallback passed.')
