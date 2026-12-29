'use client'
import React, { useState, useEffect } from 'react'
import { AddToQuote } from '@/components/catalog/QuoteList'
import { lineMessageUrl, site } from '@/content/site'
import { LineIcon } from '@/components/site/icons'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Media } from '@/components/Media'
import { Separator } from '@/components/ui/separator'
import { ArrowLeft, Share2 } from 'lucide-react'
import type { Product, Media as MediaType } from '@/payload-types'
import Link from 'next/link'
import Image from 'next/image'
import { steelExample } from '@/content/catalog/steel-example'
import { useRouter } from 'next/navigation'
import { PRODUCT_BUTTON_CONFIG } from '@/config/product-buttons'
import { resolveLinkUrl, addQueryParams, openUrl, type LinkData } from '@/utils/link-navigation'

// Type for product variant
type ProductVariant = {
  variantName: string
  variantPrice: number
  variantSalePrice?: number | null
  variantStock?: number | null
  variantSku?: string | null
  variantImages?:
    | {
        image: string | MediaType
        alt?: string | null
        id?: string | null
      }[]
    | null
  variantStatus?: ('active' | 'inactive' | 'out_of_stock') | null
  isDefault?: boolean | null
  id?: string | null
}

// Type for product image
type ProductImage = {
  image: string | MediaType
  alt?: string | null
  id?: string | null
}

interface ProductDetailClientProps {
  product: Product
}

// Select an active option only, keeping the store default first.
function pickDefaultVariant(product: Product): ProductVariant | null {
  if (!product.variants || product.variants.length === 0) return null
  const activeVariants = product.variants.filter((v) => v.variantStatus === 'active')
  return (
    activeVariants.find((v) => v.isDefault) ||
    activeVariants.sort((a, b) => (a.variantPrice || 0) - (b.variantPrice || 0))[0] ||
    null
  )
}

