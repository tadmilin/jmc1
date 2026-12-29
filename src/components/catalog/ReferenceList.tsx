'use client'

import Image from 'next/image'
import { ArrowUpRight, ChevronLeft, ChevronRight, ImageOff } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'

import {
  additionalGroups,
  referencePageSize,
  type Reference,
  type ReferencePage,
} from '@/content/catalog/reference'
import { departments } from '@/content/catalog/departments'
import { modelPhoto } from '@/content/catalog/producer-search'
import { lineMessageUrl } from '@/content/site'
import { AddToQuote } from './QuoteList'

export type Filters = { group: string; kind: string; page: number; view: string }
export type GroupLabels = Record<string, string>

function count(n: number) {
  return n.toLocaleString('th-TH')
}

function ReferencePicture({ row, category }: { row: Reference; category: string }) {
  const [failed, setFailed] = useState(false)
  const photo = !failed && row.photo && modelPhoto({ photo: row.photo })
  if (photo) {
    return (
      <figure className="relative flex h-52 items-end justify-center bg-white">
        <Image
          src={photo}
          alt={row.name}
          fill
          unoptimized
          className="object-contain p-3 pb-8"
          onError={() => setFailed(true)}
        />
        <figcaption className="relative pb-2 text-xs text-stone-600">ภาพผู้ผลิต</figcaption>
      </figure>
    )
  }

  return (
    <div className="flex items-center gap-3 bg-paper px-4 py-3">
      <ImageOff aria-hidden className="h-5 w-5 shrink-0 text-stone-500" />
      <div className="min-w-0">
        <p className="text-sm font-medium">{category}</p>
        <p className="mt-0.5 text-sm leading-5 text-stone-600">ยังไม่มีภาพยืนยันรุ่น</p>
      </div>
    </div>
  )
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
            {group || kind ? 'รายการที่กรอง' : 'สินค้าทั้งหมด'}{' '}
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
                เลือกรุ่นและขนาดที่ต้องการ แล้วสอบถามราคาและสต็อกกับร้าน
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
                {departments.map((dept) => (
                  <optgroup key={dept.name} label={dept.name}>
                    {dept.groups.map((slug) => (
                      <option key={slug} value={slug}>
                        {groups[slug]}
                      </option>
                    ))}
                  </optgroup>
                ))}
                <optgroup label="หมวดเพิ่มเติม">
                  {Object.entries(additionalGroups).map(([slug, label]) => (
                    <option key={slug} value={slug}>
                      {label}
                    </option>
                  ))}
                </optgroup>
              </select>
              <select
                aria-label="ประเภทรายการ"
                value={kind}
                onChange={(e) => change({ view: 'all', kind: e.target.value, page: 1 })}
                className="h-11 max-w-full rounded-lg border border-hairline bg-white px-2 text-sm font-medium"
              >
                <option value="">ทุกรายการ</option>
                <option value="product">สินค้าหลัก</option>
                <option value="variant">รุ่นและขนาด</option>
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
              กำลังค้นหาสินค้า…
            </p>
          ) : !result.total ? (
            <div className="py-6">
              <p role="status" className="break-words">
                ไม่พบสินค้าที่ตรงกับ &ldquo;{query}&rdquo; ลองเปลี่ยนคำค้นหรือเลือกทุกหมวด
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
                {count(result.total)} รายการ
              </p>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 xl:gap-5">
                {result.rows.map((row) => {
                  const title = row.name || 'รอตรวจสอบชื่อสินค้า'
                  const label = [row.hint ? 'โปรดตรวจรุ่นก่อนเสนอราคา' : '', row.name]
                    .filter(Boolean)
                    .join(' · ')
                  return (
                    <li
                      key={row.id}
                      className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-hairline bg-white shadow-sm transition only:col-span-full only:w-full only:max-w-xl hover:border-signal hover:shadow-md"
                    >
                      <ReferencePicture row={row} category={groups[row.group]!} />
                      <div className="flex-1 border-t border-hairline p-4">
                        <div className="min-w-0">
                          {row.photo && (
                            <p className="text-sm text-stone-600">{groups[row.group]}</p>
                          )}
                          <h3 className="mt-2 break-words text-base font-semibold leading-7 text-ink">
                            {title}
                          </h3>
                          {row.source && row.sku && (
                            <>
                              <p className="mt-1 break-words text-sm text-stone-600">
                                {/^[0-9]{13}$/.test(row.sku) ? 'บาร์โค้ด' : 'รหัสผู้ผลิต'}{' '}
                                <span className="font-mono">{row.sku}</span>
                              </p>
                              <a
                                href={row.source}
                                className="mt-2 inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-signal underline underline-offset-4"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`ดูรุ่น ${row.sku} ที่เว็บไซต์ผู้ผลิต (เปิดแท็บใหม่)`}
                              >
                                ดูรุ่นที่เว็บไซต์ผู้ผลิต <ArrowUpRight size={16} aria-hidden />
                              </a>
                            </>
                          )}
                          {row.hint && row.name && (
                            <p className="mt-2 text-sm leading-6 text-stone-600">
                              โปรดยืนยันชื่อรุ่นและขนาดกับร้าน
                            </p>
                          )}
                          {row.inactive && (
                            <p className="mt-1 text-sm font-semibold text-amber-800">
                              สอบถามรุ่นทดแทนกับร้าน
                            </p>
                          )}
                        </div>
                      </div>
                      {row.name && (
                        <div className="flex flex-wrap items-center gap-2 px-4 pb-4 [&>*]:flex-auto">
                          {!row.inactive && <AddToQuote id={'item/' + row.id} name={label} />}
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
                  aria-label="หน้ารายการสินค้า"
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
