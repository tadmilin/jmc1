import Link from 'next/link'
import Image from 'next/image'
import { steelExample } from '@/content/catalog/steel-example'
import { ArrowUpRight, PackageOpen } from 'lucide-react'
import { cn } from '@/utilities/ui'
import type { Product } from '@/payload-types'
import { Media } from '@/components/Media'
import { AddToQuote } from '@/components/catalog/QuoteList'

export type ProductCardData = Pick<
  Product,
  | 'id'
  | 'title'
  | 'slug'
  | 'sku'
  | 'price'
  | 'salePrice'
  | 'shortDescription'
  | 'images'
  | 'categories'
  | 'stock'
  | 'status'
  | 'variants'
>

export function ProductCard({
  product,
  className,
  colorTheme = 'light',
}: {
  product: ProductCardData
  className?: string
  colorTheme?: string
}) {
  const image = product.images?.[0]?.image
  const sample = steelExample(product.title)
  const variants = product.variants?.filter((v) => v.variantStatus !== 'inactive') ?? []
  const id = '/products/' + encodeURIComponent(product.slug || product.id)
  const dark = colorTheme === 'dark'
  return (
    <article
      className={cn(
        'group relative flex h-full min-w-0 flex-col rounded-2xl border transition-shadow hover:shadow-lg',
        dark ? 'border-white/15 bg-ink text-white' : 'border-hairline bg-white text-ink',
        className,
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-t-2xl bg-white">
        {image && typeof image === 'object' ? (
          <Media
            resource={image}
            fill
            htmlElement={null}
            imgClassName="object-contain p-2 transition-transform group-hover:scale-105"
            size="(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw"
          />
        ) : sample ? (
          <>
            <Image
              src={sample}
              alt={'ภาพตัวอย่างรูปทรง ' + product.title}
              fill
              unoptimized
              className="object-contain p-3 pb-7"
            />
            <span className="absolute inset-x-0 bottom-1.5 text-center text-xs text-stone-600">
              ภาพตัวอย่างรูปทรง
            </span>
          </>
        ) : (
          <div className="grid h-full place-items-center bg-concrete text-stone-500">
            <PackageOpen aria-hidden="true" size={34} />
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
        <h3 className="break-words text-sm font-semibold leading-snug sm:text-base">
          <Link
            href={id}
            prefetch={false}
            className="after:absolute after:inset-0 after:rounded-2xl hover:underline"
          >
            {product.title}
          </Link>
        </h3>
        {product.sku && <p className="break-all font-mono text-xs opacity-75">{product.sku}</p>}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
          <span
            className={cn(
              'inline-flex items-center gap-1 text-sm font-medium',
              !dark && 'text-signal',
            )}
          >
            {variants.length ? `ดู ${variants.length} ตัวเลือก` : 'ดูรายละเอียด'}{' '}
            <ArrowUpRight size={15} />
          </span>
          {!variants.length && (
            <AddToQuote id={id} name={[product.title, product.sku].filter(Boolean).join(' · ')} />
          )}
        </div>
      </div>
    </article>
  )
}
