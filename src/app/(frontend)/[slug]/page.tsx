import type { Metadata } from 'next'

import { PayloadRedirects } from '@/components/PayloadRedirects'
import configPromise from '@payload-config'
import { getPayload, type RequiredDataFromCollectionSlug } from 'payload'
import { draftMode } from 'next/headers'
import React, { cache } from 'react'
import { homeStatic } from '@/endpoints/seed/home-static'

import { RenderBlocks } from '@/blocks/RenderBlocks'
import { RenderHero } from '@/heros/RenderHero'
import { generateMeta } from '@/utilities/generateMeta'
import { hasDatabaseUri } from '@/utilities/buildUtils'
import PageClient from './page.client'
import { LivePreviewListener } from '@/components/LivePreviewListener'
import StructuredData from '@/components/SEO/StructuredData'
import { generatePageSchemas } from '@/utils/contact-about-schema'
import { downloads, isAboutPlaceholder, ShopPageIntro } from './ShopPageIntro'

export const dynamicParams = true

export async function generateStaticParams() {
  if (!hasDatabaseUri()) return []
  try {
    const payload = await getPayload({ config: configPromise })
    const pages = await payload.find({
      collection: 'pages',
      draft: false,
      limit: 1000,
      overrideAccess: false,
      pagination: false,
      select: { slug: true },
    })

    return (
      pages.docs
        // home and contact are code-owned routes
        ?.filter((doc) => doc.slug !== 'home' && doc.slug !== 'contact')
        .map(({ slug }) => ({ slug })) ?? []
    )
  } catch {
    return []
  }
}

type Args = {
  params: Promise<{
    slug?: string
  }>
}

export default async function Page({ params: paramsPromise }: Args) {
  const { isEnabled: draft } = await draftMode()
  const { slug = 'home' } = await paramsPromise
  const url = '/' + slug

  let page: RequiredDataFromCollectionSlug<'pages'> | null

  page = await queryPageBySlug({
    slug,
  })

  // Remove this code once your website is seeded
  if (!page && slug === 'home') {
    page = homeStatic
  }

  if (!page) {
    return <PayloadRedirects url={url} />
  }

  const { hero, layout, title, meta } = page
  const showIntro =
    (slug === 'aboutus' || slug === 'catalogs') &&
    (hero.type === 'none' || (hero.type === 'lowImpact' && !hero.richText))
  const placeholder = !draft && slug === 'aboutus' && isAboutPlaceholder(layout ?? [])
  const pageTitle = (meta?.title || (typeof title === 'string' ? title : '')) ?? ''

  const pageSchemas =
    slug === 'contact' ? generatePageSchemas('contact')
    : slug === 'aboutus' ? generatePageSchemas('about')
    : []

  return (
    <main id="main" className="pb-24">
      <PageClient />
      {/* Allows redirects for valid pages too */}
      <PayloadRedirects disableNotFound url={url} />

      {draft && <LivePreviewListener />}

      {pageSchemas.map((schema, i) => (
        <StructuredData key={i} data={schema} />
      ))}

      {showIntro && <ShopPageIntro slug={slug} />}
      <RenderHero {...hero} pageTitle={pageTitle} />
      {!placeholder && <RenderBlocks blocks={layout} />}
    </main>
  )
}

export async function generateMetadata({ params: paramsPromise }: Args): Promise<Metadata> {
  const { slug = 'home' } = await paramsPromise
  const page = await queryPageBySlug({
    slug,
  })

  // The old CMS description promotes unconfirmed free shipping on this PDF index.
  if (slug === 'catalogs' && page?.meta?.description?.includes('ส่งฟรี')) {
    return generateMeta({ doc: { ...page, meta: { ...page.meta, ...downloads } }, pageType: 'page' })
  }
  const pageType = slug === 'home' ? 'home' : 'page'
  return generateMeta({ doc: page, pageType })
}

const queryPageBySlug = cache(async ({ slug }: { slug: string }) => {
  const { isEnabled: draft } = await draftMode()

  const payload = await getPayload({ config: configPromise })

  const result = await payload.find({
    collection: 'pages',
    draft,
    limit: 1,
    pagination: false,
    overrideAccess: draft,
    where: {
      slug: {
        equals: slug,
      },
    },
  })

  return result.docs?.[0] || null
})
