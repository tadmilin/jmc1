import type { Metadata } from 'next'

import { RelatedPosts } from '@/blocks/RelatedPosts/Component'
import { PayloadRedirects } from '@/components/PayloadRedirects'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { draftMode } from 'next/headers'
import React, { cache } from 'react'
import RichText from '@/components/RichText'

import type { Post } from '@/payload-types'

import { PostHero } from '@/heros/PostHero'
import { generateMeta } from '@/utilities/generateMeta'
import PageClient from './page.client'
import { LivePreviewListener } from '@/components/LivePreviewListener'
import StructuredData from '@/components/SEO/StructuredData'
import { site } from '@/content/site'
import { getServerSideURL } from '@/utilities/getURL'
import { businessId } from '@/utils/organization-schema'
import { absoluteMediaUrl } from '@/utils/seo'

// ISR — render ครั้งแรกตาม request, cache 1 ชั่วโมง
export const revalidate = 3600

type Args = {
  params: Promise<{
    slug?: string
  }>
}

export default async function Post({ params: paramsPromise }: Args) {
  const { isEnabled: draft } = await draftMode()
  const { slug = '' } = await paramsPromise
  const url = '/posts/' + slug
  const post = await queryPostBySlug({ slug })

  if (!post) return <PayloadRedirects url={url} />

  const baseUrl = getServerSideURL()
  const postUrl = `${baseUrl}/posts/${encodeURIComponent(post.slug || slug)}`
  const image = absoluteMediaUrl(
    (post.meta?.image || post.heroImage) as Parameters<typeof absoluteMediaUrl>[0],
    baseUrl,
  )
  const authors = (post.populatedAuthors || []).map((a) => a?.name).filter(Boolean)
  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': `${postUrl}#article`,
    headline: post.title,
    url: postUrl,
    mainEntityOfPage: postUrl,
    inLanguage: 'th-TH',
    ...(post.meta?.description && { description: post.meta.description }),
    ...(image && { image: [image] }),
    datePublished: post.publishedAt || post.createdAt,
    dateModified: post.updatedAt,
    author:
      authors.length > 0
        ? authors.map((name) => ({ '@type': 'Person', name }))
        : { '@id': businessId(baseUrl) },
    publisher: { '@id': businessId(baseUrl) },
  }
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'หน้าแรก', item: `${baseUrl}/` },
      { '@type': 'ListItem', position: 2, name: `บทความ ${site.name}`, item: `${baseUrl}/posts` },
      { '@type': 'ListItem', position: 3, name: post.title, item: postUrl },
    ],
  }

  return (
    <article className="bg-white min-h-screen">
      <StructuredData data={articleSchema} />
      <StructuredData data={breadcrumbSchema} />
      <PageClient />

      {/* Allows redirects for valid pages too */}
      <PayloadRedirects disableNotFound url={url} />

      {draft && <LivePreviewListener />}

      <PostHero post={post} />

      <div className="bg-white">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <RichText
              className="prose prose-lg prose-gray max-w-none"
              data={post.content}
              enableGutter={false}
            />
            {post.relatedPosts && post.relatedPosts.length > 0 && (
              <RelatedPosts
                className="mt-12"
                docs={post.relatedPosts.filter((post) => typeof post === 'object') as Post[]}
              />
            )}
          </div>
        </div>
      </div>
    </article>
  )
}

export async function generateMetadata({ params: paramsPromise }: Args): Promise<Metadata> {
  const { slug = '' } = await paramsPromise
  const post = await queryPostBySlug({
    slug,
  })

  return generateMeta({ doc: post, pageType: 'post' })
}

const queryPostBySlug = cache(async ({ slug }: { slug: string }) => {
  const { isEnabled: draft } = await draftMode()

  const payload = await getPayload({ config: configPromise })

  const result = await payload.find({
    collection: 'posts',
    draft,
    limit: 1,
    overrideAccess: draft,
    pagination: false,
    where: {
      slug: {
        equals: slug,
      },
    },
  })

  return result.docs?.[0] || null
})
