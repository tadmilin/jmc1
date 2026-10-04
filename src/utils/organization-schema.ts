import { getServerSideURL } from '@/utilities/getURL'
import { serviceAreas } from '@/content/areas'
import { catalog, catalogPath } from '@/content/catalog'
import { deliveries } from '@/content/deliveries'
import { site } from '@/content/site'

/**
 * The shop as one schema.org entity. Every other JSON-LD block (contact, about, area services, products)
 * points at it with `{ '@id': businessId() }` instead of repeating NAP, so search engines and answer
 * engines see one consistent business. All facts come from src/content/site.ts and areas.ts.
 */
export const businessId = (baseUrl: string = getServerSideURL()) => `${baseUrl}/#hardware-store`
export const websiteId = (baseUrl: string = getServerSideURL()) => `${baseUrl}/#website`

const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export const businessDescription = `${site.name} ร้านวัสดุก่อสร้างที่${site.address.short} กรุงเทพฯ ประสบการณ์มากกว่า ${site.facts.years} ปี ขายอิฐ หิน ปูน ทราย เหล็ก เสาเข็ม ท่อประปา อุปกรณ์ไฟฟ้า และสี เป็นศูนย์ผสมสี TOA Color World ส่งของถึงหน้างานด้วยรถของร้านเอง (รถกระบะ รถ 6 ล้อ รถเครน) รอบตลิ่งชันในรัศมีกว่า ${site.facts.deliveryRadiusKm} กม. ${site.hours.label}`

/**
 * HardwareStore (LocalBusiness) structured data, emitted once per page from the root layout.
 */
export function generateOrganizationSchema() {
  const baseUrl = getServerSideURL()

  return {
    '@context': 'https://schema.org',
    '@type': 'HardwareStore',
    '@id': businessId(baseUrl),
    name: site.name,
    alternateName: [site.shortName, `${site.name} ตลิ่งชัน`],
    description: businessDescription,
    slogan: site.tagline,
    url: `${baseUrl}/`,
    logo: {
      '@type': 'ImageObject',
      url: `${baseUrl}/jmc-og-image.svg`,
      width: 600,
      height: 314,
    },
    image: [
      `${baseUrl}${site.seo.ogImage}`,
      ...deliveries.slice(0, 4).map((d) => `${baseUrl}${d.src}`),
    ],
    telephone: site.phone.e164,
    email: 'tadeyes1@gmail.com',
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: site.phone.e164,
      contactType: 'sales',
      areaServed: 'TH',
      availableLanguage: ['th'],
    },
    address: {
      '@type': 'PostalAddress',
      streetAddress: `${site.address.street} ${site.address.subdistrict}`,
      addressLocality: site.address.district,
      addressRegion: site.address.province,
      postalCode: site.address.postalCode,
      addressCountry: 'TH',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: site.geo.lat,
      longitude: site.geo.lng,
    },
    hasMap: site.maps.shareUrl,
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: site.hours.days.map((d) => dayNames[d]),
        opens: site.hours.opens,
        closes: site.hours.closes,
      },
    ],
    priceRange: '฿฿',
    currenciesAccepted: 'THB',
    areaServed: serviceAreas.map((a) => ({
      '@type': 'Place',
      name: a.fullName,
      url: `${baseUrl}/service-areas/${a.slug}`,
      ...(a.slug === 'talingchan' && { sameAs: 'https://www.wikidata.org/wiki/Q2368578' }),
    })),
    knowsAbout: [
      ...catalog.map((g) => g.name),
      'การคำนวณปริมาณสีทาบ้าน',
      'การส่งวัสดุก่อสร้างถึงหน้างาน',
    ],
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'สินค้าวัสดุก่อสร้าง',
      url: `${baseUrl}/catalog`,
      itemListElement: catalog.map((g) => ({
        '@type': 'OfferCatalog',
        name: g.name,
        url: `${baseUrl}${catalogPath(g)}`,
      })),
    },
    makesOffer: [
      {
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: 'ส่งวัสดุก่อสร้างถึงหน้างาน',
          description: `ส่งด้วยรถของร้าน รถกระบะ รถ 6 ล้อ และรถเครน รอบตลิ่งชันในรัศมีกว่า ${site.facts.deliveryRadiusKm} กม.`,
        },
      },
      {
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: 'ผสมสีตามสั่ง TOA Color World',
        },
      },
    ],
    foundingDate: '1990',
    founder: { '@type': 'Person', name: 'คุณทัด จงมีชัย' },
    sameAs: [site.facebook, 'https://page.line.me/308aoxno', site.maps.shareUrl],
  }
}

/**
 * WebSite structured data. `publisher` points at the HardwareStore entity above.
 */
export function generateWebSiteSchema() {
  const baseUrl = getServerSideURL()

  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': websiteId(baseUrl),
    name: site.name,
    alternateName: site.shortName,
    url: `${baseUrl}/`,
    description: site.seo.description,
    publisher: { '@id': businessId(baseUrl) },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${baseUrl}/catalog?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
    inLanguage: 'th-TH',
  }
}

/**
 * Generates BreadcrumbList structured data
 */
export function generateBreadcrumbSchema(
  breadcrumbs: Array<{ name: string; url: string }>,
): object {
  if (breadcrumbs.length === 0) return {}

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: crumb.url,
    })),
  }
}

/** FAQPage structured data. Only use it for questions that are also visible on the same page. */
export function generateFaqSchema(items: { q: string; a: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  }
}
