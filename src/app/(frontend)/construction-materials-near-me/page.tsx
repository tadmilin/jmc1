import React from 'react'
import type { Metadata } from 'next'
import { BrandWall } from '@/components/home/BrandWall'
import { CategoryBento } from '@/components/home/CategoryBento'
import { ContactSection } from '@/components/home/ContactSection'
import { DeliveryGallery } from '@/components/home/DeliveryGallery'
import { FinalCta } from '@/components/home/FinalCta'
import { Hero } from '@/components/home/Hero'
import { HowItWorks } from '@/components/home/HowItWorks'
import { ServiceArea } from '@/components/home/ServiceArea'
import { Faq } from '@/components/home/Faq'
import { nearbyFaq } from '@/content/faq'
import { site } from '@/content/site'
import { getShowcase } from '@/data/facebook'
import { getServerSideURL } from '@/utilities/getURL'

export const revalidate = 300

export default async function ConstructionMaterialsNearMePage() {
  const { deliveries } = await getShowcase()

  return (
    <main id="main">
      <Hero nearby />
      <ServiceArea />
      <BrandWall />
      <HowItWorks />
      <DeliveryGallery items={deliveries} />
      <CategoryBento />
      <ContactSection />
      <Faq items={nearbyFaq} title="ก่อนเดินทางมาร้าน" />
      <FinalCta />
    </main>
  )
}

export async function generateMetadata(): Promise<Metadata> {
  const pageUrl = `${getServerSideURL()}/construction-materials-near-me`
  const title = `ร้านวัสดุก่อสร้างใกล้ฉัน | แผนที่และเวลาเปิดร้าน ${site.address.short}`
  const description = `ดูเส้นทางไป${site.name} ${site.address.short} เช็กระยะทางและเวลาเดินทางด้วย Google Maps ${site.hours.label} โทร ${site.phone.display}`

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      locale: 'th_TH',
      type: 'website',
      url: pageUrl,
      images: [{ url: `${getServerSideURL()}${site.seo.ogImage}`, width: 1200, height: 630 }],
    },
    alternates: {
      canonical: pageUrl,
    },
  }
}
