import React from 'react'
import { Truck } from 'lucide-react'

import type { CatalogIcon } from '@/content/catalog'

import { GroupIcon } from './GroupIcon'

/**
 * The visual on catalogue heroes when there is no real photo: a spec plate in the "site-ready" style —
 * group icon, name, sizes and how it is delivered. Sits on the navy hero.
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
    <div className="relative overflow-hidden rounded-[2rem] bg-white/[0.03] p-6 ring-1 ring-inset ring-white/10 sm:p-8">
      <div aria-hidden="true" className="grid-lines absolute inset-0 opacity-70" />
      <div className="relative flex items-center justify-between">
        <span className="eyebrow text-stone-500">JMC · Catalog</span>
        {code && <span className="eyebrow text-stone-500">{code}</span>}
      </div>

      <div className="relative flex aspect-[16/9] items-center justify-center">
        <div aria-hidden="true" className="absolute h-40 w-40 rounded-full bg-signal/25 blur-3xl" />
        <div className="relative flex h-28 w-28 items-center justify-center rounded-[1.75rem] bg-ink-600 shadow-[0_30px_60px_-30px_rgba(42,84,223,0.7)] ring-1 ring-inset ring-white/10 sm:h-32 sm:w-32">
          <GroupIcon
            icon={icon}
            className="h-14 w-14 text-signal-300 sm:h-16 sm:w-16"
            strokeWidth={1.4}
          />
        </div>
      </div>

      <div className="relative border-t border-white/10 pt-6">
        <p className="text-lg font-semibold leading-snug text-paper">{title}</p>
        {chips && chips.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2">
            {chips.map((c) => (
              <li
                key={c}
                className="rounded-full bg-white/[0.06] px-3 py-1 text-sm text-stone-300 ring-1 ring-inset ring-white/10"
              >
                {c}
              </li>
            ))}
          </ul>
        )}
        {note && (
          <p className="mt-5 flex items-start gap-2 text-sm leading-6 text-stone-400">
            <Truck className="mt-0.5 h-4 w-4 shrink-0 text-signal-300" />
            {note}
          </p>
        )}
      </div>
    </div>
  )
}
