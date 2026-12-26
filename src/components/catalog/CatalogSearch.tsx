'use client'

import Link from 'next/link'
import React, { useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, Search, X } from 'lucide-react'

import type { SearchRow } from '@/content/catalog'
import { searchCatalog } from '@/content/catalog/search'
import { LineIcon } from '@/components/site/icons'
import { AddToQuote } from './QuoteList'
import { lineMessageUrl, site } from '@/content/site'

/**
 * Client-side search over the catalogue (a few hundred rows, so it filters in memory).
 * Reads ?q= on load so /catalog?q=... works as the site's search target.
 */
export function CatalogSearch({ rows }: { rows: SearchRow[] }) {
  const [q, setQ] = useState('')

  useEffect(() => {
    const sync = () => setQ(new URLSearchParams(window.location.search).get('q') ?? '')
    sync()
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])

  function updateQuery(value: string) {
    setQ(value)
    const url = new URL(window.location.href)
    if (value.trim()) url.searchParams.set('q', value.trim())
    else url.searchParams.delete('q')
    window.history.replaceState(null, '', url)
  }

  const query = q.trim()
  const results = useMemo(() => searchCatalog(rows, query), [query, rows])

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
          onChange={(e) => updateQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') updateQuery('')
          }}
          maxLength={120}
          placeholder="ค้นหาสินค้า ยี่ห้อ หรือขนาด"
          autoComplete="off"
          className="h-14 w-full rounded-xl border border-hairline bg-white pl-14 pr-14 text-base text-ink placeholder:text-stone-500 focus:outline-none focus:ring-4 focus:ring-signal-300 sm:h-16 [&::-webkit-search-cancel-button]:hidden"
        />
        {q && (
          <button
            type="button"
            aria-label="ล้างคำค้น"
            className="absolute right-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-lg text-ink hover:bg-concrete"
            onClick={() => {
              updateQuery('')
              document.getElementById('catalog-search')?.focus()
            }}
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>
      <span className="sr-only" role="status">
        {query && `พบ ${results.length} รายการ`}
      </span>

      {!query && (
        <div className="mt-4 flex flex-wrap gap-2 xl:gap-1.5" aria-label="ค้นหาตามยี่ห้อ">
          {[
            'TOA',
            'Beger',
            'Panasonic',
            'UNIC',
            'BioBulb',
            'Philips',
            'FSL',
            'JEM',
            'DOS',
            'SCG',
            'ท่อน้ำไทย',
          ].map((brand) => (
            <button
              key={brand}
              type="button"
              onClick={() => updateQuery(brand)}
              className="min-h-10 rounded-lg bg-white/10 px-2.5 text-sm font-medium text-white ring-1 ring-inset ring-white/20 hover:bg-white/20"
            >
              {brand}
            </button>
          ))}
        </div>
      )}

      {query && (
        <div className="mt-3 overflow-hidden rounded-2xl border border-hairline bg-white text-ink shadow-[0_30px_70px_-35px_rgba(15,25,56,0.6)]">
          {results.length > 0 ? (
            <>
              <p className="bg-concrete px-5 py-2.5 text-sm font-semibold">
                พบ {results.length} รายการ
              </p>
              <ul
                key={query}
                className="max-h-[min(45dvh,26rem)] divide-y divide-hairline overflow-y-auto"
              >
                {results.map((r) => (
                  <li key={r.href} className="flex flex-wrap items-center gap-1 pr-3">
                    <Link
                      prefetch={false}
                      href={r.href}
                      className="flex min-w-0 flex-1 basis-32 items-center justify-between gap-2 break-words px-3 py-3.5 transition-colors hover:bg-concrete sm:px-5"
                    >
                      <span className="min-w-0">
                        <span className="block break-words font-medium">{r.name}</span>
                        <span className="block break-words text-sm text-stone-500">
                          {r.group}
                          {r.spec ? ` · ${r.spec}` : ''}
                        </span>
                      </span>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-stone-400" />
                    </Link>
                    {!r.href.startsWith('/products/') && (
                      <AddToQuote
                        id={r.href}
                        name={r.href.includes('#') ? `${r.name} · ${r.spec}` : r.name}
                      />
                    )}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <div className="break-words px-5 py-6">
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
