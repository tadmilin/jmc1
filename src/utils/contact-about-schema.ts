import { getServerSideURL } from '@/utilities/getURL'
import { site } from '@/content/site'
import { businessDescription, businessId, websiteId } from '@/utils/organization-schema'

/**
 * ContactPage / AboutPage structured data. The business facts live on the HardwareStore entity emitted by
 * the root layout (src/utils/organization-schema.ts); these pages only point at it by `@id`.
 */
export function generateContactPageSchema() {
  const baseUrl = getServerSideURL()

  return {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: `ติดต่อ${site.name}`,
    description: `ช่องทางติดต่อร้านวัสดุก่อสร้าง${site.name} ${site.address.short} โทร ${site.phone.display} LINE ${site.line.id} ${site.hours.label}`,
    url: `${baseUrl}/contact`,
    inLanguage: 'th-TH',
    isPartOf: { '@id': websiteId(baseUrl) },
    mainEntity: { '@id': businessId(baseUrl) },
  }
}

export function generateAboutPageSchema() {
  const baseUrl = getServerSideURL()

  return {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: `เกี่ยวกับ${site.name}`,
    description: businessDescription,
    url: `${baseUrl}/aboutus`,
    inLanguage: 'th-TH',
    isPartOf: { '@id': websiteId(baseUrl) },
    mainEntity: { '@id': businessId(baseUrl) },
  }
}

/**
 * Helper function to generate all schemas for a page
 */
export function generatePageSchemas(pageType: 'contact' | 'about') {
  return pageType === 'contact' ? [generateContactPageSchema()] : [generateAboutPageSchema()]
}
