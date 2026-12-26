import React from 'react'
import { Metadata } from 'next'
import { featureMetadata } from '@/utilities/featureMetadata'
import { generateMeta } from '@/utilities/generateMeta'
import ProductsPageClient from './page.client'

export default function ProductsPage() {
  return <ProductsPageClient />
}

export async function generateMetadata(): Promise<Metadata> {
  const metadata = await generateMeta({ doc: null, pageType: 'product', path: '/products' })
  return featureMetadata('products', metadata)
}
