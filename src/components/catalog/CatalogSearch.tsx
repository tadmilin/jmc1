'use client'

import Link from 'next/link'
import Image from 'next/image'
import React, { useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, Search, X } from 'lucide-react'

import { ProducerGallery } from './ProducerGallery'
import allModels from '@/content/catalog/manufacturers.json'
import { findModels } from '@/content/catalog/producer-search'
import type { SearchRow } from '@/content/catalog'
import { searchCatalog } from '@/content/catalog/search'
import { ReferenceList, type Filters, type GroupLabels } from './ReferenceList'
import { AddToQuote } from './QuoteList'
import { site } from '@/content/site'

const defaults: Filters = { group: '', kind: '', view: '', page: 1 }

export function CatalogSearch({
  rows,
  groups,
  children,
}: {
  rows: SearchRow[]
  groups: GroupLabels
  children: React.ReactNode
}) {
  const [q, setQ] = useState('')
  const [filters, setFilters] = useState(defaults)

  useEffect(() => {
    const sync = () => {
      const params = new URLSearchParams(window.location.search)
      setQ((params.get('q') ?? '').slice(0, 120))
      const group = params.get('group') ?? ''
      const kind = params.get('kind') ?? ''
      const page = Number(params.get('page'))
      setFilters({
        group: Object.hasOwn(groups, group) ? group : '',
        kind: kind === 'product' || kind === 'variant' ? kind : '',
        view: params.get('view') === 'all' ? 'all' : '',
        page: Number.isSafeInteger(page) && page > 0 ? page : 1,
      })
    }
    sync()
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [groups])

  function change(values: Partial<Filters>, value = q) {
    const next = { ...filters, ...values }
    setQ(value)
    setFilters(next)
    const url = new URL(window.location.href)
    for (const [key, v] of Object.entries({ ...next, q: value.trim() })) {
      if (v && v !== 1) url.searchParams.set(key, String(v))
      else url.searchParams.delete(key)
    }
    window.history.replaceState(null, '', url)
  }

  function updateQuery(value: string) {
    change({ page: 1 }, value)
  }

  const query = q.trim()
  const results = useMemo(() => searchCatalog(rows, query), [query, rows])

  const models = useMemo(() => findModels(allModels, query), [query])

  return (
    <>
      <section className="relative isolate bg-ink text-paper">
        <div aria-hidden="true" className="grid-lines absolute inset-0 -z-10" />
        <div className="container-x py-5 lg:py-7">
          <nav aria-label="เส้นทาง" className="text-sm text-stone-300">
            <Link href="/" className="hover:text-white">
              หน้าแรก
            </Link>
            <span className="mx-2">/</span> สินค้าทั้งหมด
          </nav>
          <div className="mt-4 grid gap-4 lg:grid-cols-[2fr_3fr] lg:items-start lg:gap-10">
            <div>
              <p className="kicker text-signal-300">ร้านวัสดุก่อสร้าง · {site.address.short}</p>
              <h1 className="mt-3 text-[clamp(2rem,4vw,3.5rem)] font-bold leading-tight tracking-tight">
                ค้นหาวัสดุก่อสร้าง
              </h1>
              <p className="mt-2 text-sm text-stone-300 sm:text-base">
                ส่งรุ่นและจำนวนทาง LINE เพื่อเช็กราคาและสต็อก
              </p>
            </div>
            <div className="min-w-0">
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
                    placeholder="ค้นหาสินค้า ยี่ห้อ รุ่น หรือขนาด"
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
                  {query &&
                    `พบ ${results.length} ประเภทและรายการร้าน กับ ${models.length} รุ่นจากผู้ผลิต`}
                </span>

                {!query && (
                  <div
                    className="mt-3 flex gap-2 overflow-x-auto pb-1 sm:flex-wrap xl:gap-1.5"
                    aria-label="ค้นหาตามยี่ห้อ"
                  >
                    {[
                      'TOA',
                      'Beger',
                      'Panasonic',
                      'UNIC',
                      'BioBulb',
                      'Philips',
                      'FSL',
                      'JRM',
                      'BATHIC',
                      'Makita',
                      'Bosch',
                      'SUMO',
                      'SHERA',
                      'DOS',
                      'SCG',
                      'ท่อน้ำไทย',
                    ].map((brand) => (
                      <button
                        key={brand}
                        type="button"
                        onClick={() => updateQuery(brand)}
                        className="min-h-10 shrink-0 rounded-lg bg-white/10 px-2.5 text-sm font-medium text-white ring-1 ring-inset ring-white/20 hover:bg-white/20"
                      >
                        {brand}
                      </button>
                    ))}
                  </div>
                )}

                {query && results.length > 0 && (
                  <div className="mt-3 overflow-hidden rounded-2xl border border-hairline bg-white text-ink shadow-[0_30px_70px_-35px_rgba(15,25,56,0.6)]">
                    <p className="bg-concrete px-5 py-2.5 text-sm font-semibold">
                      ประเภทสินค้าและรายการร้าน {results.length} รายการ
                    </p>
                    <ul
                      key={query}
                      className="max-h-[min(35dvh,18rem)] divide-y divide-hairline overflow-y-auto"
                    >
                      {results.map((r) => (
                        <li key={r.href} className="flex flex-wrap items-center gap-1 pr-3">
                          <Link
                            prefetch={false}
                            href={r.href}
                            className="flex min-w-0 flex-1 basis-32 items-center justify-between gap-2 break-words px-3 py-3.5 transition-colors hover:bg-concrete sm:px-5"
                          >
                            {r.image && (
                              <Image
                                src={r.image}
                                alt=""
                                width={48}
                                height={48}
                                unoptimized
                                className="h-12 w-12 shrink-0 object-contain"
                              />
                            )}
                            <span className="min-w-0 flex-1">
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
                  </div>
                )}
              </div>
              <Link
                href="/products"
                className="mt-4 inline-flex items-center gap-1 font-semibold text-white underline underline-offset-4"
              >
                ดูสินค้าและรุ่นของร้าน <ArrowUpRight size={17} />
              </Link>
            </div>
          </div>
        </div>
      </section>
      {!query && !filters.view && children}
      <ReferenceList
        query={query}
        groups={groups}
        filters={filters}
        change={change}
        modelCount={models.length}
      >
        <ProducerGallery key={query} models={models} query={query} />
      </ReferenceList>
    </>
  )
}
