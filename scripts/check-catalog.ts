import assert from 'node:assert/strict'
import {
  catalog,
  catalogEntries,
  catalogPath,
  getCatalogEntry,
  makeSearchRows,
} from '../src/content/catalog'
import { searchCatalog } from '../src/content/catalog/search'
import { formatRequest, readSelection } from '../src/utils/quote-list'

const searchRows = makeSearchRows(catalogEntries)
const models = searchRows.filter((r) => r.href.includes('#pile'))
assert.equal(new Set(models.map((m) => m.spec)).size, 27)
for (let code = 1; code <= 27; code++) {
  const sku = 'pile' + code
  assert.ok(
    searchCatalog(searchRows, sku).some((r) => r.spec === sku && r.href.endsWith('#' + sku)),
  )
}
assert.match(searchCatalog(searchRows, 'pile24')[0]!.name, /ลวด 7 เส้น/)
const selected = [
  { id: '/catalog/steel', name: 'เหล็ก', quantity: '  15 เส้น ' },
  { id: '#pile11', name: 'เสาเข็ม pile11', quantity: '' },
]
assert.deepEqual(readSelection('broken'), [])
assert.deepEqual(readSelection(JSON.stringify([{}, null, ...selected])), selected)
assert.ok(formatRequest(selected).includes('1. เหล็ก × 15 เส้น\n2. เสาเข็ม pile11\n'))
assert.equal(new Set(catalog.map((group) => group.slug)).size, catalog.length)
for (const { group, item } of catalogEntries) {
  assert.equal(getCatalogEntry(group.slug, item.slug)?.item, item)
  assert.ok(searchCatalog(searchRows, item.name).some((r) => r.href === catalogPath(group, item)))
}
assert.ok(searchCatalog(searchRows, 'ก่อสร้าง').length >= 45)
assert.match(searchCatalog(searchRows, 'ปอร์ตแลนด์ 50')[0]!.name, /ปอร์ตแลนด์/)
assert.match(searchCatalog(searchRows, 'ปูน 50กก')[0]!.spec!, /50 กก/)
assert.equal(searchCatalog(searchRows, '   ').length, 0)
assert.match(searchCatalog(searchRows, 'โม่ปูน')[0]!.href, /construction-equipment/)
assert.match(searchCatalog(searchRows, 'PU กันซึม')[0]!.href, /construction-chemicals/)
for (const [query, slug] of [
  ['สี bayer', 'interior-acrylic-paint'],
  ['TOA ภายนอก', 'exterior-acrylic-paint'],
  ['สวิตช์ Panasonic', 'light-switch'],
  ['ปลั๊ก unic', 'power-outlet'],
  ['หลอดไฟ bioblul', 'led-bulb'],
  ['หลอดไฟ ฟีลิป', 'led-bulb'],
  ['หลอดไฟ FSL', 'led-bulb'],
  ['หลอดไฟ ฟีลิป 9 วัตต์', 'led-bulb'],
  ['กระเบื้อง 60 x 120', 'marble-look-tile'],
  ['แท้งน้ำ JEM', 'above-ground-water-tank'],
  ['ถังน้ำ dos 1000', 'above-ground-water-tank'],
  ['ข้องอ SCG', 'pvc-elbow'],
  ['ข้องอ PPR SCG', 'ppr-elbow'],
  ['ข้อต่อ PE สวมอัด', 'pe-socket'],
  ['ฝาปิด HDPE', 'pe-end-cap'],
  ['เทียบสี TOA', 'custom-tint-paint'],
  ['ปรปา', 'pvc-pipe-blue'],
  ['ยูเนี่ยน ท่อน้ำไทย', 'pvc-union'],
  ['DB12', 'deformed-bar-db'],
  ['ไอบีม', 'i-beam'],
  ['เหล็ก WF', 'wide-flange'],
  ['แผ่นสแตนเลส 304', 'stainless-sheet'],
  ['กระเบื้องเชฟรอน 60x120', 'chevron-tile'],
  ['ดินเผา 20x20', 'terracotta-tile'],
  ['ไม้ MDF', 'mdf-board'],
  ['กระเบื้อง 60x120', 'marble-look-tile'],
] as const) {
  assert.ok(
    searchCatalog(searchRows, query).some((r) => r.href.endsWith('/' + slug)),
    query,
  )
}
console.log(`Checked ${catalog.length} groups and ${catalogEntries.length} items`)
