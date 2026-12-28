'use client'

import Image from 'next/image'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'

import { referencePageSize, type ReferencePage } from '@/content/catalog/reference'
import { lineMessageUrl } from '@/content/site'
import { AddToQuote } from './QuoteList'

export type Filters = { group: string; kind: string; page: number; view: string }
export type GroupLabels = Record<string, string>

function count(n: number) {
  return n.toLocaleString('th-TH')
}

export function ReferenceList({
  query,
  groups,
  filters,
  change,
  modelCount,
  children,
}: {
  query: string
  groups: GroupLabels
  filters: Filters
  change: (values: Partial<Filters>) => void
  modelCount: number
  children: ReactNode
}) {
  const { group, kind, page, view } = filters
  const show = view === 'all' || modelCount === 0
  const [result, setResult] = useState<ReferencePage>()
  const [failed, setFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  const params = new URLSearchParams({ q: query, group, kind, page: String(page) }).toString()

  useEffect(() => {
    const controller = new AbortController()
    setResult(undefined)
    setFailed(false)
    const timer = setTimeout(
      async () => {
        try {
          const response = await fetch('/api/public/catalog?' + params, {
            signal: controller.signal,
          })
          if (!response.ok) throw new Error('catalogue')
          const data: ReferencePage = await response.json()
          if (!controller.signal.aborted) setResult(data)
        } catch {
          if (!controller.signal.aborted) setFailed(true)
        }
      },
      query ? 200 : 0,
    )
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [params, query, retry])

  const current = result?.page ?? 1
  const pages = Math.ceil((result?.total ?? 0) / referencePageSize)
  function navigate(target: number) {
    if (!Number.isInteger(target) || target < 1 || target > pages) return
    change({ page: target })
    document.getElementById('catalog-results')?.focus({ preventScroll: true })
    document.getElementById('catalog-results')?.scrollIntoView({ block: 'start' })
  }

  return (
    <div id="catalog-results" className="scroll-mt-36 bg-paper pt-6 outline-none" tabIndex={-1}>
      <div className="container-x">
        <div
          role="group"
          aria-label="แหล่งข้อมูลสินค้า"
          className="grid grid-cols-2 overflow-hidden rounded-xl border border-ink bg-white sm:inline-grid"
        >
          <button
            type="button"
            className="min-h-12 px-2.5 py-2 text-sm font-semibold hover:bg-concrete disabled:text-stone-500 aria-pressed:bg-ink aria-pressed:text-white sm:px-6 sm:text-base"
            aria-pressed={!show}
            disabled={!modelCount}
            onClick={() => change({ view: '', group: '', kind: '', page: 1 })}
          >
            รูปจากผู้ผลิต <span className="tabular-nums">{count(modelCount)}</span>
          </button>
          <button
            type="button"
            className="min-h-12 px-2.5 py-2 text-sm font-semibold hover:bg-concrete aria-pressed:bg-ink aria-pressed:text-white sm:px-6 sm:text-base"
            aria-pressed={show}
            onClick={() => change({ view: 'all' })}
          >
            {group || kind ? 'รหัสที่กรอง' : 'ค้นทุกรหัส'}{' '}
            <span className="tabular-nums">{result ? count(result.total) : ''}</span>
          </button>
        </div>
      </div>
      {!show ? (
        children
      ) : (
        <section className="container-x pb-10 pt-6" aria-labelledby="reference-title">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-ink pb-4">
            <div>
              <h2 id="reference-title" className="text-xl font-bold sm:text-3xl">
                เทียบรุ่นและขนาดสินค้า
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-600">
                รหัสอ้างอิงจาก OneStockHome อาจมีรุ่นซ้ำกันระหว่างสองชุด ให้ร้านเช็กรุ่น ราคา
                และสต็อกก่อนสั่ง
              </p>
            </div>
            <div className="flex w-full flex-wrap gap-2 sm:w-auto">
              <select
                aria-label="เลือกหมวดสินค้า"
                value={group}
                onChange={(e) => change({ view: 'all', group: e.target.value, page: 1 })}
                className="h-11 min-w-0 max-w-full flex-1 rounded-lg border border-hairline bg-white px-2 text-sm font-medium sm:flex-auto"
              >
                <option value="">ทุกหมวด</option>
                {Object.entries(groups).map(([slug, label]) => (
                  <option key={slug} value={slug}>
                    {label}
                  </option>
                ))}
              </select>
              <select
                aria-label="ประเภทของรหัส"
                value={kind}
                onChange={(e) => change({ view: 'all', kind: e.target.value, page: 1 })}
                className="h-11 max-w-full rounded-lg border border-hairline bg-white px-2 text-sm font-medium"
              >
                <option value="">ทุกรหัส</option>
                <option value="P">สินค้าหลัก (P)</option>
                <option value="I">รุ่นและขนาด (I)</option>
              </select>
            </div>
          </div>
          {failed ? (
            <div role="alert" className="py-5">
              โหลดรายการไม่ได้{' '}
              <button
                className="font-semibold text-signal underline"
                onClick={() => setRetry(retry + 1)}
                type="button"
              >
                ลองใหม่
              </button>
            </div>
          ) : !result ? (
            <p role="status" className="py-6">
              กำลังค้นหารหัสสินค้า…
            </p>
          ) : !result.total ? (
            <div className="py-6">
              <p role="status" className="break-words">
                ไม่พบรหัสที่ตรงกับ &ldquo;{query}&rdquo; ลองเปลี่ยนคำค้นหรือเลือกทุกหมวด
              </p>
              <a
                href={lineMessageUrl('หาสินค้า ' + query)}
                className="btn btn-line mt-4"
                target="_blank"
                rel="noopener noreferrer"
              >
                ส่งให้ร้านช่วยหาทาง LINE
              </a>
            </div>
          ) : (
            <>
              <p className="my-3 text-sm text-stone-600" role="status">
                แสดง {count((current - 1) * referencePageSize + 1)}–
                {count((current - 1) * referencePageSize + result.rows.length)} จาก{' '}
                {count(result.total)} รหัส
              </p>
              <ul className="divide-y divide-hairline rounded-xl border border-hairline bg-white">
                {result.rows.map((row) => {
                  const title = row.name || 'รหัสอ้างอิงที่ยังระบุสินค้าไม่ได้'
                  const label = [
                    row.hint ? 'โปรดตรวจรุ่นก่อนเสนอราคา' : '',
                    row.name,
                    'รหัสเทียบ ' + row.code,
                  ]
                    .filter(Boolean)
                    .join(' · ')
                  return (
                    <li
                      key={row.code}
                      className="grid items-center gap-3 px-3 py-4 sm:grid-cols-[1fr_auto] sm:px-5"
                    >
                      <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                        {row.photo && (
                          <Image
                            src={'/images/manufacturers/' + row.photo + '.webp'}
                            alt={title}
                            width={80}
                            height={80}
                            unoptimized
                            className="h-16 w-16 shrink-0 object-contain sm:h-20 sm:w-20"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-stone-600">
                            <span className="font-mono font-semibold text-signal">{row.code}</span>
                            {groups[row.group]}
                          </div>
                          <h3 className="mt-1 break-words text-sm font-semibold leading-6 text-ink sm:text-base">
                            {title}
                          </h3>
                          {row.hint && row.name && (
                            <p className="mt-1 text-xs text-stone-600">
                              ข้อมูลจากรหัสอ้างอิง โปรดยืนยันชื่อและขนาด
                            </p>
                          )}
                          {row.inactive && (
                            <p className="mt-1 text-sm font-semibold text-amber-800">
                              ต้นทางระบุว่ายกเลิกแล้ว
                            </p>
                          )}
                        </div>
                      </div>
                      {row.name && (
                        <div className="flex gap-2 sm:items-center sm:gap-3 max-sm:[&>*]:flex-1">
                          {!row.inactive && <AddToQuote id={'ref/' + row.code} name={label} />}
                          <a
                            className="inline-flex min-h-10 items-center justify-center rounded-lg bg-line/10 px-2 text-sm font-semibold text-[#07652e] hover:bg-line/20"
                            aria-label={(row.inactive ? 'ถามรุ่นทดแทน ' : 'ถามราคา ') + label}
                            href={lineMessageUrl(
                              (row.inactive ? 'ช่วยหารุ่นทดแทน ' : 'ขอเช็กรุ่น ราคา และสต็อก ') +
                                label,
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {row.inactive ? 'หารุ่นทดแทน' : 'ถาม LINE'}
                          </a>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
              {pages > 1 && (
                <nav
                  aria-label="หน้ารายการอ้างอิง"
                  className="mt-5 flex flex-wrap items-center justify-center gap-2 text-sm"
                >
                  <button
                    type="button"
                    aria-label="หน้าก่อน"
                    disabled={current === 1}
                    onClick={() => navigate(current - 1)}
                    className="grid h-11 w-11 place-items-center rounded-lg border border-hairline bg-white disabled:opacity-40"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <form
                    className="flex items-center gap-2"
                    key={current}
                    onSubmit={(e) => {
                      e.preventDefault()
                      navigate(Number(new FormData(e.currentTarget).get('page')))
                    }}
                  >
                    <input
                      type="number"
                      inputMode="numeric"
                      required
                      min={1}
                      max={pages}
                      aria-label="ไปหน้าที่"
                      name="page"
                      defaultValue={current}
                      className="h-11 w-20 rounded-lg border border-hairline bg-white px-2 text-center tabular-nums"
                    />
                    <span>จาก {count(pages)}</span>
                    <button
                      type="submit"
                      className="h-11 rounded-lg bg-ink px-3 font-semibold text-white"
                    >
                      ไป
                    </button>
                  </form>
                  <button
                    type="button"
                    aria-label="หน้าถัดไป"
                    disabled={current === pages}
                    onClick={() => navigate(current + 1)}
                    className="grid h-11 w-11 place-items-center rounded-lg border border-hairline bg-white disabled:opacity-40"
                  >
                    <ChevronRight size={18} />
                  </button>
                </nav>
              )}
            </>
          )}
        </section>
      )}
    </div>
  )
}
