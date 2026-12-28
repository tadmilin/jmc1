'use client'

import Image from 'next/image'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import React, { useCallback, useEffect, useRef, useState } from 'react'

import { LineIcon } from '@/components/site/icons'
import { Reveal } from '@/components/site/Reveal'
import type { Promo } from '@/content/promos'
import { lineMessageUrl, site } from '@/content/site'

/**
 * Full-bleed row of square promo posters: 1 per view on phones, 2 on tablets, 3 on desktop.
 * A single scroll position drives the visible range, arrows, and swipe gestures.
 */
export function PromoBanner({ items }: { items: Promo[] }) {
  const track = useRef<HTMLUListElement>(null)
  const [active, setActive] = useState(0)
  const [visible, setVisible] = useState(1)

  const update = useCallback(() => {
    const el = track.current
    if (!el) return
    const step = el.querySelectorAll('li')[1]?.offsetLeft
    if (!step) return
    const count = Math.max(1, Math.round(el.clientWidth / step))
    setVisible(count)
    setActive(Math.max(0, Math.min(items.length - count, Math.round(el.scrollLeft / step))))
  }, [items.length])

  useEffect(() => {
    const el = track.current
    if (!el?.firstElementChild) return
    const observer = new ResizeObserver(update)
    observer.observe(el)
    observer.observe(el.firstElementChild)
    return () => observer.disconnect()
  }, [update])

  const goTo = (i: number) => {
    const el = track.current
    const card = el?.querySelectorAll('li')[i]
    if (el && card) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      el.scrollTo({ left: card.offsetLeft, behavior: reduced ? 'instant' : 'smooth' })
    }
  }

  if (items.length === 0) return null

  return (
    <section aria-labelledby="promos-title" className="bg-shop text-white">
      <div className="container-x">
        <Reveal className="flex flex-col justify-between gap-5 py-8 sm:flex-row sm:items-end sm:py-10">
          <div>
            <p className="eyebrow text-shop-sky">Ready to ship</p>
            <h2
              id="promos-title"
              className="mt-2 text-[clamp(1.9rem,4.2vw,3.25rem)] font-bold leading-tight tracking-[-0.03em]"
            >
              สินค้าพร้อมส่ง <span className="inline-block text-shop-sky">ทักแชทสั่งได้เลย</span>
            </h2>
          </div>
          <a
            href={site.line.addUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-line w-full sm:w-auto"
          >
            <LineIcon className="h-6 w-6 text-white" />
            แอดไลน์ {site.line.id}
          </a>
        </Reveal>
      </div>

      <ul
        ref={track}
        onScroll={update}
        className="no-scrollbar relative flex snap-x snap-mandatory gap-0.5 overflow-x-auto"
      >
        {items.map((p) => (
          <li key={p.src} className="w-full shrink-0 snap-start sm:w-[calc((100%-2px)/2)] lg:w-[calc((100%-4px)/3)]">
            <a
              href={lineMessageUrl(p.lineText)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${p.title} — ทักแชท LINE`}
              className="group relative block aspect-square overflow-hidden bg-black/20 focus-visible:outline-offset-[-4px]"
            >
              <Image
                src={p.src}
                alt={p.alt}
                fill
                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                className="object-contain transition-[filter] duration-500 group-hover:brightness-[1.04]"
              />
            </a>
          </li>
        ))}
      </ul>

      {items.length > visible && (
        <div className="container-x flex items-center justify-center gap-5 py-4">
          <button
            type="button"
            onClick={() => goTo(Math.max(0, active - visible))}
            disabled={active === 0}
            aria-label="ดูสินค้าพร้อมส่งชุดก่อนหน้า"
            className="grid h-11 w-11 place-items-center rounded-full border border-white/50 hover:bg-white/15 disabled:opacity-35"
          >
            <ArrowLeft size={20} />
          </button>
          <span className="min-w-24 text-center font-mono text-sm" aria-live="polite">
            {active + 1}{visible > 1 && `–${active + visible}`} / {items.length}
          </span>
          <button
            type="button"
            onClick={() => goTo(Math.min(items.length - visible, active + visible))}
            disabled={active + visible >= items.length}
            aria-label="ดูสินค้าพร้อมส่งชุดถัดไป"
            className="grid h-11 w-11 place-items-center rounded-full border border-white/50 hover:bg-white/15 disabled:opacity-35"
          >
            <ArrowRight size={20} />
          </button>
        </div>
      )}
    </section>
  )
}
