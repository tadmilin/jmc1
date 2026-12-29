'use client'

import { ChevronDown } from 'lucide-react'
import { Fragment, useEffect, useId, useState, type ReactNode } from 'react'
import { departments } from '@/content/catalog/departments'
import { cn } from '@/utilities/ui'

export function DepartmentBrowser({
  sections,
}: {
  sections: { icon: ReactNode; panel: ReactNode }[]
}) {
  const id = useId()
  const [open, setOpen] = useState<number | null>(null)
  const [desktop, setDesktop] = useState(false)
  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)')
    const sync = () => setDesktop(media.matches)
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])
  return (
    <div className="grid gap-2 lg:grid-cols-[1fr_1fr_1.85fr]">
      {departments.map(({ name, hint }, i) => {
        const selected = (open ?? (desktop ? 0 : null)) === i
        const panel = id + '-' + i
        return (
          <Fragment key={name}>
            <button
              type="button"
              aria-controls={panel}
              aria-expanded={selected}
              onClick={() => setOpen(selected && !desktop ? null : i)}
              className={cn(
                'flex min-h-20 items-center gap-3 rounded-xl border border-hairline bg-white p-2 text-left hover:border-signal focus-visible:ring-2 focus-visible:ring-signal',
                selected && 'border-signal bg-orange-50',
              )}
            >
              {sections[i]!.icon}
              <span className="flex-1">
                <span className="block font-bold leading-snug">{name}</span>
                <span className="mt-1 block text-xs leading-relaxed text-stone-600 sm:text-sm">
                  {hint}
                </span>
              </span>
              <ChevronDown
                aria-hidden
                size={17}
                className={cn('shrink-0 text-signal lg:-rotate-90', selected && 'rotate-180')}
              />
            </button>
            <div
              id={panel}
              hidden={!selected}
              className="rounded-xl border border-hairline bg-white p-4 lg:relative lg:col-start-3 lg:row-span-6 lg:row-start-1 lg:p-0"
            >
              <div className="lg:absolute lg:inset-0 lg:overflow-y-auto lg:p-5">
                <p className="mb-4 hidden text-xl font-bold lg:block">{name}</p>
                {sections[i]!.panel}
              </div>
            </div>
          </Fragment>
        )
      })}
    </div>
  )
}
