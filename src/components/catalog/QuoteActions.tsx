import React from 'react'
import { Phone } from 'lucide-react'

import { LineIcon } from '@/components/site/icons'
import { lineMessageUrl, site } from '@/content/site'
import { cn } from '@/utilities/ui'

/**
 * The two actions every catalogue page ends in: a LINE chat with the item prefilled, or a phone call.
 * `tone="dark"` sits on the navy hero, `tone="light"` on paper/white surfaces.
 */
export function QuoteActions({
  message,
  label = 'ถามราคาทาง LINE',
  tone = 'dark',
  size = 'lg',
  className,
}: {
  message: string
  label?: string
  tone?: 'dark' | 'light'
  size?: 'lg' | 'md'
  className?: string
}) {
  return (
    <div className={cn('flex flex-col gap-3 sm:flex-row sm:flex-wrap', className)}>
      <a
        href={lineMessageUrl(message)}
        target="_blank"
        rel="noopener noreferrer"
        className={cn('btn btn-line', size === 'lg' && 'btn-lg')}
      >
        <LineIcon className="h-6 w-6 text-white" />
        {label}
      </a>
      <a
        href={site.phone.href}
        className={cn(
          'btn',
          size === 'lg' && 'btn-lg',
          tone === 'dark' ? 'btn-ghost-light' : 'btn-ghost bg-white',
        )}
      >
        <Phone className="h-5 w-5" />
        <span className="font-mono">{site.phone.display}</span>
      </a>
    </div>
  )
}
