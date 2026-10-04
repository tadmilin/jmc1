import { getServerSideURL } from '@/utilities/getURL'
import { catalog, catalogEntries, catalogPath } from '@/content/catalog'

// Catalogue pages are generated from src/content/catalog. No <lastmod> — see pages-sitemap.xml.
export async function GET(): Promise<Response> {
  const SITE_URL = getServerSideURL()
  const paths = [
    '/catalog',
    ...catalog.map((g) => catalogPath(g)),
    ...catalogEntries.map(({ group, item }) => catalogPath(group, item)),
  ]

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((p) => `  <url><loc>${SITE_URL}${p}</loc></url>`).join('\n')}
</urlset>`

  return new Response(sitemap, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
    },
  })
}
