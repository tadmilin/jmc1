import { getServerSideURL } from '@/utilities/getURL'

// Code-owned and CMS pages that exist at fixed paths. No <lastmod>: these pages have no reliable
// modified date, and a lastmod that always says "now" teaches Google to ignore the field.
// /search is left out on purpose — it is noindex.
const paths = [
  '/',
  '/construction-materials-near-me',
  '/products',
  '/categories',
  '/posts',
  '/contact',
  '/aboutus',
  '/quotation',
  '/catalogs',
  '/calculator',
  '/color-match',
  '/home-design',
]

export async function GET() {
  const SITE_URL = getServerSideURL()

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((p) => `  <url><loc>${SITE_URL}${p}</loc></url>`).join('\n')}
</urlset>`

  return new Response(sitemapXml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  })
}
