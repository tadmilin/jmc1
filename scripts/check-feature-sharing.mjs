// Run after pnpm build. Link scrapers need the preview in the HTML, before hydration.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { load } from 'cheerio'
import sharp from 'sharp'

for (const route of ['home-design', 'calculator', 'color-match', 'catalog', 'products']) {
  const $ = load(await readFile(`.next/server/app/${route}.html`, 'utf8'))
  const image = route === 'products' ? 'catalog' : route
  const meta = (key) => $(`head meta[property="${key}"], head meta[name="${key}"]`).attr('content')
  const url = new URL(meta('og:url'))
  assert.equal(url.protocol, 'https:')
  assert.equal(url.pathname, '/' + route)
  assert.equal($('link[rel="canonical"]').attr('href'), url.href)
  const imagePath = `/images/share/${image}.jpg`
  assert.equal(meta('og:image'), url.origin + imagePath)
  assert.equal(meta('twitter:image'), meta('og:image'))
  assert.equal(meta('twitter:card'), 'summary_large_image')
  assert.ok(meta('og:title') && meta('og:description') && meta('og:image:alt'))
  const { width, height, format } = await sharp('public' + imagePath).metadata()
  assert.deepEqual([width, height, format], [1200, 630, 'jpeg'])
  assert.equal(meta('og:image:width'), String(width))
  assert.equal(meta('og:image:height'), String(height))
  console.log(url.pathname, imagePath, 'OK')
}
