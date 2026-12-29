import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { catalog, catalogItemCount, catalogPath, type CatalogIcon } from '@/content/catalog'
import { cementBrands, departments } from '@/content/catalog/departments'
import { additionalGroups } from '@/content/catalog/reference'
import { DepartmentBrowser } from './DepartmentBrowser'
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

export function CementBrands() {
  return (
    <nav
      aria-label="เลือกปูนตามยี่ห้อ"
      className="mb-5 rounded-2xl bg-ink p-3 text-white sm:flex sm:items-center sm:gap-3 sm:p-4"
    >
      <h3 className="mb-3 flex items-center gap-2 font-bold sm:mb-0 sm:max-w-28 lg:max-w-none">
        <span aria-hidden className="h-5 w-1 rounded bg-signal" />
        ปูนและงานฉาบ
      </h3>
      <ul className="grid flex-1 grid-cols-3 gap-2 sm:grid-cols-5">
        {cementBrands.map(({ name, work, query }) => (
          <li key={name}>
            <Link
              prefetch={false}
              href={`/catalog?view=all&q=${encodeURIComponent(query)}#catalog-results`}
              className="block h-full rounded-lg bg-white/10 px-1 py-2 text-center ring-1 ring-inset ring-white/15 hover:bg-white/20 focus-visible:ring-signal"
            >
              <span className="block font-bold">{name}</span>
              <span className="block text-xs leading-5 text-stone-200 sm:text-sm">{work}</span>
            </Link>
          </li>
        ))}
        <li className="sm:hidden">
          <Link
            href="/catalog/cement"
            className="grid h-full place-items-center rounded-lg bg-white font-semibold text-ink"
          >
            ดูปูนทั้งหมด
          </Link>
        </li>
      </ul>
    </nav>
  )
}

function Departments() {
  const sections = departments.map(({ groups }) => {
    const entries = groups.map((slug) => catalog.find((g) => g.slug === slug)!)
    return {
      icon: <CategoryImage icon={entries[0]!.icon} className="w-14 lg:w-12 xl:w-14" />,
      panel: (
        <div className={cn('grid gap-x-5 gap-y-4', entries.length > 1 && 'sm:grid-cols-2')}>
          {entries.map((g) => (
            <div key={g.slug}>
              <Link
                prefetch={false}
                href={catalogPath(g)}
                className="flex min-h-10 items-center justify-between gap-1 border-b border-hairline pb-2 font-bold text-signal hover:underline"
              >
                {g.short} <ArrowRight aria-hidden size={16} className="shrink-0" />
              </Link>
              {g.subgroups.map((s) => (
                <Link
                  key={s.slug}
                  href={catalogPath(g) + '#' + s.slug}
                  prefetch={false}
                  className="flex min-h-10 items-center py-2 text-sm leading-relaxed hover:text-signal hover:underline"
                >
                  {s.name}
                </Link>
              ))}
            </div>
          ))}
        </div>
      ),
    }
  })
  return (
    <>
      <CementBrands />
      <DepartmentBrowser sections={sections} />
      <details className="mt-3 rounded-xl border border-hairline bg-white px-4">
        <summary className="cursor-pointer py-3 font-semibold hover:text-signal">
          หมวดเพิ่มเติม · ของใช้ในบ้าน สวน และอื่น ๆ
        </summary>
        <div className="grid gap-2 pb-4 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(additionalGroups).map(([slug, label]) => (
            <Link
              key={slug}
              href={`/catalog?view=all&group=${slug}#catalog-results`}
              prefetch={false}
              className="flex min-h-11 items-center justify-between rounded-lg bg-concrete px-3 text-sm font-medium hover:text-signal"
            >
              {label} <ArrowRight aria-hidden size={16} />
            </Link>
          ))}
        </div>
      </details>
    </>
  )
}

export function DepartmentMenu() {
  return (
    <section aria-label="หมวดสินค้าทั้งหมด">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-bold sm:text-lg">{departments.length} หมวดหลัก</h2>
        <Link
          href="/catalog"
          className="flex items-center gap-1 text-sm font-semibold text-signal hover:underline"
        >
          ดูทั้งหมด {catalogItemCount()} รายการ <ArrowRight size={16} />
        </Link>
      </div>
      <Departments />
    </section>
  )
}

export function CategoryGrid({ home = false }: { home?: boolean }) {
  return (
    <section aria-labelledby="material-groups" className="bg-paper">
      <div className={cn('container-x', home ? 'py-9 sm:py-12' : 'pt-6')}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2
            id="material-groups"
            className="scroll-mt-36 text-xl font-bold tracking-tight sm:text-2xl"
          >
            เลือกตามหมวดสินค้า
          </h2>
          <Link
            href={home ? '/catalog' : '#catalog-results'}
            className="flex min-h-10 items-center gap-1 text-sm font-semibold text-signal hover:underline"
          >
            {home ? `ดูทั้งหมด ${catalogItemCount()} รายการ` : 'ดูรูปตามรุ่น'}{' '}
            <ArrowRight size={16} />
          </Link>
        </div>
        <Departments />
      </div>
    </section>
  )
}
