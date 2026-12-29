import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import React from 'react'
import { ArrowUpRight, Check, Lightbulb, MapPin, MessageCircle, Truck } from 'lucide-react'

import { BrandChips } from '@/components/catalog/BrandChips'
import { ItemCard } from '@/components/catalog/ItemCard'
import { QuoteActions } from '@/components/catalog/QuoteActions'
import { AddToQuote } from '@/components/catalog/QuoteList'
import { itemImage } from '@/content/catalog/illustrations'
import { ProducerGallery } from '@/components/catalog/ProducerGallery'
import models from '@/content/catalog/manufacturers.json'
import { Faq } from '@/components/home/Faq'
import { FinalCta } from '@/components/home/FinalCta'
import StructuredData from '@/components/SEO/StructuredData'
import { LineIcon } from '@/components/site/icons'
import { OpenStatus } from '@/components/site/OpenStatus'
import { Reveal } from '@/components/site/Reveal'
import { serviceAreas } from '@/content/areas'
import {
  catalogEntries,
  catalogPath,
  getCatalogEntry,
  itemFaq,
  quoteMessage,
  relatedEntries,
} from '@/content/catalog'
import { deliveries } from '@/content/deliveries'
import { lineMessageUrl, site } from '@/content/site'
import { getServerSideURL } from '@/utilities/getURL'
import { businessId, websiteId } from '@/utils/organization-schema'
import { truncateText } from '@/utils/seo'

type Args = { params: Promise<{ group: string; item: string }> }

export const dynamicParams = false

export function generateStaticParams() {
  return catalogEntries.map(({ group, item }) => ({ group: group.slug, item: item.slug }))
}

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { group: groupSlug, item: itemSlug } = await params
  const entry = getCatalogEntry(groupSlug, itemSlug)
  if (!entry) return {}
  const { group, subgroup, item } = entry

  const url = `${getServerSideURL()}${catalogPath(group, item)}`
  const title = `${item.name} เช็กราคา ตลิ่งชัน | ${site.name}`
  const image = itemImage(item)
  const brands = item.brands ?? subgroup.brands
  const description = truncateText(
    `${item.desc}${brands?.length ? ` สอบถาม ${brands.join(', ')}` : ''}${item.spec ? ` · ${item.spec}` : ''} ที่${site.name} ${site.address.short} LINE ${site.line.id} โทร ${site.phone.display}`,
    185,
  )
  return {
    title,
    description,
    keywords: [
      item.name,
      ...(item.aka ?? []),
      ...(brands ?? []),
      group.name,
      'ตลิ่งชัน',
      site.name,
    ].join(', '),
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      locale: 'th_TH',
      type: 'website',
      images: [{ url: getServerSideURL() + image.src, alt: image.alt }],
    },
  }
}

