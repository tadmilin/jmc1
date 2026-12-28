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
  const code = /^([pi])[- ]?(\d+)$/i.exec(query)
  const numeric =
    /^\d{6,9}$/.test(query) &&
    db.prepare('SELECT 1 FROM entries WHERE code IN (?,?)').get('P' + query, 'I' + query)
  let from = 'entries'
  if (code || numeric) {
    if (code) {
      where.push('code=?')
      params.push(code[1]!.toUpperCase() + code[2])
    } else {
      where.push('code IN (?,?)')
      params.push('P' + query, 'I' + query)
    }
  } else if (query) {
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
      'SELECT code,bucket AS "group",title AS name,photo,flags' +
        clause +
        ' ORDER BY entries.rowid LIMIT ? OFFSET ?',
    )
    .all(...params, referencePageSize, (current - 1) * referencePageSize) as {
    code: string
    group: string
    name: string
    photo: string | null
    flags: number
  }[]
  return {
    total,
    page: current,
    rows: rows.map(({ flags, photo, ...row }) => ({
      ...row,
      hint: !!(flags & 1),
      inactive: !!(flags & 2),
      ...(photo ? { photo } : {}),
    })),
  }
}
