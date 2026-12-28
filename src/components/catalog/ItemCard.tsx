import Image from 'next/image'
import Link from 'next/link'
import React from 'react'
import { ArrowUpRight } from 'lucide-react'

import { LineIcon } from '@/components/site/icons'
import { AddToQuote } from './QuoteList'
import { catalogPath, quoteMessage, type CatalogGroup, type CatalogItem } from '@/content/catalog'
import { lineMessageUrl } from '@/content/site'
import models from '@/content/catalog/manufacturers.json'
import { modelPhoto } from '@/content/catalog/producer-search'

/** Catalogue item tile: the whole card links to the item page; the LINE pill asks for a price directly. */
export function ItemCard({ group, item }: { group: CatalogGroup; item: CatalogItem }) {
  const example = models.find((model) => model.item === item.slug)
  return (
    <article className="group relative flex h-full flex-col rounded-2xl border border-hairline bg-white p-5 transition-[border-color,box-shadow,transform] duration-500 hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-[0_24px_50px_-28px_rgba(15,25,56,0.4)]">
      {example && (
        <Image
          src={modelPhoto(example)}
          width={220}
          height={148}
          unoptimized
          alt={example.name}
          className="mb-4 h-36 w-full object-contain"
        />
      )}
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
