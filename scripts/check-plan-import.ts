import assert from 'node:assert/strict'
import { makeWall } from '../src/app/home-design/design'
import { newWalls } from '../src/app/home-design/planImport'

const horizontal = makeWall(0.1, 0.5, 0.9, 0.5)
const vertical = makeWall(0.5, 0.1, 0.5, 0.9)
const scan = [horizontal, horizontal, vertical]
const added = newWalls(scan, [], 10, 8)
assert.deepEqual(added, [horizontal, vertical])
assert.deepEqual(newWalls(scan, added, 10, 8), [])

const door = makeWall(0.7, 0.504, 0.4, 0.504, 'door')
assert.deepEqual(newWalls(scan, [door, vertical], 10, 8), [
  makeWall(0.1, 0.5, 0.4, 0.5),
  makeWall(0.7, 0.5, 0.9, 0.5),
])
assert.deepEqual(newWalls([makeWall(0.53, 0.1, 0.53, 0.9)], [vertical], 10, 8).length, 1)
console.log(
  'Floor plan import preserves openings and filters repeated and partially covered walls.',
)
