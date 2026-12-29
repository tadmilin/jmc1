import Image from 'next/image'
import Link from 'next/link'
import React from 'react'
import { ArrowUpRight } from 'lucide-react'

import { LineIcon } from '@/components/site/icons'
import { AddToQuote } from './QuoteList'
import { catalogPath, quoteMessage, type CatalogGroup, type CatalogItem } from '@/content/catalog'
import { lineMessageUrl } from '@/content/site'
import { itemImage } from '@/content/catalog/illustrations'

/** Catalogue item tile: the whole card links to the item page; the LINE pill asks for a price directly. */
export function ItemCard({ group, item }: { group: CatalogGroup; item: CatalogItem }) {
  const example = itemImage(item)
  return (
    <article className="group relative flex h-full flex-col rounded-2xl border border-hairline bg-white p-5 transition-[border-color,box-shadow,transform] duration-500 hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-[0_24px_50px_-28px_rgba(15,25,56,0.4)]">
      <div className="mb-4 flex h-44 flex-col items-center justify-center overflow-hidden rounded-xl bg-white">
        <Image
          src={example.src}
          width={260}
          height={168}
          unoptimized
          alt={example.alt}
          className="min-h-0 w-full flex-1 object-contain p-2 transition-transform duration-300 motion-safe:group-hover:scale-105"
        />
        {example.categoryOnly && (
          <span className="text-xs text-stone-600">{example.credit}</span>
        )}
      </div>
      <h3 className="text-[1.05rem] font-semibold leading-snug tracking-tight">
        <Link
          href={catalogPath(group, item)}
          prefetch={false}
          className="after:absolute after:inset-0 after:rounded-2xl"
        >
          {item.name}
        </Link>
      </h3>
      {item.spec && <p className="mt-1.5 text-sm text-stone-500">{item.spec}</p>}
      <p className="line-clamp-2 mt-3 text-[0.92rem] leading-6 text-stone-600">{item.desc}</p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-5">
        <span className="inline-flex items-center gap-1 text-sm font-medium text-signal">
          ดูรายละเอียด
          <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </span>
        <AddToQuote id={catalogPath(group, item)} name={item.name} />
        <a
          href={lineMessageUrl(quoteMessage(item))}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`ถามราคา ${item.name} ทาง LINE`}
          className="relative z-10 inline-flex items-center gap-1.5 rounded-full bg-line/10 px-3 min-h-10 py-2 text-sm font-semibold text-[#07652e] transition-colors hover:bg-line/20"
        >
          <LineIcon className="h-4 w-4 text-line" letterColor="#fff" />
          ถามราคา
        </a>
      </div>
    </article>
  )
}
