import type { Metadata } from 'next'

import type { Category, Media, Page, Post, Product } from '../payload-types'

import { site } from '@/content/site'
import { steelExample } from '@/content/catalog/steel-example'
import { absoluteMediaUrl, productSummary, truncateText } from '@/utils/seo'
import { getServerSideURL } from './getURL'

type PageType = 'home' | 'page' | 'product' | 'category' | 'post'
type Doc = Partial<Page> | Partial<Post> | Partial<Product> | Partial<Category>

// route จริงมี base path ตาม collection (product→/products/{slug}, category→/categories/{slug}, post→/posts/{slug})
// ต้องเติม prefix ตาม pageType ไม่งั้น canonical จะชี้ไปหน้าที่ไม่มีอยู่จริง (404)
const pathPrefixByType: Partial<Record<PageType, string>> = {
  product: '/products',
  category: '/categories',
  post: '/posts',
}

/** Titles for listing pages, which have no CMS doc. */
const listingTitles: Partial<Record<PageType, string>> = {
  product: `สินค้าวัสดุก่อสร้างทั้งหมด | ${site.name} ตลิ่งชัน`,
  category: `หมวดสินค้าวัสดุก่อสร้าง | ${site.name} ตลิ่งชัน ปากซอยชักพระ 6`,
  post: `บทความความรู้งานก่อสร้างและซ่อมบ้าน | ${site.name}`,
}

const listingDescriptions: Partial<Record<PageType, string>> = {
  product: `รวมสินค้าวัสดุก่อสร้างของ${site.name} อิฐ หิน ปูน ทราย เหล็ก เสาเข็ม ท่อประปา อุปกรณ์ไฟฟ้า สี ร้านอยู่${site.address.short} สอบถามราคาทาง LINE ${site.line.id} โทร ${site.phone.display}`,
  category: `เลือกดูวัสดุก่อสร้างตามหมวด อิฐ หิน ปูน ทราย เหล็ก ประปา ไฟฟ้า สี ไม้ ประตู เคมีภัณฑ์ จาก${site.name} ${site.address.short} ส่งถึงหน้างานรอบตลิ่งชัน`,
  post: `บทความความรู้เรื่องวัสดุก่อสร้าง การเลือกใช้ และการคำนวณปริมาณ จาก${site.name} ร้านวัสดุก่อสร้าง${site.address.short}`,
}

const contactTail = `สอบถามราคาทาง LINE ${site.line.id} โทร ${site.phone.display}`

function docTitle(doc: Doc | null): string | undefined {
  const meta = doc && 'meta' in doc ? doc.meta : undefined
  const title = meta?.title || (typeof doc?.title === 'string' ? doc.title : undefined)
  return title?.trim() || undefined
}

function buildTitle(doc: Doc | null, pageType: PageType): string {
  const base = docTitle(doc)
  if (!base) return listingTitles[pageType] ?? site.seo.title
  // CMS meta titles from the SEO plugin already end with the shop name — don't append it twice
  if (base.includes(site.name)) return base

  switch (pageType) {
    case 'product':
      return `${base} | ${site.name} ตลิ่งชัน`
    case 'category':
      return `หมวด${base} | ${site.name} ตลิ่งชัน ปากซอยชักพระ 6`
    case 'post':
      return `${base} | บทความ ${site.name}`
    default:
      return `${base} | ${site.name} ร้านวัสดุก่อสร้าง ตลิ่งชัน`
  }
}

