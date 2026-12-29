/**
 * Material catalogue — the full range of construction materials the shop can supply, grouped the way
 * customers search for them. Code-owned (no CMS, no database): the owner does not list products one by one.
 * Every item has its own page (/catalog/<group>/<item>) with the shop's own description, specs, uses and
 * FAQ, and the page sends the visitor to LINE (item name prefilled) or the phone to get today's price.
 *
 * Scope (owner, 2026-10-04): construction materials only — structure, roofing, walls, doors/windows, tiles,
 * paint and chemicals, plumbing, bathroom, every electrical installation part, tools and fasteners.
 * No appliances, garden/agriculture, kitchenware, or IT/network gear (network switches, PoE).
 *
 * Rows are product types with common sizes, written for this shop — not copies of another store's listings.
 * `brands` are makes the shop can order; stock is confirmed on LINE. No prices are published.
 */
import { bathroom } from './bathroom'
import { bricks } from './bricks'
import { ceilingWall } from './ceiling-wall'
import { cement } from './cement'
import { chemicals } from './construction-chemicals'
import { equipment } from './construction-equipment'
import { doorsWindows } from './doors-windows'
import { electrical } from './electrical'
import { paintChemicals } from './paint-chemicals'
import { plumbing } from './plumbing'
import { precast } from './precast'
import { roofing } from './roofing'
import { sandStone } from './sand-stone'
import { steel } from './steel'
import { tiles } from './tiles'
import { tools } from './tools'
import { fullAddress, site } from '@/content/site'
import type { CatalogGroup, CatalogItem, CatalogSubgroup } from './types'

export type { CatalogGroup, CatalogIcon, CatalogItem, CatalogSubgroup } from './types'

export const catalog: CatalogGroup[] = [
  cement,
  bricks,
  sandStone,
  steel,
  precast,
  roofing,
  ceilingWall,
  doorsWindows,
  tiles,
  paintChemicals,
  plumbing,
  bathroom,
  electrical,
  tools,
  equipment,
  chemicals,
]

export type CatalogEntry = { group: CatalogGroup; subgroup: CatalogSubgroup; item: CatalogItem }

export const catalogEntries: CatalogEntry[] = catalog.flatMap((group) =>
  group.subgroups.flatMap((subgroup) => subgroup.items.map((item) => ({ group, subgroup, item }))),
)

// Item slugs are URLs; a duplicate would make two products share one page.
const seen = new Set<string>()
for (const { item } of catalogEntries) {
  if (seen.has(item.slug)) throw new Error(`Duplicate catalog item slug: ${item.slug}`)
  seen.add(item.slug)
}

export function getCatalogGroup(slug: string): CatalogGroup | undefined {
  return catalog.find((g) => g.slug === slug)
}

export function getCatalogEntry(groupSlug: string, itemSlug: string): CatalogEntry | undefined {
  return catalogEntries.find((e) => e.group.slug === groupSlug && e.item.slug === itemSlug)
}

export const catalogPath = (group: CatalogGroup, item?: CatalogItem) =>
  item ? `/catalog/${group.slug}/${item.slug}` : `/catalog/${group.slug}`

export function makeSearchRows(entries: CatalogEntry[]) {
  return entries.flatMap(({ group, subgroup, item }) => [
    {
      name: item.name,
      spec: item.spec,
      group: group.name,
      href: catalogPath(group, item),
      terms: [
        item.name,
        ...(item.aka ?? []),
        item.spec,
        subgroup.name,
        group.name,
        ...(item.brands ?? subgroup.brands ?? []),
      ].join(' '),
    },
    ...(item.models ?? []).map(({ sku, size }) => ({
      name: `${item.name} · ${size}`,
      spec: sku,
      group: group.name,
      href: `${catalogPath(group, item)}#${sku}`,
      terms: [item.name, ...(item.aka ?? []), size, sku].join(' '),
    })),
  ])
}

export type SearchRow = ReturnType<typeof makeSearchRows>[number] & { image?: string }

export function catalogItemCount(group?: CatalogGroup): number {
  const groups = group ? [group] : catalog
  return groups.reduce((n, g) => n + g.subgroups.reduce((m, s) => m + s.items.length, 0), 0)
}

