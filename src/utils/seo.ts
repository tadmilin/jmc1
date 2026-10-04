import type { Category, Media, Product } from '@/payload-types'
import { site } from '@/content/site'
import { businessId } from '@/utils/organization-schema'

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

/** The effective selling price: sale price when it undercuts the regular price. 0 means "ask for price". */
export function currentPrice(product: Product): number {
  if (product.salePrice && product.salePrice > 0 && product.salePrice < product.price) {
    return product.salePrice
  }
  return product.price || 0
}

const availability: Record<NonNullable<Product['status']>, string> = {
  active: 'https://schema.org/InStock',
  out_of_stock: 'https://schema.org/OutOfStock',
  inactive: 'https://schema.org/Discontinued',
  discontinued: 'https://schema.org/Discontinued',
}

const condition: Record<string, string> = {
  new: 'https://schema.org/NewCondition',
  used: 'https://schema.org/UsedCondition',
  refurbished: 'https://schema.org/RefurbishedCondition',
  damaged: 'https://schema.org/DamagedCondition',
}

/**
 * Product JSON-LD. Most products are "สอบถามราคา" (price 0): Google requires `price` on every Offer, so an
 * unpriced product is emitted without `offers` rather than with an invalid one.
 */
export function generateProductSchema(product: Product, baseUrl: string): object {
  const url = `${baseUrl}/products/${encodeURIComponent(product.slug || '')}`
  const images = (product.images || [])
    .map((item) => absoluteMediaUrl(item.image as Media, baseUrl))
    .filter((u): u is string => !!u)
  const description = productSummary(product)
  const price = currentPrice(product)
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
    ...(price > 0 && {
      offers: {
        '@type': 'Offer',
        url,
        price,
        priceCurrency: 'THB',
        availability: availability[product.status || 'active'],
        itemCondition: condition[product.structuredData?.condition || 'new'],
        ...(product.structuredData?.priceValidUntil && {
          priceValidUntil: new Date(product.structuredData.priceValidUntil)
            .toISOString()
            .split('T')[0],
        }),
        seller: { '@id': businessId(baseUrl) },
        areaServed: site.address.district,
      },
    }),
  }
}
