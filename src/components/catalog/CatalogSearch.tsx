'use client'

import Link from 'next/link'
import React, { useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, Search } from 'lucide-react'

import { LineIcon } from '@/components/site/icons'
import { lineMessageUrl, site } from '@/content/site'

export type SearchRow = { name: string; spec?: string; group: string; href: string; terms: string }

/**
 * Client-side search over the catalogue (a few hundred rows, so it filters in memory).
 * Reads ?q= on load so /catalog?q=... works as the site's search target.
 */
export function CatalogSearch({ rows }: { rows: SearchRow[] }) {
  const [q, setQ] = useState('')

  useEffect(() => {
    const initial = new URLSearchParams(window.location.search).get('q')
    if (initial) setQ(initial)
  }, [])

  const results = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
    if (words.length === 0) return []
    return rows.filter((r) => words.every((w) => r.terms.includes(w))).slice(0, 40)
  }, [q, rows])

  const query = q.trim()

  return (
    <div className="relative">
      <label htmlFor="catalog-search" className="sr-only">
        ค้นหาสินค้า
      </label>
      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400"
        />
        <input
          id="catalog-search"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="ค้นหา เช่น ปูนฉาบ ท่อ PVC"
          autoComplete="off"
          className="h-16 w-full rounded-2xl border border-white/10 bg-white pl-14 pr-5 text-[1.02rem] text-ink shadow-[0_24px_60px_-30px_rgba(0,0,0,0.6)] placeholder:text-stone-400 focus:outline-none focus:ring-4 focus:ring-signal/30"
        />
      </div>

      {query && (
        <div className="mt-3 overflow-hidden rounded-2xl border border-hairline bg-white text-ink shadow-[0_30px_70px_-35px_rgba(15,25,56,0.6)]">
          {results.length > 0 ? (
            <ul className="max-h-[26rem] divide-y divide-hairline overflow-y-auto">
              {results.map((r) => (
                <li key={r.href}>
                  <Link
                    href={r.href}
                    className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-concrete"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{r.name}</span>
                      <span className="block truncate text-sm text-stone-500">
                        {r.group}
                        {r.spec ? ` · ${r.spec}` : ''}
                      </span>
                    </span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-stone-400" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="px-5 py-6">
              <p className="font-medium">ยังไม่มี &ldquo;{query}&rdquo; ในรายการบนเว็บ</p>
              <p className="mt-1 text-sm text-stone-500">
                ส่งชื่อหรือรูปสินค้ามาทาง LINE ร้านช่วยหาให้
              </p>
              <a
                href={lineMessageUrl(`หาสินค้า: ${query}`)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-line mt-4"
              >
                <LineIcon className="h-5 w-5 text-white" />
                ถามทาง LINE {site.line.id}
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