/** Other items from the same subgroup first, then from the rest of the group. */
export function relatedEntries(entry: CatalogEntry, count = 6): CatalogEntry[] {
  const sameSubgroup = entry.subgroup.items
    .filter((i) => i.slug !== entry.item.slug)
    .map((item) => ({ group: entry.group, subgroup: entry.subgroup, item }))
  const sameGroup = entry.group.subgroups
    .filter((s) => s.slug !== entry.subgroup.slug)
    .flatMap((subgroup) => subgroup.items.map((item) => ({ group: entry.group, subgroup, item })))
  return [...sameSubgroup, ...sameGroup].slice(0, count)
}

/** LINE message prefilled when a visitor asks for a price. */
export function quoteMessage(item: CatalogItem): string {
  return `สอบถามราคา ${item.name}${item.spec ? ` (${item.spec})` : ''}`
}

const priceAnswer = (name: string) =>
  `ราคา${name}ขึ้นกับยี่ห้อ ขนาด และจำนวนที่สั่ง และเปลี่ยนตามราคาตลาด ส่งชื่อสินค้า จำนวน และที่อยู่หน้างานทาง LINE ${site.line.id} หรือโทร ${site.phone.display} ร้านแจ้งราคาวันนี้และเงื่อนไขการส่งให้`

/** Questions shown (and emitted as FAQPage) on an item page: the item's own Q&A first, then shop facts. */
export function itemFaq({ subgroup, item }: CatalogEntry): { q: string; a: string }[] {
  const list = [...(item.faq ?? [])]
  list.push({ q: `${item.name} ราคาเท่าไหร่`, a: priceAnswer(item.name) })
  list.push({
    q: `ซื้อ${item.name}แถวตลิ่งชันได้ที่ไหน`,
    a: `สอบถาม${item.name}ได้ที่${site.name} ${fullAddress} ${site.hours.label} ร้านส่งถึงหน้างานรอบตลิ่งชัน เช่น ปิ่นเกล้า จรัญสนิทวงศ์ บางขุนนนท์ บรมราชชนนี สวนผัก และบางพลัด`,
  })
  list.push({
    q: `ส่ง${item.name}ถึงหน้างานได้ไหม`,
    a: `ร้านส่งรอบตลิ่งชันได้ไกลกว่า ${site.facts.deliveryRadiusKm} กม. ส่งจำนวนและพิกัดทาง LINE ${site.line.id} เพื่อเช็กสต็อกและเงื่อนไขจัดส่งตามหน้างาน`,
  })
  const brands = item.brands ?? subgroup.brands
  if (brands?.length) {
    list.push({
      q: `${item.name}มียี่ห้ออะไรบ้าง`,
      a: `ยี่ห้อที่สอบถามได้ในกลุ่มนี้ ได้แก่ ${brands.join(' ')} ส่งรูปฉลาก รุ่น และขนาดทาง LINE ${site.line.id} ให้ร้านยืนยันสินค้าก่อนสั่ง`,
    })
  }
  return list
}

/** Questions shown (and emitted as FAQPage) on a group page. */
export function groupFaq(group: CatalogGroup): { q: string; a: string }[] {
  const count = catalogItemCount(group)
  return [
    {
      q: `ร้านมี${group.short}อะไรบ้าง`,
      a: `${site.name}รวม${group.name}ไว้ ${count} รายการ ทั้ง${group.subgroups.map((s) => s.name).join(' · ')} ดูรายละเอียดแต่ละรายการได้ในหน้านี้ หรือส่งชื่อสินค้าที่ต้องการทาง LINE ${site.line.id}`,
    },
    { q: `${group.short}ราคาเท่าไหร่`, a: priceAnswer(group.short) },
    {
      q: `ส่ง${group.short}ถึงหน้างานได้ไหม`,
      a: `ได้ ร้านส่งด้วย${group.delivery} รอบตลิ่งชันในรัศมีกว่า ${site.facts.deliveryRadiusKm} กม. ร้านอยู่${site.address.short} ${site.hours.label}`,
    },
  ]
}
