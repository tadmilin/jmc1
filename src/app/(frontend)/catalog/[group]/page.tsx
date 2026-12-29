import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import React from 'react'
import { ArrowUpRight } from 'lucide-react'

import { BrandChips } from '@/components/catalog/BrandChips'
import { GroupIcon } from '@/components/catalog/GroupIcon'
import { ItemCard } from '@/components/catalog/ItemCard'
import { ProducerGallery } from '@/components/catalog/ProducerGallery'
import { CementBrands } from '@/components/catalog/CategoryGrid'
import models from '@/content/catalog/manufacturers.json'
import { QuoteActions } from '@/components/catalog/QuoteActions'
import { itemImage } from '@/content/catalog/illustrations'
import { Faq } from '@/components/home/Faq'
import { FinalCta } from '@/components/home/FinalCta'
import StructuredData from '@/components/SEO/StructuredData'
import { Reveal } from '@/components/site/Reveal'
import {
  catalog,
  catalogItemCount,
  catalogPath,
  getCatalogGroup,
  groupFaq,
} from '@/content/catalog'
import { site } from '@/content/site'
import { getServerSideURL } from '@/utilities/getURL'
import { businessId, websiteId } from '@/utils/organization-schema'
import { truncateText } from '@/utils/seo'

type Args = { params: Promise<{ group: string }> }

export const dynamicParams = false

export function generateStaticParams() {
  return catalog.map((g) => ({ group: g.slug }))
}

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { group: slug } = await params
  const group = getCatalogGroup(slug)
  if (!group) return {}

  const url = `${getServerSideURL()}${catalogPath(group)}`
  const names = group.subgroups.flatMap((s) => s.items.map((i) => i.name))
  const title = `${group.name} ตลิ่งชัน | ${site.name}`
  const description = truncateText(
    `${group.name} ${names.length} รายการที่${site.address.short} ${group.intro} ติดต่อ LINE ${site.line.id}`,
    180,
  )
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

