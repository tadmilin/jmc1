import { getServerSideURL } from '@/utilities/getURL'
import { serviceAreas } from '@/content/areas'

// Area pages are generated from src/content/areas.ts. No <lastmod> — see pages-sitemap.xml.
export async function GET(): Promise<Response> {
  const SITE_URL = getServerSideURL()

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${serviceAreas.map((area) => `  <url><loc>${SITE_URL}/service-areas/${area.slug}</loc></url>`).join('\n')}
</urlset>`

  return new Response(sitemap, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
    },
  })
}