export default async function CatalogItemPage({ params }: Args) {
  const { group: groupSlug, item: itemSlug } = await params
  const entry = getCatalogEntry(groupSlug, itemSlug)
  if (!entry) notFound()
  const { group, subgroup, item } = entry

  const baseUrl = getServerSideURL()
  const url = `${baseUrl}${catalogPath(group, item)}`
  const brands = item.brands ?? subgroup.brands
  const specs = item.spec ? item.spec.split(' · ') : []
  const tips = [...(subgroup.tips ?? []), ...(item.tips ?? [])]
  const related = relatedEntries(entry, 6)
  const image = itemImage(item)
  const photo = group.photo ?? { src: deliveries[0]!.src, alt: deliveries[0]!.alt }
  const message = quoteMessage(item)
  const examples = models.filter((model) => model.item === item.slug)

  const schema = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'หน้าแรก', item: `${baseUrl}/` },
        { '@type': 'ListItem', position: 2, name: 'สินค้าทั้งหมด', item: `${baseUrl}/catalog` },
        {
          '@type': 'ListItem',
          position: 3,
          name: group.name,
          item: `${baseUrl}${catalogPath(group)}`,
        },
        { '@type': 'ListItem', position: 4, name: item.name, item: url },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'ItemPage',
      image: baseUrl + image.src,
      name: item.name,
      description: item.desc,
      url,
      inLanguage: 'th-TH',
      isPartOf: { '@id': websiteId(baseUrl) },
      provider: { '@id': businessId(baseUrl) },
      about: {
        '@type': 'Thing',
        image: baseUrl + image.src,
        name: item.name,
        description: item.desc,
        ...(item.aka && { alternateName: item.aka }),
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
        <div className="container-x grid gap-y-5 pb-14 pt-6 lg:grid-cols-12 lg:items-center lg:gap-x-12 lg:pb-20 lg:pt-12">
          <div className="contents lg:block lg:col-span-7">
            <nav aria-label="breadcrumb" className="fade-in text-sm text-stone-400">
              <Link href="/" className="hover:text-paper">
                หน้าแรก
              </Link>
              <span className="mx-2 text-stone-600">/</span>
              <Link href="/catalog" className="hover:text-paper">
                สินค้า
              </Link>
              <span className="mx-2 text-stone-600">/</span>
              <Link href={catalogPath(group)} className="hover:text-paper">
                {group.name}
              </Link>
            </nav>

            <h1 className="lg:mt-8">
              <span className="mask-line kicker text-stone-400">
                <span>{subgroup.name} · ร้านวัสดุก่อสร้างตลิ่งชัน</span>
              </span>
              <span className="mt-4 block text-[clamp(2.1rem,5vw,4rem)] font-semibold leading-[1.2] tracking-[-0.025em] [overflow-wrap:anywhere] [text-wrap:balance]">
                <span className="mask-line">
                  <span style={{ ['--d' as string]: '100ms' }}>{item.name}</span>
                </span>
              </span>
            </h1>

            <div>
              <p
                className="fade-in lg:mt-6 max-w-xl text-[1.05rem] leading-8 text-stone-300"
                style={{ ['--d' as string]: '280ms' }}
              >
                {item.desc}
              </p>

              {specs.length > 0 && (
                <ul
                  className="fade-in mt-6 flex flex-wrap gap-2"
                  style={{ ['--d' as string]: '340ms' }}
                >
                  {specs.map((s) => (
                    <li
                      key={s}
                      className="rounded-full bg-white/[0.07] px-3.5 py-1.5 text-sm font-medium text-paper ring-1 ring-inset ring-white/10"
                    >
                      {s}
                    </li>
                  ))}
                </ul>
              )}

              {brands?.length ? (
                <p className="mt-5 text-sm leading-6 text-stone-300">
                  ยี่ห้อที่สอบถามได้ · {brands.join(' · ')}
                </p>
              ) : null}
              <QuoteActions message={message} className="fade-in mt-6" />
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <AddToQuote id={catalogPath(group, item)} name={item.name} />
                <span className="text-sm text-stone-300">
                  รวมหลายรายการ ส่งให้ร้านตีราคาครั้งเดียว
                </span>
              </div>
              {group.slug === 'paint-chemicals' && subgroup.slug === 'house-paint' && (
                <Link
                  className="mt-4 inline-flex py-2 font-semibold underline underline-offset-4"
                  href="/color-match"
                >
                  เทียบสี TOA จากรูปหรือฉลาก →
                </Link>
              )}

              <div
                className="fade-in mt-6 flex flex-wrap items-center gap-x-4 gap-y-3 text-[0.92rem] text-stone-400"
                style={{ ['--d' as string]: '480ms' }}
              >
                <OpenStatus />
                <a
                  href={site.line.addUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-paper"
                >
                  <LineIcon className="h-4 w-4 text-line" letterColor="#0F1938" />
                  แอดไลน์ร้าน {site.line.id}
                </a>
              </div>
            </div>
          </div>

          <figure className="row-start-3 overflow-hidden rounded-2xl bg-white text-ink lg:col-span-5 lg:row-auto">
            <Image
              src={image.src}
              alt={image.alt}
              width={460}
              height={336}
              priority
              unoptimized
              className="h-52 w-full object-contain p-4 sm:h-72 lg:h-80 lg:p-7"
            />
            <figcaption className="flex flex-wrap items-center justify-between gap-2 bg-concrete px-4 py-3 text-xs font-medium">
              <span>{image.credit} · กรุณาตรวจรุ่นก่อนสั่ง</span>
              {!!examples.length && (
                <a href="#models-title" className="font-semibold text-signal hover:underline">
                  ดู {examples.length} รุ่น ↓
                </a>
              )}
            </figcaption>
          </figure>
        </div>
      </section>

      <ProducerGallery models={examples} />

      {item.models?.length ? (
        <section className="container-x pt-10" aria-labelledby="size-list">
          <h2 id="size-list" className="mb-4 text-2xl font-semibold">
            เลือกรุ่นหรือขนาดเพื่อขอราคา
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {item.models.map(({ sku, size }) => (
              <li
                key={sku}
                id={sku}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hairline bg-white p-4 target:border-signal target:ring-2 target:ring-signal"
              >
                <div className="min-w-0 flex-1 basis-40">
                  <p className="font-mono text-xs text-stone-600">{sku}</p>
                  <p className="mt-1 font-medium">{size}</p>
                </div>
                <AddToQuote
                  id={`${catalogPath(group, item)}#${sku}`}
                  name={`${item.name} · ${size} · ${sku}`}
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section aria-labelledby="detail-title" className="bg-paper py-20 sm:py-24">
        <div className="container-x grid gap-9 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Reveal>
              <p className="eyebrow text-signal">Details</p>
              <h2
                id="detail-title"
                className="mt-4 text-[clamp(1.9rem,4vw,3rem)] font-semibold leading-[1.1] tracking-[-0.03em]"
              >
                รายละเอียด{item.name}
              </h2>
              <p className="mt-5 max-w-2xl text-[1.02rem] leading-8 text-stone-700">
                {subgroup.about}
              </p>
            </Reveal>

            {item.uses && item.uses.length > 0 && (
              <Reveal delay={80} className="mt-10">
                <h3 className="text-xl font-semibold tracking-tight">เหมาะกับงาน</h3>
                <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                  {item.uses.map((u) => (
                    <li
                      key={u}
                      className="flex items-start gap-3 rounded-2xl border border-hairline bg-white px-4 py-3.5"
                    >
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-signal-50">
                        <Check className="h-3.5 w-3.5 text-signal" strokeWidth={3} />
                      </span>
                      <span className="text-[0.98rem] leading-6">{u}</span>
                    </li>
                  ))}
                </ul>
              </Reveal>
            )}

            {tips.length > 0 && (
              <Reveal delay={120} className="mt-10">
                <h3 className="text-xl font-semibold tracking-tight">เคล็ดลับก่อนสั่ง</h3>
                <ul className="mt-4 space-y-3">
                  {tips.map((t) => (
                    <li
                      key={t}
                      className="flex items-start gap-3 text-[0.98rem] leading-7 text-stone-700"
                    >
                      <Lightbulb className="mt-1 h-4 w-4 shrink-0 text-signal" />
                      {t}
                    </li>
                  ))}
                </ul>
              </Reveal>
            )}

            {item.aka && item.aka.length > 0 && (
              <Reveal delay={160} className="mt-10">
                <h3 className="text-xl font-semibold tracking-tight">ชื่อที่ลูกค้ามักเรียก</h3>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {item.aka.map((a) => (
                    <li key={a} className="rounded-full bg-concrete px-3.5 py-1.5 text-sm">
                      {a}
                    </li>
                  ))}
                </ul>
              </Reveal>
            )}
          </div>

          <aside className="min-w-0 lg:col-span-5">
            <Reveal className="rounded-3xl border border-hairline bg-white p-6 shadow-[0_24px_60px_-40px_rgba(15,25,56,0.45)] sm:p-8 lg:sticky lg:top-24">
              <p className="eyebrow text-stone-500">Spec sheet</p>
              <dl className="mt-4 divide-y divide-hairline text-[0.95rem] [overflow-wrap:anywhere] [&_dd]:min-w-0">
                <div className="grid grid-cols-[5rem_minmax(0,1fr)] gap-3 sm:grid-cols-[7rem_minmax(0,1fr)] py-3.5">
                  <dt className="text-stone-500">สินค้า</dt>
                  <dd className="font-medium">{item.name}</dd>
                </div>
                <div className="grid grid-cols-[5rem_minmax(0,1fr)] gap-3 sm:grid-cols-[7rem_minmax(0,1fr)] py-3.5">
                  <dt className="text-stone-500">หมวด</dt>
                  <dd>
                    <Link
                      href={catalogPath(group)}
                      className="font-medium text-signal hover:underline"
                    >
                      {group.name}
                    </Link>
                  </dd>
                </div>
                {item.spec && (
                  <div className="grid grid-cols-[5rem_minmax(0,1fr)] gap-3 sm:grid-cols-[7rem_minmax(0,1fr)] py-3.5">
                    <dt className="text-stone-500">ขนาด / สเปก</dt>
                    <dd className="font-medium">{item.spec}</dd>
                  </div>
                )}
                {brands && brands.length > 0 && (
                  <div className="grid grid-cols-[5rem_minmax(0,1fr)] gap-3 sm:grid-cols-[7rem_minmax(0,1fr)] py-3.5">
                    <dt className="text-stone-500">ยี่ห้อที่สอบถามได้</dt>
                    <dd>
                      <BrandChips names={brands} />
                    </dd>
                  </div>
                )}
                <div className="grid grid-cols-[5rem_minmax(0,1fr)] gap-3 sm:grid-cols-[7rem_minmax(0,1fr)] py-3.5">
                  <dt className="text-stone-500">ราคา</dt>
                  <dd className="font-medium">เช็คราคาวันนี้ทาง LINE หรือโทร</dd>
                </div>
                <div className="grid grid-cols-[5rem_minmax(0,1fr)] gap-3 sm:grid-cols-[7rem_minmax(0,1fr)] py-3.5">
                  <dt className="text-stone-500">การจัดส่ง</dt>
                  <dd>{group.delivery} รอบตลิ่งชัน</dd>
                </div>
                <div className="grid grid-cols-[5rem_minmax(0,1fr)] gap-3 sm:grid-cols-[7rem_minmax(0,1fr)] py-3.5">
                  <dt className="text-stone-500">ร้าน</dt>
                  <dd>
                    {site.name} {site.address.short}
                    <span className="block text-stone-500">{site.hours.label}</span>
                  </dd>
                </div>
              </dl>
              <QuoteActions
                message={message}
                tone="light"
                size="md"
                className="mt-6 sm:[&>a]:flex-1"
              />
            </Reveal>
          </aside>
        </div>
      </section>

      <section aria-labelledby="order-title" className="bg-concrete py-20 sm:py-24">
        <div className="container-x grid gap-12 lg:grid-cols-12 lg:items-center">
          <Reveal className="relative aspect-[4/3] overflow-hidden rounded-[2rem] bg-stone-300 lg:col-span-6">
            <Image
              src={photo.src}
              alt={photo.alt}
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
            <span className="absolute bottom-4 left-4 rounded-full bg-black/50 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md">
              ภาพงานส่งจริงจากร้าน
            </span>
          </Reveal>

          <Reveal delay={100} className="lg:col-span-6">
            <p className="eyebrow text-signal">How to order</p>
            <h2
              id="order-title"
              className="mt-4 text-[clamp(1.9rem,4vw,3rem)] font-semibold leading-[1.1] tracking-[-0.03em]"
            >
              สอบถาม{item.name} และการจัดส่ง
            </h2>
            <ol className="mt-8 space-y-5">
              {[
                {
                  icon: MessageCircle,
                  title: 'ส่งรายการทาง LINE',
                  body: `บอกชื่อสินค้า ขนาด จำนวน และที่อยู่หน้างาน แนบรูปหน้างานได้ หรือโทร ${site.phone.display}`,
                },
                {
                  icon: Check,
                  title: 'ร้านตอบราคาและสต็อก',
                  body: 'ทีมงานแจ้งราคาวันนี้ ยี่ห้อที่มี และเงื่อนไขการส่ง แล้วนัดวันส่ง',
                },
                {
                  icon: Truck,
                  title: 'ส่งถึงหน้างาน',
                  body: `ร้านส่งด้วย${group.delivery} รอบตลิ่งชันในรัศมีกว่า ${site.facts.deliveryRadiusKm} กม.`,
                },
              ].map((step, i) => (
                <li key={step.title} className="flex gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white ring-1 ring-inset ring-hairline">
                    <step.icon className="h-5 w-5 text-signal" />
                  </span>
                  <span>
                    <span className="block font-semibold">
                      <span className="mr-2 font-mono text-stone-400">0{i + 1}</span>
                      {step.title}
                    </span>
                    <span className="mt-1 block text-[0.95rem] leading-7 text-stone-600">
                      {step.body}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
            <div className="mt-8">
              <p className="flex items-center gap-2 text-sm font-medium text-stone-500">
                <MapPin className="h-4 w-4 text-signal" />
                พื้นที่ส่งของประจำ
              </p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {serviceAreas.map((a) => (
                  <li key={a.slug}>
                    <Link
                      href={`/service-areas/${a.slug}`}
                      className="inline-block rounded-full bg-white px-3.5 py-1.5 text-sm ring-1 ring-inset ring-hairline transition-colors hover:ring-ink"
                    >
                      {a.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
      </section>

      <Faq items={itemFaq(entry)} title={`คำถามเกี่ยวกับ${item.name}`} />

      {related.length > 0 && (
        <section aria-labelledby="related-title" className="bg-concrete py-20 sm:py-24">
          <div className="container-x">
            <Reveal className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <h2
                id="related-title"
                className="text-[clamp(1.6rem,3.2vw,2.4rem)] font-semibold tracking-[-0.03em]"
              >
                สินค้าที่ใช้คู่กันในหมวด{group.short}
              </h2>
              <Link
                href={catalogPath(group)}
                className="inline-flex items-center gap-1.5 text-[0.95rem] font-medium text-ink underline decoration-signal decoration-2 underline-offset-4"
              >
                ดูทั้งหมดในหมวด{group.name}
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </Reveal>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((r) => (
                <li key={r.item.slug}>
                  <ItemCard group={r.group} item={r.item} />
                </li>
              ))}
            </ul>
            <p className="mt-10 text-[0.95rem] text-stone-600">
              ต้องการหลายรายการ?{' '}
              <a
                href={lineMessageUrl(`สอบถามราคาหลายรายการ: ${item.name}`)}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-signal underline underline-offset-4"
              >
                ส่งรายการทั้งหมดทาง LINE ครั้งเดียว
              </a>
            </p>
          </div>
        </section>
      )}

      <FinalCta />
    </main>
  )
}
