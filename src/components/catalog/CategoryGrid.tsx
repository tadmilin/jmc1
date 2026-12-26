import { ArrowRight, ArrowUpRight } from 'lucide-react'
import Link from 'next/link'
import { catalog, catalogItemCount, catalogPath, type CatalogIcon } from '@/content/catalog'
import { cn } from '@/utilities/ui'

// Each position in the 4×4 image sheet is fixed, independent of the catalogue order.
const cell: Record<CatalogIcon, number> = {
  cement: 0,
  brick: 1,
  mountain: 2,
  steel: 3,
  pile: 4,
  roof: 5,
  wall: 6,
  door: 7,
  tile: 8,
  paint: 9,
  pipe: 10,
  bath: 11,
  plug: 12,
  tool: 13,
  equipment: 14,
  chemicals: 15,
}

export function CategoryImage({ icon, className }: { icon: CatalogIcon; className?: string }) {
  const index = cell[icon]
  return (
    <span
      aria-hidden="true"
      className={cn(
        "block aspect-square shrink-0 bg-[url('/images/catalog/categories.webp')] bg-[length:400%_400%] bg-no-repeat mix-blend-multiply",
        className,
      )}
      style={{
        backgroundPosition: `${((index % 4) / 3) * 100}% ${(Math.floor(index / 4) / 3) * 100}%`,
      }}
    />
  )
}

export function CategoryGrid({ home = false }: { home?: boolean }) {
  return (
    <section aria-labelledby="material-groups" className="bg-paper">
      <div className="container-x py-9 sm:py-12">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <h2 id="material-groups" className="text-2xl font-bold tracking-tight sm:text-3xl">
            เลือกตามหมวดสินค้า
          </h2>
          {home ? (
            <Link
              href="/catalog"
              className="flex items-center gap-2 py-1 text-sm font-semibold text-signal hover:underline"
            >
              ดูทั้งหมด {catalogItemCount()} รายการ <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <span className="text-sm text-stone-600">
              {catalog.length} หมวด · {catalogItemCount()} รายการ
            </span>
          )}
        </div>
        <ul
          className={cn(
            'grid gap-2 sm:gap-3',
            home ? 'grid-cols-4 lg:grid-cols-8' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4',
          )}
        >
          {catalog.map((g) => (
            <li key={g.slug}>
              <Link
                href={catalogPath(g)}
                prefetch={false}
                className={cn(
                  'group relative flex h-full items-center rounded-xl border border-hairline bg-white transition-colors hover:border-signal focus-visible:border-signal',
                  home
                    ? 'flex-col gap-2 px-1 py-3 text-center sm:py-4'
                    : 'flex-col gap-3 p-4 text-center xl:flex-row xl:text-left',
                )}
              >
                <CategoryImage
                  icon={g.icon}
                  className={cn(
                    'transition-transform duration-300 motion-safe:group-hover:-translate-y-1',
                    home ? 'w-full max-w-[5.25rem]' : 'w-[5.75rem]',
                  )}
                />
                <div className="min-w-0">
                  <h3
                    className={cn(
                      'font-semibold leading-snug group-hover:text-signal',
                      home ? 'text-[0.78rem] sm:text-[0.95rem]' : 'text-base',
                    )}
                  >
                    {home ? g.short : g.name}
                  </h3>
                  {!home && (
                    <p className="mt-1 text-sm text-stone-600">{catalogItemCount(g)} รายการ</p>
                  )}
                </div>
                {!home && (
                  <ArrowUpRight className="absolute right-3 top-3 h-4 w-4 text-signal xl:hidden" />
                )}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
