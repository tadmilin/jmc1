import assert from 'node:assert/strict'
import { GET, generateStaticParams } from '../src/app/color-ocr/v7/[file]/route'
import palette from '../src/content/toa-colors.json'
import {
  closestColors,
  deltaE,
  findCode,
  hexOf,
  labelCodes,
  rgbOf,
  samplePatch,
  totalColors,
  whiteBalance,
  type RGB,
} from '../src/utils/toa-color'

assert.equal(totalColors, 3682)
const data = Object.entries(palette)
assert.equal(data.filter(([code]) => code.length === 4).length, 1696)
assert.equal(new Set(Object.values(palette)).size, 3670)
for (const [code, hex] of data) {
  assert.match(code, /^[A-Z]?\d{4}$/)
  assert.match(hex, /^[a-f0-9]{6}$/)
  assert.equal(findCode(code)?.hex, hexOf(rgbOf(hex)))
}
assert.equal(findCode(' toa y-0001 ')?.hex, '#D6BF25')
assert.equal(findCode('8476')?.hex, '#EAE5DD')
assert.equal(findCode('8292')?.hex, '#E6E6E1')
assert.equal(findCode('8291')?.hex, '#D0D2D0')
for (const code of ['B41O9', '9999', '84760', 'constructor', '__proto__', '', 'TOA'])
  assert.equal(findCode(code), undefined)
assert.deepEqual(labelCodes('batch 1238476 8476\nY0001 8476 B41O9'), ['8476', 'Y0001'])
assert.deepEqual(labelCodes('TOA B 4109\nY-0001 X-8476'), ['B4109', 'Y0001'])

// Corner cases from Sharma et al., https://www.hajim.rochester.edu/ece/sites/gsharma/ciede2000/
for (const [a, b, d] of [
  [[50, 2.6772, -79.7751], [50, 0, -82.7485], 2.0425],
  [[50, 0, 0], [50, -1, 2], 2.3669],
  [[50, 2.49, -0.001], [50, -2.49, 0.0011], 7.2195],
] as [RGB, RGB, number][]) {
  assert.ok(Math.abs(deltaE(a, b) - d) < 0.00005)
  assert.ok(Math.abs(deltaE(b, a) - d) < 0.00005)
}
const white: RGB = [234, 229, 221]
const ranks = closestColors(white, 'all')
assert.equal(ranks.length, 3)
assert.equal(ranks[0]!.code, '8476')
assert.equal(ranks[0]!.distance, 0)
assert.ok(ranks[1]!.distance <= ranks[2]!.distance)
assert.ok(closestColors(white, 'expert').every((c) => c.deck === 'expert'))
const duplicate = data.find(([, hex], i) => data.findIndex((v) => v[1] === hex) !== i)!
assert.equal(closestColors(rgbOf(duplicate[1]), 'all')[1]!.distance, 0)

function patch(color: RGB, others = 0) {
  return Uint8ClampedArray.from(
    Array.from({ length: 100 }, (_, i) => (i < others ? [0, 0, 0, 255] : [...color, 255])).flat(),
  )
}
assert.deepEqual(samplePatch(patch(white, 12)), white)
for (const pixels of [
  patch(white, 50),
  patch([0, 0, 0]),
  patch([255, 255, 255]),
  new Uint8ClampedArray(400),
])
  assert.equal(typeof samplePatch(pixels), 'string')
assert.deepEqual(whiteBalance(white, [180, 180, 180]), white)
assert.equal(typeof whiteBalance(white, [240, 80, 0]), 'string')
const corrected = whiteBalance([200, 180, 160], [200, 180, 160])
assert.ok(Array.isArray(corrected) && new Set(corrected).size === 1)

for (const { file } of [...generateStaticParams(), { file: '../package.json' }]) {
  const response = await GET(new Request('https://jmc.test/'), {
    params: Promise.resolve({ file }),
  })
  if (file.includes('..')) assert.equal(response.status, 404)
  else {
    assert.ok(response.ok && (await response.arrayBuffer()).byteLength > 10000)
    assert.equal(
      response.headers.get('Content-Type')!.startsWith('application/javascript'),
      file.endsWith('.js'),
    )
  }
}
console.log(
  `Verified ${totalColors} TOA codes, ranks, ambiguous colors, label parsing, photo and OCR checks`,
)
