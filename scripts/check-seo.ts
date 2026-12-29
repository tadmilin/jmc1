// Run after pnpm build with pnpm exec tsx scripts/check-seo.ts. No network or database.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { load } from 'cheerio'
import { publishedAboutBlocks } from '../src/app/(frontend)/[slug]/ShopPageIntro'
import { serviceAreas } from '../src/content/areas'
import { catalog, catalogEntries, catalogPath, itemFaq } from '../src/content/catalog'
import { itemImage } from '../src/content/catalog/illustrations'
import { nearbyFaq } from '../src/content/faq'
import { site } from '../src/content/site'
import type { Page } from '../src/payload-types'

const near = '/construction-materials-near-me'
const paths = new Set([
  '/',
  near,
  '/catalog',
  '/products',
  '/categories',
  '/posts',
  '/contact',
  '/calculator',
  '/color-match',
  '/home-design',
  ...serviceAreas.map(({ slug }) => '/service-areas/' + slug),
  ...catalog.map((group) => catalogPath(group)),
  ...catalogEntries.map(({ group, item }) => catalogPath(group, item)),
])
const links = new Map<string, Set<string>>()
const entries = new Map(
  catalogEntries.map((entry) => [catalogPath(entry.group, entry.item), entry]),
)
const catalogueMap = readFileSync('.next/server/app/catalog-sitemap.xml.body', 'utf8')
const full = readFileSync('.next/server/app/llms-full.txt.body', 'utf8')
const titles = new Set<string>()
const descriptions = new Set<string>()
const headings = new Set<string>()

for (const path of paths) {
  const file = path === '/' ? '/index' : path
  const $ = load(readFileSync(`.next/server/app${file}.html`, 'utf8'))
  const meta = (key: string) =>
    $(`meta[property="${key}"],meta[name="${key}"]`).attr('content')?.trim()
  const title = $('title').first().text().trim()
  const description = meta('description')
  const h1 = $('h1').text().trim()
  assert.equal($('h1').length, 1, path)
  assert.ok(h1 && !headings.has(h1), `${path} H1: ${h1}`)
  assert.ok(title && !titles.has(title), `${path} title: ${title}`)
  assert.ok(description && !descriptions.has(description), `${path} description`)
  headings.add(h1)
  titles.add(title)
  descriptions.add(description)
  assert.doesNotMatch(meta('robots') ?? '', /noindex/i, path)
  assert.equal($('link[rel="canonical"]').length, 1, path)
  const canonical = new URL($('link[rel="canonical"]').attr('href')!)
  assert.equal(canonical.pathname, path)
  assert.equal(new URL(meta('og:url')!).href, canonical.href, path)
  for (const key of ['og', 'twitter']) {
    assert.equal(meta(key + ':title'), title, path)
    assert.equal(meta(key + ':description'), description, path)
    assert.ok(meta(key + ':image'), path)
  }
  assert.equal(meta('twitter:image'), meta('og:image'), path)
  const entry = entries.get(path)
  if (entry) {
    const image = itemImage(entry.item)
    const url = new URL(image.src, canonical).href
    assert.equal(meta('og:image'), url, path)
    assert.equal($('main figure img').first().attr('alt'), image.alt, path)
    assert.equal($('main figure img').first().attr('src'), image.src, path)
    assert(
      catalogueMap.includes(
        '<loc>' + canonical.href + '</loc><image:image><image:loc>' + url + '</image:loc>',
      ),
      path,
    )
    assert(full.includes('(' + canonical.href + ')') && full.includes('(' + url + ')'), path)
    const schema = $('script[type="application/ld+json"]')
      .toArray()
      .flatMap((el) => JSON.parse($(el).text()))
    const page = schema.find((s) => s['@type'] === 'ItemPage')
    assert.equal(page?.image, url, path)
    assert.equal(page.about.name, entry.item.name, path)
    assert($('main').text().includes(entry.item.desc), path)
    const questions = schema.find((s) => s['@type'] === 'FAQPage')?.mainEntity
    const faq = itemFaq(entry)
    assert.equal(questions?.length, faq.length, path)
    for (const [i, { q, a }] of faq.entries()) {
      assert.equal(questions[i].name, q, path)
      assert.equal(questions[i].acceptedAnswer.text, a, path)
      assert($('details').text().includes(q) && $('details').text().includes(a), path)
    }
  }

  const targets = new Set<string>()
  for (const a of $('a[href]').toArray()) {
    const url = new URL(a.attribs.href!, canonical)
    if (url.origin !== canonical.origin && url.hostname !== site.domain) continue
    const target = url.pathname
    if (target.startsWith('/catalog/') || target.startsWith('/service-areas/')) {
      assert.ok(paths.has(target), `${path} -> ${target}`)
    }
    if (paths.has(target)) targets.add(target)
  }
  links.set(path, targets)

  if (path === near) {
    assert.ok($('.delivery-hero a[href="#service-area"]').length && $('#service-area').length)
    assert.equal(
      $('.delivery-hero a[href*="google.com/maps/dir"]').attr('href'),
      site.maps.directionsUrl,
    )
    const faq = $('script[type="application/ld+json"]')
      .toArray()
      .map((el) => JSON.parse($(el).text()))
      .find((data) => data['@type'] === 'FAQPage')
    assert.equal(faq?.mainEntity.length, nearbyFaq.length)
    nearbyFaq.forEach(({ q, a }, i) => {
      assert.equal(faq.mainEntity[i].name, q)
      assert.equal(faq.mainEntity[i].acceptedAnswer.text, a)
      assert.ok($('details').text().includes(q) && $('details').text().includes(a))
    })
  }
}

const found = new Set(['/'])
for (const path of found) for (const link of links.get(path)!) found.add(link)
assert.deepEqual(
  [...paths].filter((path) => !found.has(path)),
  [],
  'Unreachable from home',
)

// Only discard the one empty About page placeholder. Editorial changes must survive.
const about = (text: string, enableLink = false): Page['layout'] => [
  {
    blockType: 'content',
    columns: [
      {
        enableLink,
        richText: {
          root: {
            type: 'root',
            version: 1,
            direction: null,
            format: '',
            indent: 0,
            children: [{ type: 'paragraph', version: 1, children: [{ type: 'text', text }] }],
          },
        },
      },
    ],
  },
]
const sample = 'ข้อความทำ SEO'
const code = { blockType: 'code' as const, code: '<div></div>' }
const edited = [...about(sample + ' เพิ่มเติม'), ...about(sample, true), ...about('ร้าน')]
assert.deepEqual(publishedAboutBlocks(about(sample)), [])
assert.deepEqual(publishedAboutBlocks([...about(sample), code]), [code])
assert.deepEqual(publishedAboutBlocks([code, ...about(sample), ...edited]), [code, ...edited])
console.log(
  paths.size,
  'pages OK: headings, metadata, sharing, links, local FAQ and CMS placeholder',
)
