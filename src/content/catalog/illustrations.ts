import sources from './item-photos.json'
import models from './manufacturers.json'
import { catalogEntries } from './index'
import { modelPhoto } from './producer-search'
import type { CatalogItem } from './types'

const examples = new Map<string, (typeof models)[number]>()
const groups = new Map(catalogEntries.map(({ group, item }) => [item.slug, group]))
for (const model of models) {
  if (model.item && !examples.has(model.item)) examples.set(model.item, model)
}

export function itemImage(item: CatalogItem) {
  const model = examples.get(item.slug)
  if (model) return { src: modelPhoto(model), alt: model.name, credit: model.brand }
  if (sources[item.slug as keyof typeof sources] === 'illustration') {
    const credit = 'ภาพประกอบ AI'
    return {
      src: `/images/catalog/items/${item.slug}.webp`,
      alt: credit + ' · ' + item.name,
      credit,
    }
  }
  const group = groups.get(item.slug)!
  const credit = 'ภาพประกอบ AI หมวด' + group.short
  return { src: `/images/catalog/groups/${group.icon}.webp`, alt: credit, credit, categoryOnly: true }
}
