import { DatabaseSync } from 'node:sqlite'
import { referencePageSize, type ReferencePage } from './reference'
import { normalize } from './search'

export function referenceText(text: string) {
  return normalize(text).replace(/[^a-z0-9ก-๙./]+/g, '')
}

let index: DatabaseSync | undefined

export function searchReferences(
  query: string,
  group: string,
  kind: string,
  page: number,
): ReferencePage {
  const db = (index ??= new DatabaseSync('.catalog-data/reference.sqlite', { readOnly: true }))
  const where: string[] = []
  const params: string[] = []
  if (group) {
    where.push('bucket=?')
    params.push(group)
  }
  if (kind) {
    where.push('kind=?')
    params.push(kind)
  }
  let from = 'entries'
  if (query) {
    const terms = [...new Set(normalize(query).split(/\s+/).map(referenceText).filter(Boolean))]
    if (!terms.length) return { rows: [], total: 0, page: 1 }
    const long = terms.filter((w) => w.length >= 3)
    if (long.length) {
      from = 'lookup JOIN entries ON entries.rowid=lookup.rowid'
      where.push('lookup MATCH ?')
      params.push(long.map((w) => '"' + w + '"').join(' AND '))
    }
    for (const word of terms.filter((w) => w.length < 3)) {
      where.push('instr(entries.words,?) > 0')
      params.push(word)
    }
  }
  const clause = ' FROM ' + from + (where.length ? ' WHERE ' + where.join(' AND ') : '')
  const { total } = db.prepare('SELECT count(*) AS total' + clause).get(...params) as {
    total: number
  }
  const current = Math.min(page, Math.max(1, Math.ceil(total / referencePageSize)))
  const rows = db
    .prepare(
      'SELECT id,bucket AS "group",title AS name,photo,sku,source,flags' +
        clause +
        ' ORDER BY entries.rowid LIMIT ? OFFSET ?',
    )
    .all(...params, referencePageSize, (current - 1) * referencePageSize) as {
    id: number
    group: string
    name: string
    photo: string | null
    sku: string | null
    source: string | null
    flags: number
  }[]
  return {
    total,
    page: current,
    rows: rows.map(({ flags, photo, sku, source, ...row }) => ({
      ...row,
      hint: !!(flags & 1),
      inactive: !!(flags & 2),
      ...(photo ? { photo } : {}),
      ...(source && sku ? { source, sku } : {}),
    })),
  }
}
