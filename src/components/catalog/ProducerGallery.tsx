'use client'

import Image from 'next/image'
import { ArrowUpRight, ChevronDown } from 'lucide-react'
import { useMemo, useState } from 'react'

import { findModels, modelPhoto, type ProducerModel } from '@/content/catalog/producer-search'
import { lineMessageUrl } from '@/content/site'
import { AddToQuote } from './QuoteList'

function ModelCard({ model, query }: { model: ProducerModel; query: string }) {
  const { brand, name, kind, code, litres, source } = model
  const capacity = litres?.find((n) =>
    query
      .replaceAll(',', '')
      .split(/\s+/)
      .some((w) => w === String(n) || w === n + 'ลิตร'),
  )
  const [size, setSize] = useState(String(capacity ?? ''))
  const label = [brand, name, kind, code, size && size + ' ลิตร'].filter(Boolean).join(' ')
  return (
    <li className="flex min-w-0 flex-col rounded-xl border border-hairline bg-white p-3 sm:p-4">
      <a
        href={source}
        target="_blank"
        rel="noopener noreferrer"
        className="group block break-words focus-visible:outline-signal"
      >
        <div className="relative h-32 sm:h-44">
          <Image
            src={modelPhoto(model)}
            alt={name}
            fill
            unoptimized
            className="object-contain p-1"
          />
        </div>
        <div className="mt-3 flex items-center justify-between gap-1 border-t border-hairline pt-3 text-sm font-bold text-signal">
          {brand}
          {brand === 'Bosch' && ' · UK'}
          <ArrowUpRight size={16} className="shrink-0" aria-hidden />
        </div>
        <h3 className="mt-1 text-sm font-semibold leading-snug text-ink group-hover:underline sm:text-base">
          {name}
        </h3>
        {kind && <p className="mt-1 text-sm text-stone-600">{kind}</p>}
        {code && <p className="mt-1 break-all font-mono text-xs text-stone-600">{code}</p>}
        <span className="sr-only">ดูข้อมูลผู้ผลิตในแท็บใหม่</span>
      </a>
      <div className="mt-auto pt-3">
        {litres && (
          <select
            aria-label={'ความจุ ' + name}
            value={size}
            className="mb-2 h-10 w-full rounded-lg border border-hairline bg-white px-1 text-sm"
            onChange={(event) => setSize(event.target.value)}
          >
            <option value="">เลือกความจุ</option>
            {litres.map((n) => (
              <option key={n} value={n}>
                {n.toLocaleString('th-TH')} ลิตร
              </option>
            ))}
          </select>
        )}
        <div className="flex flex-wrap items-center gap-2 [&>button]:w-full sm:[&>button]:w-auto">
          <AddToQuote id={model.photo + ':' + label} name={label} />
          <a
            className="inline-flex min-h-10 flex-1 items-center justify-center rounded-lg bg-line/10 px-2 text-sm font-semibold text-[#07652e] hover:bg-line/20"
            aria-label={'เช็กของทาง LINE ' + label}
            href={lineMessageUrl('ขอเช็กสต็อกและราคา ' + label)}
            target="_blank"
            rel="noopener noreferrer"
          >
            ถาม LINE
          </a>
        </div>
      </div>
    </li>
  )
}

export function ProducerGallery({ models, query }: { models: ProducerModel[]; query?: string }) {
  const [brand, setBrand] = useState('')
  const [term, setTerm] = useState('')
  const [limit, setLimit] = useState(8)
  const brands = useMemo(() => Array.from(new Set(models.map((m) => m.brand))).sort(), [models])
  const matches = useMemo(() => {
    const selected = brand ? models.filter((m) => m.brand === brand) : models
    return term ? findModels(selected, term) : selected
  }, [brand, term, models])

  if (!models.length) return null
  return (
    <section aria-labelledby="models-title" className="bg-paper py-8 sm:py-12">
      <div className="container-x">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-ink pb-4">
          <div>
            <h2 id="models-title" className="text-xl font-bold text-ink sm:text-3xl">
              รุ่นจากผู้ผลิต{' '}
              <span className="text-signal" role="status">
                {matches.length.toLocaleString('th-TH')} รายการ
              </span>
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              แตะรูปเพื่อดูต้นฉบับ ภาพแต่ละขนาดอาจใช้ร่วมกัน เช็กรุ่นและสต็อกกับร้านก่อนสั่ง
            </p>
          </div>
          <div className="flex max-w-full flex-wrap gap-2">
            {query === undefined && models.length > 8 && (
              <input
                type="search"
                placeholder="ค้นหารุ่น รหัส หรือขนาด"
                aria-label="ค้นหารุ่นในหมวดนี้"
                className="h-11 min-w-0 flex-1 rounded-lg border border-hairline bg-white px-3 sm:min-w-56"
                value={term}
                onChange={(event) => {
                  setTerm(event.target.value)
                  setLimit(8)
                }}
              />
            )}
            {brands.length > 1 && (
              <select
                aria-label="กรองตามผู้ผลิต"
                className="h-11 rounded-lg border border-ink bg-white px-3 font-medium"
                value={brand}
                onChange={(event) => {
                  setBrand(event.target.value)
                  setLimit(8)
                }}
              >
                <option value="">ทุกแบรนด์</option>
                {brands.map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </select>
            )}
          </div>
        </div>
        {matches.length === 0 && (
          <p className="mt-5">ไม่พบรุ่นที่ตรงกัน ลองเปลี่ยนคำค้นหรือยี่ห้อ</p>
        )}
        <ul className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
          {matches.slice(0, limit).map((model) => (
            <ModelCard
              key={[model.source, model.name, model.kind, model.code, term].join('|')}
              model={model}
              query={query ?? term}
            />
          ))}
        </ul>
        {matches.length > limit && (
          <button
            className="btn btn-outline mx-auto mt-6 flex w-fit items-center gap-2 border border-ink"
            type="button"
            onClick={() => setLimit(limit + 16)}
          >
            ดูเพิ่มอีก {Math.min(matches.length - limit, 16)} รายการ <ChevronDown size={17} />
          </button>
        )}
      </div>
    </section>
  )
}
