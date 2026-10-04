import type { MetadataRoute } from 'next'
import { getServerSideURL } from '@/utilities/getURL'

// /_next/ must stay crawlable: it serves the CSS, JS and /_next/image files Google needs to render pages.
// Several pages (/products, /categories, category pages, CMS blocks) load their lists in the browser from
// /api/public/* and /api/posts, so those stay open too, as do product images (/api/media/file/), which
// Google Images has indexed. The rest of /api/ is closed — the longer Allow rule wins over Disallow: /api/.
const allow = [
  '/',
  '/api/public/',
  '/api/posts',
  '/api/media/file/',
  '/api/collections/media/file/',
]
// /search stays crawlable so crawlers can read its noindex tag.
const disallow = ['/admin/', '/api/', '/next/']

// Search and answer-engine crawlers, listed so the intent is explicit. A crawler that matches a named
// group ignores the `*` group, so each group carries the full allow/disallow list.
const answerEngines = [
  'Googlebot',
  'Bingbot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'GPTBot',
  'PerplexityBot',
  'Perplexity-User',
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'Google-Extended',
  'Applebot',
  'Applebot-Extended',
]

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getServerSideURL()

  return {
    rules: [
      { userAgent: answerEngines, allow, disallow },
      { userAgent: '*', allow, disallow },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  }
}
