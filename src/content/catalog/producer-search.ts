import { normalize } from './search'

export type ProducerModel = {
  brand: string
  name: string
  group: string
  item?: string
  photo: string
  source: string
  kind?: string
  code?: string
  litres?: number[]
}

export function modelPhoto(model: Pick<ProducerModel, 'photo'>) {
  return '/images/manufacturers/' + model.photo + '.webp'
}

const searchIndex = new WeakMap<ProducerModel, string>()

export function findModels(models: ProducerModel[], query: string) {
  const words = normalize(query).replace(/-/g, '').split(/\s+/).filter(Boolean)
  if (!words.length) return models
  return models.filter((model) => {
    const { brand, name, code, kind, litres } = model
    let text = searchIndex.get(model) ?? ''
    if (!text) {
      text = normalize([brand, name, kind, code].join(' ')).replace(/[\s-]+/g, '')
      searchIndex.set(model, text)
    }
    return words.every((word) => {
      if (word === 'สีน้ำ' && text.includes('สีน้ำมัน')) return false
      if (litres && /^\d+(ลิตร)?$/.test(word)) return litres.includes(parseInt(word, 10))
      if (/^เบอร์\d+$/.test(word)) return new RegExp(word + '(?!\\d)').test(text)
      return text.includes(word)
    })
  })
}