// Rendered on the server too, so crawlers that do not run JavaScript (AI answer engines) see the title,
// variants and description. JSON-LD for this page is emitted by the server component in page.tsx.
export default function ProductDetailClient({ product }: ProductDetailClientProps) {
  const router = useRouter()
  const [selectedImageIndex, setSelectedImageIndex] = useState(0)
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(() =>
    pickDefaultVariant(product),
  )

  // Reset image index when variant changes
  useEffect(() => {
    setSelectedImageIndex(0)
  }, [selectedVariant])

  const { title, description, shortDescription, images, categories, featured } = product
  const variants = product.variants?.filter((v) => v.variantStatus === 'active') ?? []
  const sku = selectedVariant?.variantSku || product.sku
  const name = [title, selectedVariant?.variantName, sku].filter(Boolean).join(' · ')
  const id =
    '/products/' +
    encodeURIComponent(product.slug || product.id) +
    (selectedVariant
      ? '#' + encodeURIComponent(selectedVariant.id || selectedVariant.variantName)
      : '')
  const currentImages = selectedVariant?.variantImages?.length
    ? selectedVariant.variantImages
    : images
  const sample = steelExample(title)
  function navigateToLink(linkData: LinkData | null | undefined) {
    const url = resolveLinkUrl(linkData, PRODUCT_BUTTON_CONFIG.defaults.quoteUrl)
    openUrl(
      addQueryParams(url, { productId: product.id, productName: name }),
      linkData?.newTab || false,
      router,
    )
  }
  const handleShare = async () => {
    if (navigator.share) {
      try {
        const shareText =
          shortDescription || (typeof description === 'string' ? description : title)
        await navigator.share({
          title: title,
          text: shareText,
          url: window.location.href,
        })
      } catch (error) {
        console.log('Error sharing:', error)
      }
    } else {
      // Fallback: copy to clipboard
      try {
        await navigator.clipboard.writeText(window.location.href)
      } catch {
        window.prompt('คัดลอกลิงก์นี้', window.location.href)
        return
      }
      alert('คัดลอกลิงก์แล้ว!')
    }
  }

  return (
    <main id="main" className="min-h-screen bg-white">
      <div className="container mx-auto px-4 py-8">
        {/* Back Button */}
        <div className="mb-6">
          <Link href="/products">
            <Button
              variant="outline"
              className="gap-2 bg-white border-2 border-blue-500 text-blue-600 hover:bg-blue-50 hover:border-blue-600 hover:text-blue-700 shadow-md hover:shadow-lg transition-all duration-200 font-medium px-4 py-2 rounded-lg"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">กลับไปหน้าสินค้า</span>
              <span className="sm:hidden">กลับ</span>
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
          {/* Image Gallery */}
          <div className="min-w-0 space-y-4">
            {/* Main Image */}
            <div className="aspect-square overflow-hidden rounded-2xl bg-gray-100">
              {currentImages && currentImages.length > 0 ? (
                <Media
                  resource={currentImages[selectedImageIndex]?.image as MediaType}
                  size="600px"
                  className="w-full h-full bg-white"
                  imgClassName="h-full w-full object-contain"
                  alt={title}
                />
              ) : sample ? (
                <figure className="flex h-full flex-col items-center justify-center gap-3 rounded-2xl border border-hairline bg-white p-5">
                  <Image
                    src={sample}
                    alt={'ภาพตัวอย่างรูปทรง ' + title}
                    width={440}
                    height={360}
                    unoptimized
                    priority
                    className="min-h-0 w-full flex-1 object-contain"
                  />
                  <figcaption className="text-center text-sm text-stone-600">
                    ภาพตัวอย่างรูปทรง · ตรวจขนาดและเกรดตามชื่อสินค้า
                  </figcaption>
                </figure>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400">
                  <div className="text-center">
                    <div className="w-24 h-24 mx-auto mb-4 opacity-50">
                      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1}
                          d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                        />
                      </svg>
                    </div>
                    <p>ไม่มีรูปภาพ</p>
                  </div>
                </div>
              )}
            </div>

            {/* Thumbnail Images */}
            {currentImages && currentImages.length > 1 && (
              <div className="flex gap-2 overflow-x-auto">
                {currentImages.map((imageItem: ProductImage, index: number) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImageIndex(index)}
                    className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-colors ${
                      selectedImageIndex === index
                        ? 'border-blue-500'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <Media
                      resource={imageItem.image as MediaType}
                      size="80px"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="min-w-0 space-y-6">
            {/* Categories */}
            {categories && categories.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {categories.map((category, index) => {
                  if (typeof category === 'object') {
                    return (
                      <Badge key={index} variant="secondary">
                        {category.title}
                      </Badge>
                    )
                  }
                  return null
                })}
              </div>
            )}

            {/* Title */}
            <div>
              <h1 className="break-words text-3xl font-bold text-gray-900 mb-2">{title}</h1>
              {featured && (
                <Badge variant="default" className="bg-yellow-500 hover:bg-yellow-600">
                  สินค้าแนะนำ
                </Badge>
              )}
            </div>

            {sku && <p className="break-all font-mono text-sm">SKU {sku}</p>}
            {shortDescription && (
              <p className="text-lg text-gray-700 leading-relaxed">{shortDescription}</p>
            )}
            {variants.length > 0 && (
              <div className="space-y-3">
                <h2 className="font-semibold">เลือกรุ่นหรือขนาด</h2>
                <div className="flex flex-wrap gap-2">
                  {variants.map((v, i) => (
                    <button
                      key={v.id || i}
                      type="button"
                      aria-pressed={selectedVariant === v}
                      onClick={() => setSelectedVariant(v)}
                      className="min-h-11 max-w-full break-words rounded-lg border border-hairline px-4 py-2 text-left aria-pressed:border-signal aria-pressed:bg-concrete aria-pressed:text-signal"
                    >
                      {v.variantName}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="rounded-2xl border border-hairline bg-paper p-4">
              <h2 className="text-lg font-semibold">เช็กราคาและค่าจัดส่งกับร้าน</h2>
              <p className="mt-2 text-sm leading-6 text-stone-600">
                แจ้งจำนวนและจุดส่งใน LINE หรือเก็บรายการอื่นเพิ่มเพื่อขอราคาพร้อมกัน
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <a
                  href={lineMessageUrl('ขอเช็กราคาและของ ' + name)}
                  className="btn btn-line rounded-xl px-4"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <LineIcon className="size-5" />
                  ถามราคาทาง LINE
                </a>
                <AddToQuote id={id} name={name} />
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-4 text-sm font-semibold text-signal">
                <a href={site.phone.href} className="py-2">
                  โทร {site.phone.display}
                </a>
                {product.quoteButton?.enabled && (
                  <button
                    type="button"
                    className="py-2"
                    onClick={() => navigateToLink(product.quoteButton?.quoteLink)}
                  >
                    {product.quoteButton.label || 'ขอใบเสนอราคา'}
                  </button>
                )}
                <button
                  type="button"
                  className="inline-flex items-center gap-1 py-2"
                  onClick={handleShare}
                >
                  <Share2 size={15} />
                  แชร์สินค้า
                </button>
              </div>
            </div>

            <Separator />

            {/* Full Description */}
            {description && (
              <div className="space-y-3">
                <h3 className="font-semibold text-gray-900">รายละเอียดสินค้า</h3>
                <div
                  className="prose prose-gray max-w-none"
                  dangerouslySetInnerHTML={{ __html: description }}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
