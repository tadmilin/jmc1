import Image from 'next/image'
import React from 'react'

import { brands } from '@/content/brands'
import { cn } from '@/utilities/ui'

const aliases: Record<string, string> = {
  mitsubishi: 'mitsubishi electric',
}

function logoFor(name: string): string | undefined {
  const key = name.toLowerCase()
  const target = aliases[key] ?? key
  return brands.find((b) => b.name.toLowerCase() === target)?.logo
}

/** Makes the shop can order, as logo tiles when public/brands has the logo, else text chips. */
export function BrandChips({ names, className }: { names: string[]; className?: string }) {
  return (
    <ul className={cn('flex flex-wrap gap-2', className)}>
      {names.map((name) => {
        const logo = logoFor(name)
        return (
          <li
            key={name}
            className="flex h-10 items-center rounded-xl border border-hairline bg-white px-3 text-[0.9rem] font-semibold text-ink"
          >
            {logo ? (
              <Image
                src={logo}
                alt={name}
                width={88}
                height={28}
                className="h-6 w-auto max-w-[5.5rem] object-contain"
              />
            ) : (
              name
            )}
          </li>
        )
      })}
    </ul>
  )
}