export default async function CatalogGroupPage({ params }: Args) {
  const { group: slug } = await params
  const group = getCatalogGroup(slug)
  if (!group) notFound()

  const baseUrl = getServerSideURL()
  const url = `${baseUrl}${catalogPath(group)}`
  const count = catalogItemCount(group)
  const others = catalog.filter((g) => g.slug !== group.slug)

  let position = 0
  const schema = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'หน้าแรก', item: `${baseUrl}/` },
        { '@type': 'ListItem', position: 2, name: 'สินค้าทั้งหมด', item: `${baseUrl}/catalog` },
        { '@type': 'ListItem', position: 3, name: group.name, item: url },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: group.name,
      description: group.intro,
      url,
      inLanguage: 'th-TH',
      isPartOf: { '@id': websiteId(baseUrl) },
      provider: { '@id': businessId(baseUrl) },
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: count,
        itemListElement: group.subgroups.flatMap((s) =>
          s.items.map((item) => ({
            '@type': 'ListItem',
            position: ++position,
            name: item.name,
            url: `${baseUrl}${catalogPath(group, item)}`,
          })),
        ),
      },
    },
  ]

  return (
    <main id="main">
      <StructuredData data={schema} />

      <section className="relative isolate overflow-hidden bg-ink text-paper">
        <div
          aria-hidden="true"
          className="grid-lines absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_80%_70%_at_30%_40%,#000_40%,transparent_100%)]"
        />
        <div className="container-x grid gap-12 pb-16 pt-8 lg:grid-cols-12 lg:items-center lg:pb-20 lg:pt-12">
          <div className="lg:col-span-7">
            <nav aria-label="breadcrumb" className="fade-in text-sm text-stone-400">
              <Link href="/" className="hover:text-paper">
                หน้าแรก
              </Link>
              <span className="mx-2 text-stone-600">/</span>
              <Link href="/catalog" className="hover:text-paper">
                สินค้าทั้งหมด
              </Link>
              <span className="mx-2 text-stone-600">/</span>
              <span className="text-paper">{group.name}</span>
            </nav>

            <h1 className="mt-8">
              <span className="mask-line kicker text-stone-400">
                <span>ร้านวัสดุก่อสร้างตลิ่งชัน · {count} รายการ</span>
              </span>
              <span className="mt-4 block text-[clamp(2.2rem,5vw,4.2rem)] font-semibold leading-[1.2] tracking-[-0.025em] [text-wrap:balance]">
                <span className="mask-line">
                  <span style={{ ['--d' as string]: '100ms' }}>{group.name}</span>
                </span>
              </span>
            </h1>

            <p
              className="fade-in mt-7 max-w-xl text-[1.05rem] leading-8 text-stone-300"
              style={{ ['--d' as string]: '300ms' }}
            >
              {group.intro}
            </p>

            <QuoteActions
              message={`สอบถามราคา${group.short}`}
              className="fade-in mt-9"
              label="ถามราคาทาง LINE"
            />
            {group.slug === 'paint-chemicals' && (
              <Link
                className="mt-4 inline-flex py-2 font-semibold underline underline-offset-4"
                href="/color-match"
              >
                เทียบสี TOA จากรูปหรือฉลาก →
              </Link>
            )}
          </div>

          <div className="fade-in lg:col-span-5" style={{ ['--d' as string]: '200ms' }}>
            {group.photo ? (
              <figure className="relative aspect-[4/3] overflow-hidden rounded-[2rem] ring-1 ring-inset ring-white/10">
                <Image
                  src={group.photo.src}
                  alt={group.photo.alt}
                  fill
                  priority
                  sizes="(min-width: 1024px) 40vw, 100vw"
                  className="object-cover"
                />
                <figcaption className="absolute bottom-4 left-4 rounded-full bg-black/50 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md">
                  ภาพงานส่งจริงจากร้าน
                </figcaption>
              </figure>
            ) : (
              <ul className="grid grid-cols-2 gap-2 sm:gap-3">
                {group.subgroups.slice(0, 4).map(({ items }) => {
                  const item = items[0]!
                  const image = itemImage(item)
                  return (
                    <li key={item.slug}>
                      <Link
                        prefetch={false}
                        href={catalogPath(group, item)}
                        className="group flex h-full flex-col items-center rounded-xl bg-white p-3 text-center text-sm font-semibold text-ink hover:text-signal"
                      >
                        <Image
                          src={image.src}
                          alt={image.alt}
                          width={170}
                          height={128}
                          unoptimized
                          className="mb-2 h-24 w-full object-contain transition-transform motion-safe:group-hover:scale-105 sm:h-32"
                        />
                        {image.categoryOnly && (
                          <span className="mb-1 text-xs font-normal text-stone-600">
                            ภาพประกอบหมวด
                          </span>
                        )}
                        <span className="line-clamp-2">{item.name}</span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>
      </section>

      {group.slug === 'cement' && (
        <div className="container-x pt-6">
          <CementBrands />
        </div>
      )}
      <ProducerGallery models={models.filter((model) => model.group === group.slug)} />

      <section className="bg-concrete pb-20 pt-10 sm:pb-24">
        <div className="container-x">
          <nav aria-label="หมวดย่อย" className="flex flex-wrap gap-2">
            <Link
              href={`/catalog?view=all&group=${group.slug}#catalog-results`}
              prefetch={false}
              className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-signal"
            >
              ดูสินค้าทั้งหมดในหมวดนี้
            </Link>
            {group.subgroups.map((s) => (
              <a
                key={s.slug}
                href={`#${s.slug}`}
                className="rounded-full bg-white px-4 py-2 text-[0.92rem] font-medium ring-1 ring-inset ring-hairline transition-colors hover:ring-ink"
              >
                {s.name}
                <span className="ml-1.5 text-stone-600">{s.items.length}</span>
              </a>
            ))}
          </nav>

          {group.subgroups.map((s) => (
            <section key={s.slug} id={s.slug} aria-labelledby={`${s.slug}-title`} className="pt-10">
              <Reveal className="grid gap-6 lg:grid-cols-12 lg:items-end">
                <div className="lg:col-span-7">
                  <h2
                    id={`${s.slug}-title`}
                    className="text-[clamp(1.6rem,3.4vw,2.5rem)] font-semibold leading-[1.15] tracking-[-0.03em]"
                  >
                    {s.name}
                  </h2>
                  <p className="mt-3 max-w-2xl text-[0.98rem] leading-7 text-stone-600">
                    {s.about}
                  </p>
                </div>
                {s.brands && s.brands.length > 0 && (
                  <div className="lg:col-span-5 lg:justify-self-end">
                    <p className="text-sm font-medium text-stone-500">ยี่ห้อที่สอบถามได้</p>
                    <BrandChips names={s.brands} className="mt-2" />
                  </div>
                )}
              </Reveal>
              <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {s.items.map((item) => (
                  <li key={item.slug}>
                    <ItemCard group={group} item={item} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </section>

      <Faq items={groupFaq(group)} title={`คำถามเรื่อง${group.short}`} />

      <section aria-labelledby="other-groups-title" className="bg-concrete py-20 sm:py-24">
        <div className="container-x">
          <Reveal>
            <h2
              id="other-groups-title"
              className="text-[clamp(1.6rem,3.2vw,2.4rem)] font-semibold tracking-[-0.03em]"
            >
              หมวดสินค้าอื่น
            </h2>
          </Reveal>
          <Reveal as="ul" delay={80} className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {others.map((g) => (
              <li key={g.slug}>
                <Link
                  href={catalogPath(g)}
                  className="group flex h-full items-center gap-4 rounded-2xl border border-hairline bg-white px-5 py-4 transition-colors hover:border-ink"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-concrete">
                    <GroupIcon icon={g.icon} className="h-5 w-5 text-signal" />
                  </span>
                  <span className="min-w-0 flex-1 font-semibold leading-snug">{g.name}</span>
                  <ArrowUpRight className="h-5 w-5 shrink-0 text-stone-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink" />
                </Link>
              </li>
            ))}
          </Reveal>
        </div>
      </section>

      <FinalCta />
    </main>
  )
}
