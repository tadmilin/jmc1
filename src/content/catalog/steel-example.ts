import sources from './item-photos.json'

// Shared section profiles illustrate the shape only. Always prefer the shop's own photos.
const profiles: Record<string, string> = {
  เหล็กปลอก: 'stirrup',
  ลวดผูกเหล็ก: 'tie-wire',
  เหล็กเส้นกลม: 'round-bar-rb',
  เหล็กข้ออ้อย: 'deformed-bar-db',
  เหล็กตัวซีดำ: 'c-channel',
  เหล็กแบน: 'flat-bar',
  เหล็กฉาก: 'angle-bar',
  เหล็กบีม: 'i-beam',
  เหล็กไวด์แฟรงค์: 'wide-flange',
  ท่อเหล็กกลมดำ: 'black-steel-pipe',
  ท่อเหล็กกัลวาไนซ์: 'galvanized-water-pipe',
  เหล็กกล่องกัลวาไนซ์: 'galvanized-tube',
  เหล็กตัวซีกัลวาไนซ์: 'light-lip-channel',
  เหล็กรางน้ำ: 'channel-steel',
  เหล็กแผ่นดำ: 'steel-plate',
  เหล็กรางพับ: 'z-purlin',
  ตะแกรงไวร์เมช: 'wire-mesh',
}

export function steelExample(title: string) {
  const [name, size] = title.split(' ')
  const dims = size?.match(/^(\d+)x(\d+)$/)
  const slug =
    name === 'เหล็กกล่องดำ' && dims
      ? dims[1] === dims[2]
        ? 'square-tube'
        : 'rectangular-tube'
      : Object.hasOwn(profiles, name!)
        ? profiles[name!]
        : undefined
  return slug && sources[slug as keyof typeof sources] === 'illustration'
    ? '/images/catalog/items/' + slug + '.webp'
    : undefined
}
