import type { Metadata } from 'next'
import { site } from '@/content/site'

type Feature = 'home-design' | 'color-match' | 'calculator' | 'catalog' | 'products'

export function featureMetadata(feature: Feature, metadata: Metadata): Metadata {
  const title = metadata.title ?? site.name
  const description = metadata.description ?? site.seo.description
  const base = `https://${site.domain}`
  const url = `${base}/${feature}`
  const image = feature === 'products' ? 'catalog' : feature
  const images = [
    {
      url: `${base}/images/share/${image}.jpg`,
      type: 'image/jpeg',
      width: 1200,
      height: 630,
      alt: typeof title === 'string' ? title : site.name,
    },
  ]

  return {
    ...metadata,
    alternates: { ...metadata.alternates, canonical: url },
    openGraph: {
      title,
      description,
      type: 'website',
      siteName: site.name,
      locale: 'th_TH',
      url,
      images,
    },
    twitter: { title, description, card: 'summary_large_image', images },
  }
}
