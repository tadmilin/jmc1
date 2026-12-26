/**
 * Types for the material catalogue (src/content/catalog/*). See index.ts for what the catalogue is and
 * how pages use it.
 */

export type CatalogItem = {
  /** URL segment: /catalog/<group>/<slug>. Unique across the whole catalogue; keep stable once published. */
  slug: string
  name: string
  /** Product-specific makes take precedence over the broader subgroup. */
  brands?: string[]
  /** Common sizes / grades / pack sizes, separated by " · ". */
  spec?: string
  models?: { sku: string; size: string }[]
  /** What the product is and what it is for — the shop's own words, 1–3 sentences. */
  desc: string
  /** Jobs it suits ("เหมาะกับงาน"). Falls back to nothing when omitted. */
  uses?: string[]
  /** Item-specific buying or usage tips. Shown after the subgroup tips. */
  tips?: string[]
  /** Item-specific questions with real answers (quantities, choosing a size…). */
  faq?: { q: string; a: string }[]
  /** Other names customers search with. Shown on the page and used by catalogue search. */
  aka?: string[]
}

export type CatalogSubgroup = {
  /** Anchor on the group page (#slug). */
  slug: string
  name: string
  /** Makes the shop can order. Stock and models are confirmed on LINE. */
  brands?: string[]
  /** One paragraph shown on the group page and on every item page of this subgroup. */
  about: string
  /** Buying tips shared by the items of this subgroup. */
  tips?: string[]
  items: CatalogItem[]
}

/** lucide-react icon used when a group has no real photo. Mapped in src/components/catalog/GroupIcon.tsx. */
export type CatalogIcon =
  | 'cement'
  | 'brick'
  | 'mountain'
  | 'steel'
  | 'pile'
  | 'roof'
  | 'wall'
  | 'door'
  | 'tile'
  | 'paint'
  | 'pipe'
  | 'bath'
  | 'plug'
  | 'tool'
  | 'equipment'
  | 'chemicals'

export type CatalogGroup = {
  slug: string
  name: string
  /** Short noun used in titles and questions, e.g. "ปูนซีเมนต์". */
  short: string
  intro: string
  icon: CatalogIcon
  /** A real delivery photo from /public/images/deliveries that shows this kind of material. */
  photo?: { src: string; alt: string }
  /** How the shop delivers this group, e.g. "รถ 6 ล้อ และรถกระบะ". */
  delivery: string
  subgroups: CatalogSubgroup[]
}
