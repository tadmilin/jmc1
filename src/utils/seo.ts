import type { Category, Media, Product } from '@/payload-types'

/**
 * Absolute URL for a Payload media document. Media is served by /api/media/file/<filename>
 * (private R2 bucket behind src/app/api/media/file/[filename]/route.ts), so relative URLs get the site origin
 * and a bare filename maps to that route.
 */
export function absoluteMediaUrl(
  resource: Media | string | null | undefined,
  baseUrl: string,
): string | undefined {
  if (!resource || typeof resource !== 'object') return undefined
  const url = resource.url
  if (url && /^https?:\/\//.test(url)) return url
  if (url && url.startsWith('/')) return `${baseUrl}${url}`
  if (resource.filename) return `${baseUrl}/api/media/file/${encodeURIComponent(resource.filename)}`
  return undefined
}

/** Plain text from a product description, which is either an HTML string (CSV import) or Lexical JSON. */
export function richTextToPlain(value: unknown): string {
  if (!value) return ''
  if (typeof value === 'string') {
    return value
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  }
  const parts: string[] = []
  const walk = (node: unknown) => {
    if (!node || typeof node !== 'object') return
    const n = node as { text?: unknown; children?: unknown[]; root?: unknown }
    if (typeof n.text === 'string') parts.push(n.text)
    if (n.root) walk(n.root)
    if (Array.isArray(n.children)) n.children.forEach(walk)
  }
  walk(value)
  return parts.join(' ').replace(/\s+/g, ' ').trim()
}

export function productSummary(product: Product): string {
  const short = product.shortDescription?.replace(/\s+/g, ' ').trim()
  return short || richTextToPlain(product.description)
}

export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return text.substring(0, maxLength - 1).trim() + '…'
}

// Product pages invite a quote. The CMS defaults do not establish a live offer.
export function generateProductSchema(product: Product, baseUrl: string): object {
  const url = `${baseUrl}/products/${encodeURIComponent(product.slug || '')}`
  const images = (product.images || [])
    .map((item) => absoluteMediaUrl(item.image as Media, baseUrl))
    .filter((u): u is string => !!u)
  const description = productSummary(product)
  const category = product.categories?.find((c): c is Category => typeof c === 'object')

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${url}#product`,
    name: product.title,
    url,
    ...(description && { description: truncateText(description, 5000) }),
    ...(images.length > 0 && { image: images }),
    ...(product.sku && { sku: product.sku }),
    ...(product.structuredData?.gtin && { gtin: product.structuredData.gtin }),
    ...(product.structuredData?.mpn && { mpn: product.structuredData.mpn }),
    ...(product.structuredData?.model && { model: product.structuredData.model }),
    ...(product.structuredData?.brand && {
      brand: { '@type': 'Brand', name: product.structuredData.brand },
    }),
    ...(category && { category: category.title }),
  }
}
