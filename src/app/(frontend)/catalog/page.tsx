import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import React from 'react'
import { ArrowUpRight } from 'lucide-react'

import { CatalogSearch, type SearchRow } from '@/components/catalog/CatalogSearch'
import { GroupIcon } from '@/components/catalog/GroupIcon'
import { FinalCta } from '@/components/home/FinalCta'
import StructuredData from '@/components/SEO/StructuredData'
import { LineIcon } from '@/components/site/icons'
import { Reveal } from '@/components/site/Reveal'
import { catalog, catalogEntries, catalogItemCount, catalogPath } from '@/content/catalog'
import { site } from '@/content/site'
import { getServerSideURL } from '@/utilities/getURL'
import { businessId, websiteId } from '@/utils/organization-schema'

const total = catalogItemCount()

export async function generateMetadata(): Promise<Metadata> {
  const url = `${getServerSideURL()}/catalog`
  const title = `สินค้าวัสดุก่อสร้างทั้งหมด ${total} รายการ | ${site.name} ตลิ่งชัน`
  const description = `รวมวัสดุก่อสร้าง ${total} รายการ ปูน อิฐ หิน ทราย เหล็ก เสาเข็ม หลังคา ฝ้า ประตูหน้าต่าง กระเบื้อง สี ประปา สุขภัณฑ์ อุปกรณ์ไฟฟ้า เครื่องมือช่าง จาก${site.name} ${site.address.short} ส่งถึงหน้างาน เช็คราคาทาง LINE ${site.line.id} โทร ${site.phone.display}`
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      locale: 'th_TH',
      type: 'website',
      images: [{ url: `${getServerSideURL()}${site.seo.ogImage}`, width: 1200, height: 630 }],
    },
  }
}

