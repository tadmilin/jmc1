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
import { fullAddress, site } from '@/content/site'
import { getShowcase } from '@/data/facebook'
import { getServerSideURL } from '@/utilities/getURL'

// หน้า Local SEO: ร้านวัสดุก่อสร้าง ใกล้ฉัน (English URL) — ใช้ section เดียวกับหน้าแรก
// HardwareStore JSON-LD มาจาก root layout; FAQPage มากับ <Faq /> ซึ่งแสดงคำถามจริงบนหน้า
// delivery photos come from the Facebook Page (src/data/facebook.ts)
export const revalidate = 300

export default async function ConstructionMaterialsNearMePage() {
  const { deliveries } = await getShowcase()

  return (
    <main id="main">
      <Hero />
      <BrandWall />
      <HowItWorks />
      <DeliveryGallery items={deliveries} />
      <CategoryBento />
      <ServiceArea />
      <ContactSection />
      <Faq />
      <FinalCta />
    </main>
  )
}

export async function generateMetadata(): Promise<Metadata> {
  const pageUrl = `${getServerSideURL()}/construction-materials-near-me`
  const title = 'ร้านวัสดุก่อสร้างใกล้ฉัน ตลิ่งชัน ปากซอยชักพระ 6 ส่งถึงหน้างาน | จงมีชัยค้าวัสดุ'
  const description = `ร้านวัสดุก่อสร้างใกล้ฉัน ${fullAddress} อิฐ หิน ปูน ทราย เหล็ก เสาเข็ม ประปา ไฟฟ้า สี ส่งถึงหน้างานด้วยรถของร้าน รอบตลิ่งชัน ปิ่นเกล้า จรัญฯ บางขุนนนท์ บรมราชชนนี สวนผัก บางพลัด ${site.hours.label} แอดไลน์ ${site.line.id} โทร ${site.phone.display}`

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
