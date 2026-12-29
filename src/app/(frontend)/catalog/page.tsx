import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'
import { ArrowUpRight } from 'lucide-react'
import config from '@/payload.config'
import { getPayload } from 'payload'

import { CatalogSearch } from '@/components/catalog/CatalogSearch'
import { additionalGroups } from '@/content/catalog/reference'
import { itemImage } from '@/content/catalog/illustrations'
import { productImages } from '@/utils/seo'
import { CategoryGrid } from '@/components/catalog/CategoryGrid'
import { FinalCta } from '@/components/home/FinalCta'
import StructuredData from '@/components/SEO/StructuredData'
import { LineIcon } from '@/components/site/icons'
import { Reveal } from '@/components/site/Reveal'
import {
  catalog,
  catalogEntries,
  catalogItemCount,
  catalogPath,
  makeSearchRows,
  type SearchRow,
} from '@/content/catalog'
import { site } from '@/content/site'
import { featureMetadata } from '@/utilities/featureMetadata'
import { getServerSideURL } from '@/utilities/getURL'
import { businessId, websiteId } from '@/utils/organization-schema'

const total = catalogItemCount()

export async function generateMetadata(): Promise<Metadata> {
  const title = `วัสดุก่อสร้างและเครื่องมือช่าง ตลิ่งชัน | ${site.name}`
  const description = `ค้นหาวัสดุก่อสร้าง ${total} ประเภทและรุ่นจากผู้ผลิต ทั้งประปา ไฟฟ้า สี เคมีภัณฑ์ เหล็ก ไม้ กระเบื้อง และอุปกรณ์ก่อสร้างที่${site.address.short} เช็กสต็อกทาง LINE ${site.line.id}`
  return featureMetadata('catalog', { title, description })
}

export const revalidate = 300

export default async function CatalogPage() {
  const baseUrl = getServerSideURL()

  const images = new Map(
    catalogEntries.map(({ group, item }) => {
      const image = itemImage(item)
      return [catalogPath(group, item), image.categoryOnly ? undefined : image.src] as const
    }),
  )
  const rows: SearchRow[] = makeSearchRows(catalogEntries).map((row) => ({
    ...row,
    image: images.get(row.href.split('#')[0]!),
  }))
  const listed = new Set(rows.filter((row) => row.href.includes('#')).map((row) => row.spec))
  try {
    const payload = await getPayload({ config })
    const { docs } = await payload.find({
      collection: 'products',
      where: { status: { equals: 'active' } },
      depth: 1,
      pagination: false,
      select: {
        title: true,
        slug: true,
        sku: true,
        images: true,
        variants: { variantName: true, variantSku: true, variantStatus: true },
      },
    })
    for (const product of docs) {
      if (!product.slug) continue
      if (product.sku && listed.has(product.sku)) {
        const exact = rows.find(
          (row) => row.spec === product.sku && row.href.endsWith('#' + product.sku),
        )
        if (exact) exact.terms += ' ' + product.title
        continue
      }
      const variants = product.variants?.filter((v) => v.variantStatus !== 'inactive') ?? []
      rows.push({
        name: product.title,
        image: productImages(product, '')[0],
        group: 'สินค้าร้าน',
        href: '/products/' + encodeURIComponent(product.slug),
        spec: product.sku || undefined,
        terms: [
          product.title,
          product.sku,
          ...variants.flatMap((v) => [v.variantName, v.variantSku]),
        ].join(' '),
      })
    }
  } catch {
    console.warn('Product lookup unavailable, using the material catalogue')
  }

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

      <CatalogSearch
        rows={rows}
        groups={{
          ...Object.fromEntries(catalog.map((group) => [group.slug, group.short])),
          ...additionalGroups,
        }}
      >
        <CategoryGrid />
      </CatalogSearch>

      <section className="bg-paper pb-16">
        <div className="container-x">
          <Reveal className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-3xl bg-ink p-8 text-paper max-[349px]:p-4">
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
                className="btn btn-line mt-6 max-[349px]:px-3 max-[349px]:text-sm"
              >
                <LineIcon className="h-5 w-5 text-white" />
                แอดไลน์ {site.line.id}
              </a>
            </div>
            <Link
              href="/products"
              className="group flex flex-col justify-between rounded-3xl border border-hairline bg-white p-8 transition-colors hover:border-ink max-[349px]:p-4"
            >
              <div>
                <h2 className="text-2xl font-semibold tracking-tight">สินค้าพร้อมรูปจากร้าน</h2>
                <p className="mt-3 max-w-md text-[0.95rem] leading-7 text-stone-600">
                  เปิดดูขนาด รุ่น และรูปสินค้า เก็บหลายรายการแล้วส่งให้ร้านเช็กราคาพร้อมกัน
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
