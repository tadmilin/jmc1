import assert from 'node:assert/strict'
import { createReadStream, existsSync, mkdirSync, renameSync, statSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { DatabaseSync } from 'node:sqlite'
import { createGunzip } from 'node:zlib'

import { catalog } from '../src/content/catalog'
import { referenceText } from '../src/content/catalog/reference-db'
import { additionalGroups, type ReferenceSnapshot } from '../src/content/catalog/reference'
import matches from '../src/content/catalog/reference-models.json'

const source = 'src/content/catalog/references.jsonl.gz'
const target = '.catalog-data/reference.sqlite'
const groups = new Set([...catalog.map((g) => g.slug), ...Object.keys(additionalGroups)])
const inputs = [
  source,
  'scripts/index-references.ts',
  'src/content/catalog/reference-db.ts',
  'src/content/catalog/reference.ts',
  'src/content/catalog/reference-models.json',
  'src/content/catalog/search.ts',
]
if (existsSync(target) && inputs.every((f) => statSync(f).mtimeMs < statSync(target).mtimeMs)) {
  console.log('Reference index is current')
} else {
  mkdirSync('.catalog-data', { recursive: true })
  const tmp = target + '.' + process.pid + '.tmp'
  const db = new DatabaseSync(tmp)
  let count = 0
  try {
    db.exec(
      'PRAGMA journal_mode=OFF; PRAGMA synchronous=OFF; PRAGMA cache_size=-32768;' +
        'CREATE TABLE entries(id INTEGER UNIQUE NOT NULL, bucket TEXT, kind TEXT, title TEXT, flags INTEGER, photo TEXT, words TEXT, sku TEXT, source TEXT);' +
        "CREATE VIRTUAL TABLE lookup USING fts5(words, content='entries', tokenize='trigram'); BEGIN",
    )
    const add = db.prepare(
      'INSERT INTO entries(rowid,id,bucket,kind,title,flags,photo,words,sku,source) VALUES(?,?,?,?,?,?,?,?,?,?)',
    )
    const input = createInterface({
      input: createReadStream(source).pipe(createGunzip()),
      crlfDelay: Infinity,
    })
    const pictured = new Map<string, number>()
    const pending = new Map(Object.entries(matches))
    const buckets = [...groups]
    for await (const line of input) {
      const row: ReferenceSnapshot = JSON.parse(line)
      const { id, kind, photo, terms } = row
      assert(Number.isSafeInteger(id) && id > 0)
      assert(kind === 'product' || kind === 'variant')
      const model = pending.get(String(id))
      if (model) {
        assert(!row.inactive && terms.split(' ').includes(model.sku.toLowerCase()), model.sku)
        assert(
          /^https:\/\/www\.(?:scgsmartliving\.com|makita\.co\.th|shera\.com|tpipolene\.co\.th\/th\/mortar-th)\//.test(
            model.source,
          ),
          model.sku,
        )
        pending.delete(String(id))
      }
      const { group, name } = model ?? row
      assert(groups.has(group))
      assert(name || row.hint)
      assert(
        !photo ||
          (/^[a-f0-9]{16}$/.test(photo) &&
            existsSync('public/images/manufacturers/' + photo + '.webp')),
      )
      const flags = Number(!!row.hint && !model) + 2 * Number(!!row.inactive)
      const tier = row.inactive ? 4 : photo ? 0 : model ? 1 : row.hint ? 3 : 2
      const key = tier + group
      const index = pictured.get(key) ?? 0
      const rank = tier * 10_000_000 + index * groups.size + buckets.indexOf(group) + 1
      pictured.set(key, index + 1)
      const words = referenceText(name) + ' ' + terms.split(' ').map(referenceText).join(' ')
      add.run(
        rank,
        id,
        group,
        kind,
        name,
        flags,
        photo ?? null,
        words,
        model?.sku ?? null,
        model?.source ?? null,
      )
      count++
    }
    assert.equal(pending.size, 0, 'Manufacturer links without a matching reference')
    assert(count > 0)
    db.exec(
      "INSERT INTO lookup(lookup) VALUES('rebuild'); CREATE INDEX by_group ON entries(bucket); CREATE INDEX by_kind ON entries(kind); COMMIT",
    )
    assert.equal((db.prepare('SELECT count(*) AS n FROM entries').get() as { n: number }).n, count)
    db.exec("INSERT INTO lookup(lookup,rank) VALUES('integrity-check',1)")
  } finally {
    db.close()
  }
  renameSync(tmp, target)
  console.log('Indexed', count, 'catalogue entries')
}
