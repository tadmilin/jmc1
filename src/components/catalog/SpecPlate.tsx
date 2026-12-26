import React from 'react'
import { Truck } from 'lucide-react'

import type { CatalogIcon } from '@/content/catalog'

import { CategoryImage } from './CategoryGrid'

/**
 * The visual on catalogue heroes when there is no real photo: a spec plate in the "site-ready" style —
 * category illustration, name, sizes and how it is delivered. Sits on the navy hero.
 */
export function SpecPlate({
  icon,
  title,
  chips,
  code,
  note,
}: {
  icon: CatalogIcon
  title: string
  chips?: string[]
  /** Short English/number label for the corner, e.g. "No. 041". */
  code?: string
  note?: string
}) {
  return (
    <div className="relative overflow-hidden rounded-[2rem] bg-white text-ink p-6 ring-1 ring-inset ring-white/10 sm:p-8">
      <div className="relative flex items-center justify-between">
        <span className="kicker text-stone-600">ภาพประกอบหมวดสินค้า</span>
        {code && <span className="eyebrow text-stone-500">{code}</span>}
      </div>

      <CategoryImage icon={icon} className="mx-auto my-4 w-[min(55%,12rem)]" />

      <div className="relative border-t border-hairline pt-5">
        <p className="text-lg font-semibold leading-snug text-ink">{title}</p>
        {chips && chips.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2">
            {chips.map((c) => (
              <li key={c} className="rounded-full bg-concrete px-3 py-1 text-sm text-ink">
                {c}
              </li>
            ))}
          </ul>
        )}
        {note && (
          <p className="mt-5 flex items-start gap-2 text-sm leading-6 text-stone-600">
            <Truck className="mt-0.5 h-4 w-4 shrink-0 text-signal" />
            {note}
          </p>
        )}
      </div>
    </div>
  )
}
