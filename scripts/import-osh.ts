/**
 * Import a local snapshot of OneStockHome's public Thai product and item sitemaps.
 * Run with tsx scripts/import-osh.ts <snapshot directory>. No store database access.
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { catalog } from '../src/content/catalog'
import models from '../src/content/catalog/manufacturers.json'
import { additionalGroups, type Reference } from '../src/content/catalog/reference'

const dir = process.argv[2]
assert(dir, 'Pass a directory containing oshindex.html and osh-*.xml')
// Some sitemaps have no image title. Only fill those gaps from the matching public product page.
const labelsFile = join(dir, 'osh-verified.json')
const labels: Record<string, string> = existsSync(labelsFile)
  ? JSON.parse(readFileSync(labelsFile, 'utf8'))
  : {}
const expected = [
  ...readFileSync(join(dir, 'oshindex.html'), 'utf8').matchAll(
    /<loc>https:\/\/www\.onestockhome\.com\/osh\/((?:products|items)\d*\.xml)\.gz<\/loc>/g,
  ),
].map((m) => 'osh-' + m[1])
const files = readdirSync(dir).filter((f) => /^osh-(products|items)\d*\.xml$/.test(f))
assert.deepEqual(files.sort(), expected.sort(), 'Missing or extra sitemap files')
assert(
  files.length &&
    files.some((f) => f.startsWith('osh-products')) &&
    files.some((f) => f.startsWith('osh-items')),
)

const groups = new Set([...catalog.map((g) => g.slug), ...Object.keys(additionalGroups)])
const rules: [string, RegExp][] = [
  [
    'automotive',
    /ผ้าเบรค|ผ้าเบรก|จานเบรค|จานเบรก|รถยนต์|รถจักรยาน|น้ำมันเครื่อง|ไส้กรองน้ำมัน|คลัทช์|หม้อน้ำ|automotive|car-parts|brake-|car-care|engine-oil|fuel-filter/,
  ],
  [
    'appliances',
    /เครื่องปรับอากาศ|แอร์บ้าน|แอร์ผนัง|เครื่องทำน้ำอุ่น|พัดลม|เครื่องฟอกอากาศ|เครื่องซักผ้า|ตู้เย็น|โทรทัศน์|โทรศัพท์|ไมโครเวฟ|เครื่องดูดฝุ่น|appliance|air-condition|washing-machine|refrigerator|electric-fan|microwave/,
  ],
  [
    'kitchen',
    /เตาแก๊ส|เตาฝัง|เครื่องดูดควัน|เคาน์เตอร์ครัว|เครื่องครัว|มีดครัว|กระทะ|หม้อ|จานชาม|อ่างล้างจาน|ซิงค์ล้าง|kitchen|cookware|cooker-hood|gas-stove/,
  ],
  [
    'furniture',
    /ที่นอน|ผ้าปู|ปลอกหมอน|เตียง|ชุดโต๊ะ|โซฟา|เก้าอี้|ตู้เสื้อผ้า|ผ้าม่าน|โต๊ะทำงาน|พรมเช็ดเท้า|นาฬิกาแขวน|furniture|bedroom|bed-sheet|mattress|curtain|dining-table|sofa/,
  ],
  [
    'garden',
    /กระถาง|ต้นไม้|ต้นประดิษฐ์|หญ้าเทียม|ปุ๋ย|ตัดหญ้า|การเกษตร|เครื่องพ่นยา|สปริงเกอร์|บัวรดน้ำ|garden|lawn-mower|artificial-grass|agriculture|plant-pot/,
  ],
  [
    'household',
    /ผ้าเช็ด|ยาสีฟัน|ถังขยะ|ไม้กวาด|ถุงขยะ|ซักผ้า|ผงซักฟอก|น้ำยาล้าง|ทำความสะอาด|ถังพลาสติก|กล่องเก็บของ|ตะกร้า|กระดาษทิชชู|น้ำยาปรับผ้านุ่ม|household|cleaning-|storage-box|cleaner|detergent|laundry/,
  ],
  [
    'industrial',
    /สายพาน|ลูกปืน|ข้อต่อทองเหลืองไฮดรอลิก|industrial-|bando-|round-duct|timing-belt|paper-roll-tube|rubber-for-construction/,
  ],

  [
    'bathroom',
    /โถส้วม|สุขภัณฑ์|โถปัสสาวะ|ส้วมนั่งยอง|ชักโครก|อ่างล้างหน้า|อ่างอาบน้ำ|ฝักบัว|สายฉีดชำระ|ก๊อกน้ำ|bathroom|toilet|wash-?basin|faucet|shower/,
  ],
  [
    'electrical',
    /สายไฟ|สปอร์ตไลท์|phelps-dodge|pvc-conduit|trunking-system|electricity-meter|\bnyy-|เบรกเกอร์|เบรคเกอร์|ร้อยสาย|ปลั๊ก|เต้ารับ|สวิตช์|สวิทช์|ตู้ไฟ|โคมไฟ|หลอดไฟ|ไฟฟ้าแสง|electrical|electric-wire|light-bulb|lighting-lamp|circuit-breaker|wire-cable|led-lamp|switch-socket/,
  ],
  [
    'plumbing',
    /ปั๊มน้ำ|ปั้มน้ำ|ถังน้ำ|ถังเก็บน้ำ|แท[้็]งก์น้ำ|ถังบำบัด|ถังดักไขมัน|ข้อต่อ|ข้องอ|สามทาง|วาล์ว|ประปา|ท่อน้ำ|กาวทาท่อ|ท่อพีวีซี|ท่อพีพี|ท่อพีอี|water-pipes|pvc-water|น้ำยาประสาน|water-pump|water-tank|septic|plumbing|pipe-fitting|pipe-system|pvc-pipe|hdpe|ppr-pipe|valve|sr-adaptor|industrial-hose|sewer|_tank(?:_|$)|-elbow-/,
  ],
  [
    'roofing',
    /หลังคา|ครอบสัน|ครอบข้าง|ครอบจั่ว|ลอนคู่|รางน้ำฝน|แผ่นเมทัลชีท|roof|metal-sheet|ayara|eave-filler|roman-tiles|concrete-tiles|corrugated-fiber|อุปกรณ์ยึดกระเบื้อง/,
  ],
  [
    'doors-windows',
    /บานประตู|ประตู(?!น้ำ)|หน้าต่าง|กลอน|สายยู|ลูกบิด|กุญแจ|บานพับ|วงกบ|door|window|hinge|padlock|deadbolt/,
  ],
  [
    'tools',
    /สว่าน|สกรู|ใบตัด|กระดาษทราย|ดอกเจาะ|ลูกหมู|เครื่องเจีย|ไขควง|ตะปู|ประแจ|เลื่อย|คีม|น็อต|สายพาน|ฮาร์ดแวร์|ตลับเมตร|_bosch(?:_|$)|_makita(?:_|$)|power-tool|hardware-tool|drill|grinder|sandpaper|screw|fastener|cutting-disc|industrial-belt|bando-|wrench/,
  ],
  [
    'tiles',
    /กระเบื้อง|ยาแนว|ปูนกาว|พื้นลามิเนต|พื้นไวนิล|wall-tiles|floor-tiles|porcelain-tile|ceramic-tile|laminate-floor|tile-adhesive|grout/,
  ],
  [
    'paint-chemicals',
    /สีน้ำ|สีทา|สีเคลือบ|สีรองพื้น|สีพ่น|สีย้อม|สเปรย์สี|เชนได|ชแล็ค|เชลแล็ก|ทินเนอร์|แปรงทาสี|ลูกกลิ้ง|paint|primer|varnish|shellac|wood-stain|chaindrite|thinner|enamel|_beger(?:_|$)|_jotun(?:_|$)/,
  ],
  [
    'construction-chemicals',
    /กันซึม|ซิลิโคน|ยาแนวรอย|ปูนซ่อม|อีพ็อกซี่|น้ำยาผสม|กาวตะปู|construction-chemical|waterproof|sealant|silicone|epoxy/,
  ],
  [
    'ceiling-wall',
    /ยิปซั?่ม|ยิปซัม|ฝ้า|โครงคร่าว|สมาร์ทบอร์ด|ไฟเบอร์ซีเมนต์|เฌอร่า|ไม้พื้น|ไม้ฝา|ไม้อัด|ไม้ระแนง|ไม้เทียม|ผนังเบา|gypsum|ceiling|shera|plywood|fiber-cement|cement-board|smartboard|insulation|wall-panel/,
  ],
  ['bricks', /อิฐ|บล็อกปู|บล็อกคอนกรีต|brick|concrete-block|paving-block/],
  [
    'precast',
    /เสาเข็ม|แผ่นพื้นสำเร็จ|แผ่นพื้นท้องเรียบ|ท่อคอนกรีต|ท่อ คสล|บ่อพัก|precast|concrete-pile|concrete-slab|concrete-pipe/,
  ],
  ['cement', /ซีเมนต์|ปูนก่อ|ปูนฉาบ|ปูนผสม|ปูนสำเร็จ|คอนกรีตผสม|cement|mortar|ready-mix/],
  [
    'sand-stone',
    /ทรายหยาบ|ทรายละเอียด|ทรายถม|หินเกล็ด|หินคลุก|ลูกรัง|coarse-sand|gravel|fine-sand/,
  ],
  [
    'construction-equipment',
    /นั่งร้าน|เครื่องตบดิน|เครื่องโม่|เครื่องผสมปูน|แบบหล่อ|แม่แรง|รอกโซ่|scaffold|compactor|concrete-mixer|hoist/,
  ],
  [
    'steel',
    /เหล็ก|อลูมิเนียม|อะลูมิเนียม|แผ่นสังกะสี|ลวดตาข่าย|ไวร์เมช|i-beam|h-beam|steel|alumini?um-sheet|galvanized-sheet|rebar|wire-mesh|wide-flange|metal-plate|spiral-round-duct/,
  ],
]
for (const [group] of rules) assert(groups.has(group), group)

// Keep identifiers and dimensions. Discard pricing, fulfilment promises and promotions.
function label(raw: string) {
  return raw
    .replace(/\s*[|]\s*OneStockHome.*$/i, '')
    .replace(/(?:\(\s*สอบถาม|กรุณาสอบถาม|สอบถามทางไลน์|สั่งซื้อเลย|เช็กราคา|ราคาถูก).*/g, '')
    .replace(/&(?:amp|quot|apos|lt|gt|nbsp|#\d+|#x[a-f\d]+);/gi, (s) => {
      const text: Record<string, string> = {
        '&amp;': '&',
        '&quot;': '"',
        '&apos;': "'",
        '&lt;': '<',
        '&gt;': '>',
        '&nbsp;': ' ',
      }
      return (
        text[s] ??
        String.fromCodePoint(s[2] === 'x' ? parseInt(s.slice(3), 16) : parseInt(s.slice(2), 10))
      )
    })
    .replace(/<[^>]*>|[\p{Cc}\u200b-\u200f\ufeff]/gu, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\b\d+\s*แถม\s*\d+\b/g, ' ')
    .replace(
      /[[(【][^\])】]*(?:ส่งฟรี|ราคาพิเศษ|สอบถามราคา|ราคา|แถม|ขั้นต่ำ|clearance sale|ยกเลิก|เลิกผลิต|โปรโมชั่น|พรีออเดอร์|สินค้าหมด|จัดส่ง)[^\])】]*[\])】]?/gi,
      ' ',
    )
    .replace(
      /(?:ยกเลิก(?:ผลิต|จำหน่าย)?|เลิกผลิต|เลิกจำหน่าย|พร้อมส่ง|สินค้าตัวโชว์|clearance sale|cancelled|discontinued|out of stock|one\s*stock\s*home)/gi,
      ' ',
    )
    .replace(
      /(?:สอบถามราคา|ส่งฟรี|จัดส่งฟรี|ราคา|โปรโมชั่น|แถม|ฟรีขวด|ฟรีน้ำยา|รับประกัน|ลด\s*\d+\s*%|โทร\s*0|https?:|www\.|฿|[\d,.]+\s*บาท|ติดต่อเรา|จัดส่งภายใน|สั่งซื้อทาง).*/gi,
      '',
    )
    .replace(/^[\s|,:()*-]+|[\s|,:(*-]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

// These terms are for finding code-only variants in Thai, never for inferring specifications.
const keywords: [RegExp, string][] = [
  [/metal-sheet/, 'เมทัลชีท แผ่นหลังคา'],
  [/corrugated-fiber-cement|roman-tiles-roof/, 'กระเบื้องหลังคา'],
  [/roof-tiles|concrete-tiles/, 'กระเบื้องหลังคา'],
  [/insulation/, 'ฉนวน'],
  [/steel-door/, 'ประตูเหล็ก'],
  [/interior-paint/, 'สีทาภายใน'],
  [/exterior-paint/, 'สีทาภายนอก'],
  [/oil-paint/, 'สีน้ำมัน'],
  [/timing-belt|industrial-belt|bando-belt/, 'สายพาน'],
  [/round-duct/, 'ท่อลม'],
  [/pvc-pipe|pvc-water/, 'ท่อพีวีซี'],
  [/hdpe-pipe/, 'ท่อ HDPE'],
  [/pipe-fitting|pipe-and-fitting|sr-adaptor/, 'ข้อต่อท่อ'],
  [/electric-wire|strand-wire|cable-wire|electrical-wire/, 'สายไฟ'],
  [/electricity-meter/, 'มิเตอร์ไฟฟ้า'],
  [/water-tank/, 'ถังเก็บน้ำ'],
  [/water-pump/, 'ปั๊มน้ำ'],
  [/gypsum/, 'ยิปซัม'],
  [/i-beam|wide-flange|h-beam/, 'เหล็กรูปพรรณ'],
  [/drill-bit/, 'ดอกสว่าน'],
  [/sandpaper/, 'กระดาษทราย'],
  [/cutting-disc/, 'ใบตัด'],
]

const photos = new Map<string, Set<string>>()
function addPhoto(key: string, photo: string) {
  const values = photos.get(key) ?? new Set<string>()
  values.add(photo)
  photos.set(key, values)
}
for (const model of models) {
  if (model.code && /^\d{13}$/.test(model.code)) addPhoto(model.code, model.photo)
  if (model.code && model.brand === 'SHERA') addPhoto(model.code.toUpperCase(), model.photo)
  if (model.brand === 'Makita' && model.source.includes('/Details/')) {
    const id = model.name.split(' ')[0]!
    if (/^[A-Z]{1,6}\d{3,}[A-Z0-9]*$/.test(id)) addPhoto('MAKITA/' + id, model.photo)
  }
  if (model.brand === 'Bosch' && model.code && model.code.length === 10)
    addPhoto('BOSCH/' + model.code.toUpperCase(), model.photo)
  if (model.brand === 'HACO' && model.code && /[A-Z]/.test(model.code))
    addPhoto('HACO/' + model.code.toUpperCase(), model.photo)
  if (model.brand === 'Nasco') {
    const code = model.name.match(/\bNC-\d+-[A-Z0-9-]+/i)?.[0]
    if (code) addPhoto('NASCO/' + code.toUpperCase(), model.photo)
  }
}
function exactPhoto(text: string) {
  const values = new Set<string>()
  const maker = /haco|ฮาโก้/i.test(text)
    ? 'HACO'
    : /makita|มากิต้า|มากีต้า/i.test(text)
      ? 'MAKITA'
      : /bosch|บ๊?อช/i.test(text)
        ? 'BOSCH'
        : /nasco|นัสโก้/i.test(text)
          ? 'NASCO'
          : ''
  if (/\bJRM\b/i.test(text)) {
    const capacity = text.replaceAll(',', '').match(/(\d+)\s*ลิตร/)?.[1]
    const family = text
      .toUpperCase()
      .match(/\b(CRRN|CRL|CLL|CLLM|CCRL|CCR|BF|CWR|CW|CREL|CRE|CE)\b/)?.[1]
    if (capacity && family) {
      const tank = models.find(
        (r) =>
          r.brand === 'JRM' &&
          r.name.includes('(' + family + ')') &&
          r.litres?.includes(Number(capacity)),
      )
      if (tank) values.add(tank.photo)
    }
  }
  for (const word of text.toUpperCase().match(/NC-\d+-[A-Z]{2}\b|[A-Z0-9]{5,}/g) ?? []) {
    const match = photos.get(word) ?? (maker ? photos.get(maker + '/' + word) : undefined)
    if (match) for (const p of match) values.add(p)
  }
  return values.size === 1 ? [...values][0] : undefined
}

const seen = new Set<string>()
// The sitemap also contains campaigns and a test page. Keep the IDs, but don't sell them.
const nonProducts = new Set([
  'P33631867',
  'P39275351',
  'P9302373',
  'P33071372',
  'P9123788',
  'P19975788',
])
const lines: string[] = []
const tallies: Record<string, number> = {}
function count(key: string) {
  tallies[key] = (tallies[key] ?? 0) + 1
}
for (const file of files) {
  const xml: string = readFileSync(join(dir, file), 'utf8')
  const section = file.startsWith('osh-products') ? 'products' : 'items'
  const prefix = section === 'products' ? 'P' : 'I'
  let found = 0
  for (const match of xml.matchAll(
    /<url>\s*<loc>https:\/\/www\.onestockhome\.com\/th\/(products|items)\/(\d+)\/([^<]*)<\/loc>([\s\S]*?)<\/url>/g,
  )) {
    const [, kind, id, slug, body] = match
    assert(id && slug && body && kind === section)
    const code = prefix + id
    assert(!seen.has(code), code)
    seen.add(code)
    found++
    count(kind)
    const raw = body.match(/<image:title>([^<]*)<\/image:title>/)?.[1] || labels[code] || ''
    assert(typeof raw === 'string' && raw.length <= 500, code)
    const title = nonProducts.has(code) ? '' : label(raw)
    const inactive =
      /cancelled|discontinued|canceled|ยกเลิก|เลิกผลิต|เลิกจำหน่าย|ไม่พร้อมจำหน่าย/i.test(
        raw + ' ' + slug,
      )
    const keys = slug
      .toLowerCase()
      .replace(/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}/g, '')
      .replace(
        /(?:cancell?ed-products|new-article-megahome|megahome-products|free-delivery|free-shipping|get\d+free\d+|cancell?ed|onestockhome|clearance-sale)/g,
        '',
      )
      .replace(/[^a-z0-9_+-]/g, ' ')
      .replace(/-+/g, '-')
      .trim()
    const head = keys.split('_')[0]!.replace(/^-+|-+$/g, '')
    const english = keys.replace(/[-_]/g, ' ').replace(/\s+/g, ' ').trim()
    const hint = !title
    const alias = hint ? keywords.find(([re]) => re.test(keys))?.[1] : ''
    const terms = alias ? english + ' ' + alias : english
    const name = nonProducts.has(code)
      ? ''
      : title || (head === id || !/[a-z0-9]/i.test(head) ? '' : head.replace(/-/g, ' ').trim())
    const group = rules.find(([, re]) => re.test(title.toLowerCase() + ' ' + keys))?.[0] ?? 'other'
    const photo = title && !inactive ? exactPhoto(title) : undefined
    const row: Reference = {
      code,
      group,
      name,
      ...(hint ? { hint } : {}),
      ...(inactive ? { inactive } : {}),
      ...(photo ? { photo } : {}),
    }
    if (photo) count('photo')
    if (hint) count('hint')
    if (!name) count('codeOnly')
    if (inactive) count('inactive')
    count(group)
    lines.push(JSON.stringify({ ...row, terms }))
  }
  assert(found > 0)
  assert.equal(found, xml.split('<loc>https://www.onestockhome.com/th/').length - 1, file)
}
assert.equal(seen.size, lines.length)
const file = 'src/content/catalog/references.jsonl.gz'
writeFileSync(file, gzipSync(lines.join('\n'), { level: 6 }))
console.log(file, lines.length, tallies)