export default function CatalogPage() {
  const baseUrl = getServerSideURL()

  const rows: SearchRow[] = catalogEntries.map(({ group, item }) => ({
    name: item.name,
    spec: item.spec,
    group: group.name,
    href: catalogPath(group, item),
    terms: [item.name, ...(item.aka ?? []), group.name].join(' ').toLowerCase(),
  }))

  const schema = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'หน้าแรก', item: `${baseUrl}/` },
        { '@type': 'ListItem', position: 2, name: 'สินค้าทั้งหมด', item: `${baseUrl}/catalog` },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: `สินค้าวัสดุก่อสร้างทั้งหมด ${site.name}`,
      url: `${baseUrl}/catalog`,
      inLanguage: 'th-TH',
      isPartOf: { '@id': websiteId(baseUrl) },
      provider: { '@id': businessId(baseUrl) },
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: catalog.length,
        itemListElement: catalog.map((g, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: g.name,
          url: `${baseUrl}${catalogPath(g)}`,
        })),
      },
    },
  ]

  return (
    <main id="main">
      <StructuredData data={schema} />

      <section className="relative isolate bg-ink text-paper">
        <div
          aria-hidden="true"
          className="grid-lines absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_80%_70%_at_30%_40%,#000_40%,transparent_100%)]"
        />
        <div className="container-x pb-16 pt-8 lg:pb-24 lg:pt-12">
          <nav aria-label="breadcrumb" className="fade-in text-sm text-stone-400">
            <Link href="/" className="hover:text-paper">
              หน้าแรก
            </Link>
            <span className="mx-2 text-stone-600">/</span>
            <span className="text-paper">สินค้าทั้งหมด</span>
          </nav>

          <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:items-end">
            <h1 className="lg:col-span-7">
              <span className="mask-line kicker text-stone-400">
                <span>ร้านวัสดุก่อสร้างตลิ่งชัน · {total} รายการ</span>
              </span>
              <span className="mt-4 block text-[clamp(2.6rem,6.6vw,5.5rem)] font-semibold leading-[1.04] tracking-[-0.04em]">
                <span className="mask-line">
                  <span style={{ ['--d' as string]: '100ms' }}>วัสดุก่อสร้าง</span>
                </span>
                <span className="mask-line">
                  <span style={{ ['--d' as string]: '200ms' }}>
                    ครบ<span className="text-signal-300">ทุกหมวด</span>
                  </span>
                </span>
              </span>
            </h1>
            <p
              className="fade-in max-w-xl text-[1.05rem] leading-8 text-stone-300 lg:col-span-5"
              style={{ ['--d' as string]: '320ms' }}
            >
              ตั้งแต่ปูน อิฐ เหล็ก ถึงสายไฟและสุขภัณฑ์ เลือกสินค้าแล้วกดถามราคาทาง LINE ร้านเช็คราคา
              สต็อก และส่งถึงหน้างานด้วยรถของร้าน
            </p>
          </div>

          <div
            className="fade-in relative z-10 mt-10 max-w-3xl"
            style={{ ['--d' as string]: '420ms' }}
          >
            <CatalogSearch rows={rows} />
          </div>
        </div>
      </section>

      <section aria-labelledby="groups-title" className="bg-concrete py-20 sm:py-24">
        <div className="container-x">
          <Reveal className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <h2
              id="groups-title"
              className="text-[clamp(1.9rem,4vw,3rem)] font-semibold leading-[1.1] tracking-[-0.03em]"
            >
              เลือกตามหมวด
            </h2>
            <p className="max-w-md text-[0.95rem] leading-7 text-stone-600">
              {catalog.length} หมวด {total} รายการ แต่ละรายการมีรายละเอียด ขนาด และงานที่เหมาะ
            </p>
          </Reveal>

          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {catalog.map((g, i) => {
              const sample = g.subgroups.flatMap((s) => s.items.map((it) => it.name)).slice(0, 3)
              return (
                <Reveal as="li" key={g.slug} delay={(i % 3) * 80}>
                  <Link
                    href={catalogPath(g)}
                    className="group flex h-full flex-col overflow-hidden rounded-3xl border border-hairline bg-white transition-[border-color,box-shadow,transform] duration-500 hover:-translate-y-1 hover:border-stone-300 hover:shadow-[0_24px_50px_-28px_rgba(15,25,56,0.4)]"
                  >
                    <div className="relative aspect-[16/9] overflow-hidden bg-ink">
                      {g.photo ? (
                        <Image
                          src={g.photo.src}
                          alt={g.photo.alt}
                          fill
                          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                          className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="grid-lines flex h-full items-center justify-center">
                          <GroupIcon
                            icon={g.icon}
                            className="h-14 w-14 text-signal-300"
                            strokeWidth={1.4}
                          />
                        </div>
                      )}
                      <span className="absolute left-4 top-4 rounded-full bg-black/45 px-3 py-1 text-xs font-medium text-white backdrop-blur-md">
                        {catalogItemCount(g)} รายการ
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col p-6">
                      <h3 className="flex items-center justify-between gap-3 text-xl font-semibold tracking-tight">
                        {g.name}
                        <ArrowUpRight className="h-5 w-5 shrink-0 text-stone-400 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink" />
                      </h3>
                      <p className="mt-2 text-[0.92rem] leading-6 text-stone-600">
                        {sample.join(' · ')}
                      </p>
                    </div>
                  </Link>
                </Reveal>
              )
            })}
          </ul>

          <Reveal className="mt-12 grid gap-4 lg:grid-cols-2">
            <div className="rounded-3xl bg-ink p-8 text-paper">
              <h2 className="text-2xl font-semibold tracking-tight">
                หาไม่เจอ? ส่งชื่อหรือรูปมาได้เลย
              </h2>
              <p className="mt-3 max-w-md text-[0.95rem] leading-7 text-stone-300">
                ร้านสั่งสินค้าวัสดุก่อสร้างได้อีกมาก ส่งรายการ รูปสินค้า หรือรูปหน้างานทาง LINE
                ทีมงานหาให้และตอบราคา
              </p>
              <a
                href={site.line.addUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-line mt-6"
              >
                <LineIcon className="h-5 w-5 text-white" />
                แอดไลน์ {site.line.id}
              </a>
            </div>
            <Link
              href="/products"
              className="group flex flex-col justify-between rounded-3xl border border-hairline bg-white p-8 transition-colors hover:border-ink"
            >
              <div>
                <h2 className="text-2xl font-semibold tracking-tight">สินค้าพร้อมรูปจากร้าน</h2>
                <p className="mt-3 max-w-md text-[0.95rem] leading-7 text-stone-600">
                  สินค้าที่ร้านถ่ายรูปและลงรายละเอียดไว้ บางรายการมีราคาแจ้งไว้แล้ว
                </p>
              </div>
              <span className="mt-6 inline-flex items-center gap-1.5 font-medium text-signal">
                ดูสินค้าพร้อมรูป
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </span>
            </Link>
          </Reveal>
        </div>
      </section>

      <FinalCta />
    </main>
  )
}
