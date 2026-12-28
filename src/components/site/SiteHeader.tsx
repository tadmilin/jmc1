'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import React, { useEffect, useRef } from 'react'
import { ArrowUpRight, LayoutGrid, Menu, Phone, Search, X } from 'lucide-react'

import { mainNav, site } from '@/content/site'
import { cn } from '@/utilities/ui'
import { LineIcon } from './icons'
import { OpenStatus } from './OpenStatus'

const [products, ...links] = mainNav
const departments = [
  { label: 'อุปกรณ์ก่อสร้าง', href: '/catalog/construction-equipment' },
  { label: 'เคมีภัณฑ์ก่อสร้าง', href: '/catalog/construction-chemicals' },
]

export function SiteHeader() {
  const pathname = usePathname()
  const menu = useRef<HTMLDialogElement>(null)
  const onCatalog = pathname === products.href

  function closeMenu() {
    const panel = menu.current
    if (panel?.close) panel.close()
    else panel?.removeAttribute('open')
  }

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 1024) closeMenu()
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const navigation = (
    <nav
      aria-label="เมนูหลัก"
      className="hidden shrink-0 items-center gap-3 whitespace-nowrap text-sm font-medium lg:flex xl:gap-6 xl:text-[0.93rem]"
    >
      <Link
        href={products.href}
        className="flex items-center gap-2 py-3 font-semibold text-signal hover:underline"
      >
        <LayoutGrid className="h-[18px] w-[18px]" />
        สินค้าทั้งหมด
      </Link>
      {[...(onCatalog ? [] : departments), ...links].map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={pathname === item.href ? 'page' : undefined}
          className="py-3 transition-colors hover:text-signal aria-[current=page]:text-signal"
        >
          {item.label}
        </Link>
      ))}
    </nav>
  )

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

          {onCatalog ? (
            navigation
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
              className={cn(
                'hidden items-center gap-2 font-mono text-sm text-ink hover:text-signal md:flex',
                onCatalog && 'lg:hidden xl:flex',
              )}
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
              onClick={() => {
                const panel = menu.current
                if (panel?.showModal) panel.showModal()
                else panel?.setAttribute('open', '')
              }}
              className="grid h-10 w-10 place-items-center rounded-lg text-ink hover:bg-concrete lg:hidden"
              aria-label="เปิดเมนู"
              aria-haspopup="dialog"
              aria-controls="mobile-menu"
            >
              <Menu className="h-6 w-6" />
            </button>
          </div>
        </div>
      </header>
      {!onCatalog && (
        <div className="hidden border-b border-hairline bg-white lg:block">
          <div className="container-x flex items-center justify-between">
            {navigation}
            <OpenStatus tone="light" className="ml-3 bg-transparent px-0 text-balance ring-0" />
          </div>
        </div>
      )}

      <dialog
        ref={menu}
        id="mobile-menu"
        aria-label="เมนูร้าน"
        className="fixed inset-0 z-50 m-0 ml-auto h-full max-h-none w-full max-w-md overflow-y-auto supports-[height:100dvh]:h-dvh bg-paper text-ink backdrop:bg-ink/60"
      >
        <div className="flex items-center justify-between border-b border-hairline bg-white px-5 py-3">
          <span className="text-lg font-bold">{site.name}</span>
          <button
            type="button"
            onClick={closeMenu}
            className="grid h-11 w-11 place-items-center rounded-lg bg-concrete"
            aria-label="ปิดเมนู"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="px-5 pb-10">
          <nav aria-label="เมนูมือถือ" className="flex flex-col">
            {[
              { label: 'สินค้าทั้งหมด', href: products.href },
              ...departments,
              ...links,
              { label: 'สินค้าพร้อมรูป', href: '/categories' },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={closeMenu}
                className={cn(
                  'flex items-center justify-between border-b border-hairline py-3.5 text-lg font-semibold',
                  pathname === item.href && 'text-signal',
                )}
              >
                {item.label}
                <ArrowUpRight className="h-5 w-5 text-stone-500" />
              </Link>
            ))}
          </nav>
          <div className="mt-6 grid gap-3">
            <a
              href={site.line.addUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-line"
            >
              <LineIcon className="h-6 w-6 text-white" />
              แอดไลน์ {site.line.id}
            </a>
            <a href={site.phone.href} className="btn btn-ghost font-mono">
              <Phone className="h-5 w-5" />
              {site.phone.display}
            </a>
          </div>
          <p className="mt-5 text-sm text-stone-600">
            {site.hours.label} · {site.address.short}
          </p>
        </div>
      </dialog>
    </>
  )
}
