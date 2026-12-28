import assert from 'node:assert/strict'
import { createReadStream, existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { DatabaseSync } from 'node:sqlite'
import { createGunzip } from 'node:zlib'

import { GET } from '../src/app/api/public/catalog/route'
import { referencePageSize, type Reference } from '../src/content/catalog/reference'
import { searchReferences } from '../src/content/catalog/reference-db'

const db = new DatabaseSync('.catalog-data/reference.sqlite', { readOnly: true })
const indexed = db.prepare('SELECT code FROM entries').all() as { code: string }[]
const keys = new Set(indexed.map(({ code }) => code))
const totals = { P: 0, I: 0, photo: 0, inactive: 0, hint: 0, codeOnly: 0 }
const source = process.argv[2]
const expected = new Set<string>()

if (source) {
  for (const file of readdirSync(source).filter((f) => /^osh-(items|products)\d*\.xml$/.test(f))) {
    const xml = readFileSync(join(source, file), 'utf8')
    for (const m of xml.matchAll(
      /<loc>https:\/\/www\.onestockhome\.com\/th\/(items|products)\/(\d+)\//g,
    )) {
      expected.add((m[1] === 'products' ? 'P' : 'I') + m[2])
    }
  }
  assert.equal(expected.size, keys.size)
}

const input = createInterface({
  input: createReadStream('src/content/catalog/references.jsonl.gz').pipe(createGunzip()),
  crlfDelay: Infinity,
})
for await (const line of input) {
  const row: Reference = JSON.parse(line)
  const { code, name, photo } = row
  assert(keys.delete(code), code)
  if (source) assert(expected.delete(code), code)
  if (code.startsWith('P')) totals.P++
  else totals.I++
  if (photo) {
    assert(existsSync('public/images/manufacturers/' + photo + '.webp'), code)
    totals.photo++
  }
  if (row.inactive) totals.inactive++
  if (row.hint) totals.hint++
  if (!name) totals.codeOnly++
  assert(!/ราคา|฿|ส่งฟรี|แถม|โปรโมชั่น|\d\s*บาท|https?:/i.test(name), code + ' ' + name)
}
assert.equal(keys.size, 0)
assert.equal(expected.size, 0)
db.close()

const find = (q = '', group = '', kind = '', page = 1) => searchReferences(q, group, kind, page)
for (const kind of ['P', 'I'] as const) {
  const first = find('', '', kind)
  assert.equal(first.total, totals[kind])
  assert.equal(first.rows.length, referencePageSize)
  assert.equal(
    find('', '', kind, Number.MAX_SAFE_INTEGER).page,
    Math.ceil(first.total / referencePageSize),
  )
}
assert.equal(find().total, totals.I + totals.P)
assert.equal(find('P98334233').rows[0]?.code, 'P98334233')
assert.match(find('I-22756483').rows[0]!.name, /กระเบื้อง/)
assert(find('8852404045642').rows.some((r) => r.code === 'I22756483'))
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
assert.equal(GET(new Request('https://jmc.test/api/public/catalog?q=Bosch')).status, 200)
console.log('Compared all reference codes and checked search', totals)
