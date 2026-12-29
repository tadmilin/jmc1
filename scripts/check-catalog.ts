import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import {
  catalog,
  catalogEntries,
  catalogPath,
  getCatalogEntry,
  makeSearchRows,
} from '../src/content/catalog'
import { searchCatalog } from '../src/content/catalog/search'
import models from '../src/content/catalog/manufacturers.json'
import { findModels, modelPhoto } from '../src/content/catalog/producer-search'
import { formatRequest, readSelection } from '../src/utils/quote-list'

const searchRows = makeSearchRows(catalogEntries)
const seen = new Set<string>()
const groups = new Map(catalogEntries.map(({ group, item }) => [item.slug, group.slug]))
const groupSlugs = new Set(groups.values())
for (const model of models) {
  assert.ok(groupSlugs.has(model.group), model.name)
  if (model.item) assert.equal(groups.get(model.item), model.group, model.name)
  assert.equal(new URL(model.source).protocol, 'https:')
  assert.match(model.photo, /^[a-f0-9]{16}$/)
  assert.ok(existsSync('public' + modelPhoto(model)), model.name)
  const key = [model.brand, model.name, model.kind, model.code].join('|').toLowerCase()
  assert.ok(!seen.has(key), key)
  seen.add(key)
}
for (const [query, brand] of [
  ['แท้งค์น้ำ JRM 1,000 ลิตร', 'JRM'],
  ['ประตู batic BWC05', 'BATHIC'],
  ['ส้วมนั่งยอง NC102WA', 'Nasco'],
  ['ดอกเจาะไม้ บ๊อช', 'Bosch'],
  ['ดอกสว่านเจาะเหล็ก Bosch', 'Bosch'],
  ['มากิต้า DHP486', 'Makita'],
  ['กระดาษทราย เบอร์ 120', 'SUMO'],
  ['ฝ้า เชอร่า', 'SHERA'],
  ['โอราฬ ลอนคู่', 'โอฬาร'],
  ['สีน้ำมัน กลิปตั้น', 'TOA Group'],
  ['สีน้ำอะคริลิก', 'TOA Group'],
] as const) {
  assert.ok(
    findModels(models, query).some((r) => r.brand === brand),
    query,
  )
}
assert.equal(findModels(models, 'JRM 100 ลิตร').length, 0)
assert.equal(findModels(models, 'SUMO กระดาษทราย เบอร์ 12').length, 0)
assert.ok(searchCatalog(searchRows, 'WP-255R').some((r) => r.spec === 'WP-255R'))
assert.ok(
  searchCatalog(searchRows, 'แผ่นอลูมิเนียม').some((r) => r.href.endsWith('/aluminium-sheet')),
)
console.log(
  `Validated ${models.length} manufacturer listings, ${new Set(models.map((r) => r.photo)).size} photos`,
)
const piles = searchRows.filter((r) => r.href.includes('#pile'))
assert.equal(new Set(piles.map((m) => m.spec)).size, 27)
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
assert.deepEqual(
  readSelection(
    JSON.stringify([{ id: 'ref/P123', name: 'ปูน M200 · รหัสเทียบ P123', quantity: '3' }]),
  ),
  [{ id: 'saved/0', name: 'ปูน M200', quantity: '3' }],
)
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