function buildDescription(doc: Doc | null, pageType: PageType): string {
  const meta = doc && 'meta' in doc ? doc.meta : undefined
  if (meta?.description?.trim()) return meta.description.trim()

  const name = typeof doc?.title === 'string' ? doc.title : undefined
  if (!doc || !name) return listingDescriptions[pageType] ?? site.seo.description

  switch (pageType) {
    case 'product': {
      const summary = productSummary(doc as Product).replace(
        /^💡\s*ราคาพิเศษ\s*สอบถามได้\s*โทร\s*[\d-]+\s*(คุณลักษณะสำคัญ\s*)?/,
        '',
      )
      return summary
        ? `${truncateText(summary.startsWith(name) ? summary : name + ' · ' + summary, 120)} ${site.name} ${site.address.short} ${contactTail}`
        : `${name} จาก${site.name} ร้านวัสดุก่อสร้าง${site.address.short} ส่งถึงหน้างานรอบตลิ่งชัน ${contactTail}`
    }
    case 'category': {
      const intro = (doc as Category).description?.trim()
      return intro
        ? `${truncateText(intro, 110)} ${site.name} ${site.address.short} ${contactTail}`
        : `รวมสินค้าหมวด${name} จาก${site.name} ร้านวัสดุก่อสร้าง${site.address.short} ส่งถึงหน้างานรอบตลิ่งชัน ${contactTail}`
    }
    case 'post': {
      const excerpt = (doc as Post).excerpt?.trim()
      return excerpt
        ? truncateText(excerpt, 160)
        : `${name} บทความจาก${site.name} ร้านวัสดุก่อสร้าง${site.address.short}`
    }
    default:
      return `${name} ${site.name} ร้านวัสดุก่อสร้าง${site.address.short} ${site.hours.label} ${contactTail}`
  }
}

/** Share image: the doc's own image when it has one, else the 1200×630 photo used for link previews. */
function buildImage(doc: Doc | null, pageType: PageType, baseUrl: string) {
  const candidates: (Media | string | null | undefined)[] = []
  if (doc) {
    if ('meta' in doc && doc.meta && 'image' in doc.meta) candidates.push(doc.meta.image)
    if (pageType === 'product') {
      const product = doc as Partial<Product>
      candidates.push(product.openGraph?.image, product.images?.[0]?.image)
    }
    if (pageType === 'post') candidates.push((doc as Partial<Post>).heroImage)
    if (pageType === 'category') candidates.push((doc as Partial<Category>).image)
  }

  for (const c of candidates) {
    const url = absoluteMediaUrl(c as Media, baseUrl)
    if (url && typeof c === 'object' && c) {
      return {
        url,
        width: c.width || undefined,
        height: c.height || undefined,
        alt: c.alt || docTitle(doc),
      }
    }
  }
  const sample = pageType === 'product' && doc?.title && steelExample(doc.title)
  if (sample) return { url: baseUrl + sample, alt: 'ภาพตัวอย่างรูปทรง ' + docTitle(doc) }
  return { url: `${baseUrl}${site.seo.ogImage}`, width: 1200, height: 630, alt: site.seo.title }
}

export const generateMeta = async (args: {
  doc: Doc | null
  pageType?: PageType
  // path override สำหรับหน้า listing ที่ไม่มี doc (เช่น /posts, /categories) — กัน canonical fallback ไปหน้าแรก
  path?: string
}): Promise<Metadata> => {
  const { doc, pageType = 'page', path } = args
  const baseUrl = getServerSideURL()

  const title = buildTitle(doc, pageType)
  const description = buildDescription(doc, pageType).replace(/\s+/g, ' ').trim()
  const image = buildImage(doc, pageType, baseUrl)

  // canonical — 'home' slug maps to root, not /home
  const prefix = pathPrefixByType[pageType] ?? ''
  const slug = doc?.slug
  const relativePath = path
    ? path
    : Array.isArray(slug)
      ? `${prefix}/${slug.join('/')}`
      : slug && slug !== 'home'
        ? `${prefix}/${slug}`
        : ''
  const canonicalUrl = relativePath ? `${baseUrl}${relativePath}` : `${baseUrl}/`

  const post = pageType === 'post' ? (doc as Partial<Post> | null) : null

  return {
    title,
    description,
    keywords: [docTitle(doc), site.seo.keywords].filter(Boolean).join(', '),
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: site.name,
      locale: 'th_TH',
      images: [image],
      ...(post
        ? {
            type: 'article',
            publishedTime: post.publishedAt || post.createdAt,
            modifiedTime: post.updatedAt,
          }
        : { type: 'website' }),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image.url],
    },
  }
}
