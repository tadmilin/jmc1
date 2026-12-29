import { getServerSideURL } from '@/utilities/getURL'
import { itemImage } from '@/content/catalog/illustrations'
import { catalog, catalogEntries, catalogPath } from '@/content/catalog'

// Catalogue pages are generated from src/content/catalog. No <lastmod> — see pages-sitemap.xml.
export const dynamic = 'force-static'

export async function GET(): Promise<Response> {
  const SITE_URL = getServerSideURL()
  const paths = ['/catalog', ...catalog.map((g) => catalogPath(g))]

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${paths.map((p) => `  <url><loc>${SITE_URL}${p}</loc></url>`).join('\n')}
${catalogEntries.map(({ group, item }) => `  <url><loc>${SITE_URL}${catalogPath(group, item)}</loc><image:image><image:loc>${SITE_URL}${itemImage(item).src}</image:loc></image:image></url>`).join('\n')}
</urlset>`

  return new Response(sitemap, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
    },
  })
}
