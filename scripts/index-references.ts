import assert from 'node:assert/strict'
import { createReadStream, existsSync, mkdirSync, renameSync, statSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { DatabaseSync } from 'node:sqlite'
import { createGunzip } from 'node:zlib'

import { catalog } from '../src/content/catalog'
import { referenceText } from '../src/content/catalog/reference-db'
import { additionalGroups, type Reference } from '../src/content/catalog/reference'

const source = 'src/content/catalog/references.jsonl.gz'
const target = '.catalog-data/reference.sqlite'
const groups = new Set([...catalog.map((g) => g.slug), ...Object.keys(additionalGroups)])
const inputs = [
  source,
  'scripts/index-references.ts',
  'src/content/catalog/reference-db.ts',
  'src/content/catalog/reference.ts',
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
        'CREATE TABLE entries(code TEXT PRIMARY KEY, bucket TEXT, kind TEXT, title TEXT, flags INTEGER, photo TEXT, words TEXT);' +
        "CREATE VIRTUAL TABLE lookup USING fts5(words, content='entries', tokenize='trigram'); BEGIN",
    )
    const add = db.prepare(
      'INSERT INTO entries(rowid,code,bucket,kind,title,flags,photo,words) VALUES(?,?,?,?,?,?,?,?)',
    )
    const input = createInterface({
      input: createReadStream(source).pipe(createGunzip()),
      crlfDelay: Infinity,
    })
    const pictured = new Map<string, number>()
    const buckets = [...groups]
    for await (const line of input) {
      const row: Reference & { terms: string } = JSON.parse(line)
      const { code, group, name, photo, terms } = row
      assert(/^[PI]\d+$/.test(code) && groups.has(group))
      assert(name || row.hint)
      assert(
        !photo ||
          (/^[a-f0-9]{16}$/.test(photo) &&
            existsSync('public/images/manufacturers/' + photo + '.webp')),
      )
      const flags = Number(!!row.hint) + 2 * Number(!!row.inactive)
      // Keep complete, illustrated records first without sorting the results of every query.
      const index = pictured.get(group) ?? 0
      const rank = photo
        ? index * groups.size + buckets.indexOf(group) + 1
        : (flags + 1) * 1_000_000 + count + 1
      if (photo) pictured.set(group, index + 1)
      const words = referenceText(name) + ' ' + terms.split(' ').map(referenceText).join(' ')
      add.run(rank, code, group, code[0]!, name, flags, photo ?? null, words)
      count++
    }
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
  console.log('Indexed', count, 'reference codes')
}
