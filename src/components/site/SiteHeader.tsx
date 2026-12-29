'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import React, { useRef } from 'react'
import {
  ArrowRight,
  BookOpen,
  Box,
  Calculator,
  ChevronDown,
  Headphones,
  LayoutGrid,
  Menu,
  PackageSearch,
  Palette,
  Phone,
  Search,
  Truck,
  X,
} from 'lucide-react'

import { mainNav, site } from '@/content/site'
import { cn } from '@/utilities/ui'
import { LineIcon } from './icons'
import { OpenStatus } from './OpenStatus'

const [products, ...links] = mainNav
const tools = [
  [Truck, 'text-amber-300'],
  [Palette, 'text-pink-300'],
  [Calculator, 'text-sky-300'],
  [Box, 'text-emerald-300'],
  [BookOpen, 'text-violet-300'],
  [Headphones, 'text-orange-300'],
] as const

export function SiteHeader({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const menu = useRef<HTMLDialogElement>(null)
  const openMenu = () => menu.current?.showModal()
  const closeMenu = () => menu.current?.close()

  const navigation = links.map((item, index) => {
    const [Icon, color] = tools[index] ?? [ArrowRight, 'text-sky-300']
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={pathname === item.href ? 'page' : undefined}
        className="group flex min-h-11 items-center gap-2 rounded-lg px-1.5 text-sm font-medium text-white hover:bg-white/15 aria-[current=page]:bg-white/15 sm:gap-2.5 xl:px-3 xl:text-[0.94rem]"
      >
        <Icon
          aria-hidden
          strokeWidth={2.2}
          className={cn(
            'h-7 w-7 shrink-0 rounded-lg bg-white/10 p-1 transition-transform motion-safe:group-hover:-rotate-6 motion-safe:group-hover:scale-110',
            color,
          )}
        />
        {item.label}
      </Link>
    )
  })

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-hairline bg-white">
        <div className="container-x flex h-[var(--header-h)] items-center justify-between gap-2 lg:gap-6">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-2.5"
            aria-label={`${site.name} หน้าแรก`}
          >
            {/* Show the mark from the supplied lockup beside the accessible shop name. */}
            <span className="relative block aspect-[1.54] w-14 shrink-0 overflow-hidden max-[349px]:w-10 lg:w-[4.5rem]">
              <Image
                src="/images/jmc-shop-logo.png"
                alt=""
                width={500}
                height={500}
                unoptimized
                priority
                className="absolute -left-[20%] -top-[7%] w-[140%] max-w-none"
              />
            </span>
            <span className="flex min-w-0 flex-col leading-tight text-ink">
              <span className="truncate text-[1.05rem] font-bold tracking-tight max-[349px]:text-sm sm:text-xl">
                {site.name}
              </span>
              <span className="mt-0.5 truncate text-xs text-stone-600 max-[349px]:hidden">
                {site.tagline}
              </span>
            </span>
          </Link>

          {pathname === products.href ? (
            <div className="hidden gap-2 whitespace-nowrap lg:flex lg:[&>a:first-child]:hidden xl:[&>a:first-child]:flex">
              {(
                [
                  ['สินค้าจากร้าน', '/products', 'steel'],
                  ['อุปกรณ์ก่อสร้าง', '/catalog/construction-equipment', 'equipment'],
                  ['เคมีภัณฑ์ก่อสร้าง', '/catalog/construction-chemicals', 'chemicals'],
                ] as const
              ).map(([label, href, photo]) => (
                <Link
                  key={href}
                  href={href}
                  prefetch={false}
                  className="group flex items-center gap-1.5 rounded-lg border border-hairline bg-paper px-2 py-1 text-sm font-semibold hover:border-signal hover:text-signal xl:px-4"
                >
                  <Image
                    src={`/images/catalog/groups/${photo}.webp`}
                    width={38}
                    height={38}
                    alt=""
                    unoptimized
                    className="h-9 w-9 object-contain mix-blend-multiply transition-transform motion-safe:group-hover:scale-110"
                  />
                  {label}
                </Link>
              ))}
            </div>
          ) : (
            <form
              action={products.href}
              role="search"
              className="hidden max-w-2xl flex-1 rounded-xl border border-hairline bg-paper p-1 focus-within:ring-2 focus-within:ring-signal lg:flex"
            >
              <input
                type="search"
                name="q"
                aria-label="ค้นหาสินค้า"
                placeholder="ค้นหาสินค้า เช่น ปูน 50 กก. เครื่องจี้ปูน กันซึม"
                className="min-w-0 flex-1 bg-transparent px-4 text-ink placeholder:text-stone-500 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="ค้นหา"
                className="grid h-10 w-14 place-items-center rounded-lg bg-signal text-white hover:bg-ink"
              >
                <Search className="h-5 w-5" />
              </button>
            </form>
          )}

          <div className="flex shrink-0 items-center gap-1 sm:gap-3">
            <Link
              href="/catalog#catalog-search"
              aria-label="ค้นหาสินค้า"
              className="grid h-10 w-10 place-items-center rounded-lg hover:bg-concrete lg:hidden"
            >
              <Search className="h-5 w-5" />
            </Link>
            <a
              href={site.phone.href}
              className="hidden items-center gap-2 font-mono text-sm text-ink hover:text-signal md:flex"
            >
              <Phone className="h-[18px] w-[18px]" />
              {site.phone.display}
            </a>
            <a
              href={site.line.addUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-line h-10 gap-1.5 rounded-lg px-3 text-sm sm:h-11 sm:px-5"
            >
              <LineIcon className="h-5 w-5 text-white" />
              <span className="max-[399px]:sr-only">แอดไลน์</span>
            </a>
            <button
              type="button"
              onClick={openMenu}
              className="grid h-10 w-10 place-items-center rounded-lg bg-ink text-white hover:bg-signal lg:hidden"
              aria-label="เปิดเมนู"
              aria-haspopup="dialog"
              aria-controls="mobile-menu"
            >
              <Menu className="h-6 w-6" />
            </button>
          </div>
        </div>
      </header>
      <div className="hidden bg-ink text-white lg:block">
        <div className="container-x flex items-center justify-between gap-2 py-1.5">
          <button
            onClick={openMenu}
            type="button"
            aria-haspopup="dialog"
            aria-controls="mobile-menu"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg bg-signal px-4 text-sm font-bold text-white hover:bg-signal-500 xl:text-base"
          >
            <LayoutGrid size={19} /> หมวดสินค้า <ChevronDown size={16} />
          </button>
          <nav
            aria-label="เมนูหลัก"
            className="flex flex-1 items-center justify-evenly whitespace-nowrap"
          >
            <Link
              href={products.href}
              className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold hover:bg-white/15 xl:text-[0.94rem]"
            >
              <PackageSearch className="h-5 w-5 text-amber-300" /> สินค้าทั้งหมด
            </Link>
            {navigation}
          </nav>
          <OpenStatus tone="dark" className="hidden shrink-0 2xl:inline-flex" />
        </div>
      </div>

      <dialog
        ref={menu}
        id="mobile-menu"
        aria-label="เมนูร้าน"
        onClick={(event) => {
          if (
            event.target === event.currentTarget ||
            (event.target instanceof Element && event.target.closest('a'))
          )
            closeMenu()
        }}
        className="fixed inset-0 z-50 m-0 ml-auto h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-paper text-ink backdrop:bg-ink/65 backdrop:backdrop-blur-sm sm:m-auto sm:h-fit sm:max-h-[92dvh] sm:w-[94%] sm:max-w-6xl sm:rounded-3xl"
      >
        <div>
          <div className="sticky top-0 z-10 flex items-center justify-between bg-ink px-4 py-3 text-white sm:px-6">
            <Link href="/" className="flex items-center gap-2 font-bold sm:text-lg">
              <LayoutGrid size={22} className="text-amber-300" />
              {site.name}
            </Link>
            <OpenStatus tone="dark" className="hidden sm:inline-flex" />
            <button
              type="button"
              onClick={closeMenu}
              className="grid h-10 w-10 place-items-center rounded-full bg-white/15 text-white hover:bg-signal"
              aria-label="ปิดเมนู"
            >
              <X size={22} />
            </button>
          </div>
          <div className="bg-ink px-4 pb-4 sm:px-6">
            <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
              <form
                action={products.href}
                role="search"
                className="flex rounded-xl bg-white p-1 focus-within:ring-2 focus-within:ring-amber-300"
              >
                <input
                  type="search"
                  name="q"
                  aria-label="ค้นหาสินค้าในเมนู"
                  placeholder="ค้นหาสินค้า ยี่ห้อ หรือรหัสรุ่น"
                  className="min-w-0 flex-1 rounded-xl px-3 text-base outline-none"
                />
                <button
                  type="submit"
                  aria-label="ค้นหาในเมนู"
                  className="grid h-10 w-12 place-items-center rounded-lg bg-signal text-white"
                >
                  <Search size={20} />
                </button>
              </form>
              <div className="grid grid-cols-2 gap-2 sm:contents">
                <Link
                  href="/products"
                  className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-white/10 px-2 text-sm font-semibold text-white hover:bg-white/20 sm:px-5"
                >
                  <Box size={18} className="text-amber-300" /> สินค้าจากร้าน
                </Link>
                <Link
                  href="/catalog?view=all"
                  className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-signal px-2 text-sm font-semibold text-white hover:bg-signal-500 sm:px-5"
                >
                  ค้นหาสินค้าทั้งหมด
                  <ArrowRight size={16} />
                </Link>
              </div>
            </div>
            <nav
              aria-label="เครื่องมือและบริการ"
              className="mt-2 grid grid-cols-2 gap-x-2 sm:grid-cols-3 lg:hidden"
            >
              {navigation}
            </nav>
          </div>
          <div className="p-3 sm:p-6">{children}</div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline bg-white p-4 sm:px-6">
            <span className="text-sm text-stone-600">
              {site.hours.label} · {site.address.short}
            </span>
            <a
              href={site.phone.href}
              className="flex items-center gap-2 text-sm font-semibold text-signal"
            >
              <Phone size={17} />
              {site.phone.display}
            </a>
            <a
              href={site.line.addUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-line min-h-10 text-sm"
            >
              <LineIcon className="h-5 w-5 text-white" /> แอดไลน์ {site.line.id}
            </a>
          </div>
        </div>
      </dialog>
    </>
  )
}
