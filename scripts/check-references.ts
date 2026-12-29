import assert from 'node:assert/strict'
import { createReadStream, existsSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { DatabaseSync } from 'node:sqlite'
import { createGunzip } from 'node:zlib'

import { GET } from '../src/app/api/public/catalog/route'
import { referencePageSize, type ReferenceSnapshot } from '../src/content/catalog/reference'
import matches from '../src/content/catalog/reference-models.json'
import { searchReferences } from '../src/content/catalog/reference-db'
import { cementBrands } from '../src/content/catalog/departments'

const db = new DatabaseSync('.catalog-data/reference.sqlite', { readOnly: true })
const columns = db.prepare('PRAGMA table_info(entries)').all() as { name: string }[]
assert.deepEqual(
  columns.map((r) => r.name),
  ['id', 'bucket', 'kind', 'title', 'flags', 'photo', 'words', 'sku', 'source'],
)
const indexed = db.prepare('SELECT id FROM entries').all() as { id: number }[]
const keys = new Set(indexed.map((r) => r.id))
const totals = { product: 0, variant: 0, photo: 0, inactive: 0, hint: 0 }
const allowed = new Set(['id', 'kind', 'group', 'name', 'terms', 'photo', 'hint', 'inactive'])
const input = createInterface({
  input: createReadStream('src/content/catalog/references.jsonl.gz').pipe(createGunzip()),
  crlfDelay: Infinity,
})
for await (const line of input) {
  const row: ReferenceSnapshot = JSON.parse(line)
  assert(
    Object.keys(row).every((k) => allowed.has(k)),
    String(row.id),
  )
  assert(Number.isSafeInteger(row.id) && keys.delete(row.id))
  assert(!/https?:|\d+_l\.(?:webp|jpe?g|png|jfif)\b/i.test(line))
  assert(!/ราคา|฿|ส่งฟรี|แถม|โปรโมชั่น|\d\s*บาท/i.test(row.name), row.name)
  totals[row.kind]++
  if (row.photo) {
    assert(existsSync('public/images/manufacturers/' + row.photo + '.webp'))
    totals.photo++
  }
  if (row.inactive) totals.inactive++
  if (row.hint) totals.hint++
}
assert.equal(keys.size, 0)
const model = db.prepare('SELECT title,sku,source,bucket,flags FROM entries WHERE id=?')
for (const [id, m] of Object.entries(matches)) {
  const row = model.get(Number(id)) as Record<string, unknown>
  assert.equal(row.title, m.name)
  assert.equal(row.sku, m.sku)
  assert.equal(row.source, m.source)
  assert.equal(row.bucket, m.group)
  assert.equal(row.flags, 0)
}
db.close()

const find = (q = '', group = '', kind = '', page = 1) => searchReferences(q, group, kind, page)
for (const kind of ['product', 'variant'] as const) {
  const first = find('', '', kind)
  assert.equal(first.total, totals[kind])
  assert.equal(first.rows.length, referencePageSize)
  assert.equal(
    find('', '', kind, Number.MAX_SAFE_INTEGER).page,
    Math.ceil(first.total / referencePageSize),
  )
}
assert.equal(find().total, totals.product + totals.variant)
for (const { query } of cementBrands) assert(find(query).total > 0, query)
assert(!find('cordless m8100b').rows.some((r) => r.sku === 'M8100B'))
assert(find('เลื่อยจิ๊กซอว์ M4301B').rows.some((r) => r.sku === 'M4301B'))
assert.equal(find('ปูนฉาบ ทีพีไอ M200', 'cement').rows[0]?.sku, 'M200')
assert(find('8852404045642').rows.some((r) => r.name.includes('8852404045642')))
assert(find('JRM 1,000 ลิตร', 'plumbing').total > 0)
assert(find('ส้วมนั่งยอง', 'bathroom').total > 0)
assert(find('Makita', 'tools').total > 0)
assert(find('ท่อ', 'plumbing').total > 0)
assert.equal(find('!!!').total, 0)
assert.equal(find('not-found-in-the-catalogue-999999').total, 0)
for (const suffix of [
  '?q=' + 'a'.repeat(121),
  '?page=-1',
  '?page=0.5',
  '?kind=X',
  '?group=unknown',
]) {
  assert.equal(GET(new Request('https://jmc.test/api/public/catalog' + suffix)).status, 400)
}
const response = GET(new Request('https://jmc.test/api/public/catalog?q=Bosch'))
assert.equal(response.status, 200)
const result = await response.json()
assert(result.rows.length > 0)
for (const row of result.rows) {
  assert(Number.isSafeInteger(row.id))
  assert(!('code' in row || 'images' in row || 'sample' in row || 'terms' in row))
}
console.log('Validated catalogue entries and search', totals)
