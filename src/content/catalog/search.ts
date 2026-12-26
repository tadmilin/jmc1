import type { SearchRow } from './index'

// Common Thai shop spellings and dimension formats, e.g. 60x120, 60×120, 1,000 ลิตร.
function normalize(text: string) {
  return text
    .toLowerCase()
    .replace(/ปรปา/g, 'ประปา')
    .replace(/พีพีอาร์|pp-r/g, 'ppr')
    .replace(/เอชดีพีอี/g, 'hdpe')
    .replace(/พีวีซี/g, 'pvc')
    .replace(/bayer|เบเยอร์/g, 'beger')
    .replace(/bioblul|ไบโอบัลบ์?/g, 'biobulb')
    .replace(/ฟ[ีิ]ลิป(?:ส์?)?/g, 'philips')
    .replace(/พานาโซนิค|พานาโซนิก/g, 'panasonic')
    .replace(/ยูนิค|ยูนิก/g, 'unic')
    .replace(/ดอส/g, 'dos')
    .replace(/เอสซีจี|ตราช้าง/g, 'scg')
    .replace(/ทีโอเอ/g, 'toa')
    .replace(/อะคริลิค/g, 'อะคริลิก')
    .replace(/แท[้็]?งค?์?น้ำ/g, 'ถังน้ำ')
    .replace(/(\d)\s*(?:วัตต์|w\b)/g, '$1w')
    .replace(/,/g, '')
    .replace(/×/g, 'x')
    .replace(/½/g, '1/2')
    .replace(/(\d)\s*x\s*(?=\d)/g, '$1x')
    .replace(/(\d)\s+(?=กก|มม|ซม|ลิตร|นิ้ว)/g, '$1')
}

export function searchCatalog(rows: SearchRow[], query: string) {
  const words = normalize(query).split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const direct: SearchRow[] = []
  const matches: SearchRow[] = []
  const secondary: SearchRow[] = []
  for (const row of rows) {
    const terms = normalize(row.terms)
    if (!words.every((word) => terms.includes(word))) continue
    const name = normalize(row.name)
    if (words.every((word) => name.includes(word))) direct.push(row)
    else if (words.some((word) => name.includes(word))) matches.push(row)
    else secondary.push(row)
  }
  return direct.concat(matches, secondary)
}
