// Run after pnpm build with pnpm exec tsx scripts/check-home.ts.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { load } from 'cheerio'
import { brands } from '../src/content/brands'
import { deliveryPosters, promos } from '../src/content/promos'
import { lineMessageUrl, site } from '../src/content/site'
import { mergeShowcase } from '../src/data/facebook'

const featured = [
  'materials-delivery',
  'tpi-cement',
  'boards-plywood',
  'shop-steel',
  'shop-bricks',
  'shop-aggregate',
]
assert.deepEqual(
  promos.slice(0, featured.length).map((p) => p.src),
  featured.map((name) => `/images/promos/${name}.webp`),
)
const post = { ...promos[0]!, src: 'https://example.com/promo.webp' }
for (const posts of [[], [post]]) {
  const row = mergeShowcase({ deliveries: [], promos: posts }).promos
  assert.deepEqual(row, [...promos, ...posts, ...deliveryPosters])
  assert.equal(new Set(row.map((p) => p.src)).size, row.length)
}

for (const page of ['index', 'construction-materials-near-me']) {
  const $ = load(readFileSync(`.next/server/app/${page}.html`, 'utf8'))
  assert.equal($('h1').length, 1)
  assert.ok($('h1').text().includes(site.address.short))
  assert.equal($('#brands-title').closest('section').find('li').length, brands.length + 1)
  const href = $('#service-area a[href*="google.com/maps/dir"]').attr('href')
  assert.equal(new URL(href!).searchParams.get('destination'), `${site.geo.lat},${site.geo.lng}`)
  if (page === 'index') {
    for (const path of ['/home-design', '/calculator']) {
      assert.ok($(`nav a[href="${path}"]`).length >= 2)
      assert.equal($(`main nav a[href="${path}"]`).length, 1)
    }
    const links = $('#promos-title').closest('section').find('li a')
    promos.forEach((p, index) =>
      assert.equal(links.eq(index).attr('href'), lineMessageUrl(p.lineText)),
    )
  }
  console.log(page, 'OK')
}
