import { serviceAreas } from '@/content/areas'
import { brands } from '@/content/brands'
import { catalog, catalogItemCount, catalogPath } from '@/content/catalog'
import { faq } from '@/content/faq'
import { fullAddress, site } from '@/content/site'
import { getServerSideURL } from '@/utilities/getURL'
import { businessDescription } from '@/utils/organization-schema'

/**
 * /llms.txt (https://llmstxt.org) — a plain-Markdown brief of the shop for AI answer engines.
 * Generated from the same content files as the pages and JSON-LD, so it never drifts from the site.
 * /llms-full.txt lists every catalogue item with its description.
 */
export const dynamic = 'force-static'

export async function GET(): Promise<Response> {
  const base = getServerSideURL()

  const body = `# ${site.name} (${site.shortName})

> ${businessDescription}

## ข้อมูลร้าน

- ชื่อร้าน: ${site.name}
- ประเภท: ร้านวัสดุก่อสร้าง (hardware store / building materials store)
- ที่อยู่: ${fullAddress}
- พิกัด: ${site.geo.lat}, ${site.geo.lng}
- เวลาเปิด: ${site.hours.label}
- โทร: ${site.phone.display}
- LINE: ${site.line.id} (${site.line.addUrl})
- Facebook: ${site.facebook}
- Google Maps: ${site.maps.shareUrl}
- ประสบการณ์: มากกว่า ${site.facts.years} ปี
- จัดส่ง: ส่งถึงหน้างานด้วยรถของร้าน (รถกระบะ รถ 6 ล้อ รถเครน) รอบตลิ่งชันในรัศมีกว่า ${site.facts.deliveryRadiusKm} กม.
- ราคา: ไม่ประกาศราคาบนเว็บ เช็คราคาวันนี้ทาง LINE หรือโทรศัพท์
- ตัวแทน: ศูนย์ผสมสี TOA Color World

## สินค้า (${catalogItemCount()} รายการ ใน ${catalog.length} หมวด)

${catalog.map((g) => `- [${g.name}](${base}${catalogPath(g)}): ${catalogItemCount(g)} รายการ — ${g.subgroups.map((s) => s.name).join(', ')}`).join('\n')}

รายการสินค้าทั้งหมดพร้อมคำอธิบาย: ${base}/llms-full.txt

แบรนด์ที่มีจำหน่าย: ${brands.map((b) => b.name).join(', ')}

## หน้าสำคัญ

- [หน้าแรก](${base}/): ภาพรวมร้าน รูปงานส่งจริง พื้นที่จัดส่ง และคำถามที่พบบ่อย
- [สินค้าทั้งหมด](${base}/catalog): ค้นหาและเลือกสินค้าตามหมวด
- [สินค้าพร้อมรูป](${base}/products): สินค้าที่ร้านลงรูปและรายละเอียดไว้
- [ติดต่อ](${base}/contact): ที่อยู่ แผนที่ เวลาเปิด ช่องทางติดต่อ
- [คำนวณสี](${base}/calculator): เครื่องมือคำนวณปริมาณสีทาบ้าน
- [เทียบสี TOA](${base}/color-match): เทียบเฉดใกล้เคียงจากรูปผนังหรืออ่านรหัสจากฉลาก โปรดตรวจพัดสีจริงก่อนสั่งผสม
- [ออกแบบบ้าน 3D](${base}/home-design): วางแปลน จัดห้อง จำลองแสงแดด และประมาณการโซลาร์
- [บทความ](${base}/posts)

## พื้นที่จัดส่ง

${serviceAreas.map((a) => `- [${a.fullName}](${base}/service-areas/${a.slug}): ห่างร้านประมาณ ${a.distanceKm} กม.`).join('\n')}

## คำถามที่พบบ่อย

${faq.map((f) => `### ${f.q}\n\n${f.a}`).join('\n\n')}
`

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  })
}
