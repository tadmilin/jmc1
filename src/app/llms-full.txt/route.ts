import { catalog, catalogItemCount, catalogPath } from '@/content/catalog'
import { fullAddress, site } from '@/content/site'
import { getServerSideURL } from '@/utilities/getURL'

/**
 * /llms-full.txt — every catalogue item with its description, sizes and page link, for AI answer engines
 * that want the full product range in one fetch. Built from src/content/catalog.
 */
export const dynamic = 'force-static'

export async function GET(): Promise<Response> {
  const base = getServerSideURL()

  const groups = catalog
    .map((g) => {
      const subgroups = g.subgroups
        .map((s) => {
          const items = s.items
            .map(
              (i) =>
                `- [${i.name}](${base}${catalogPath(g, i)})${i.spec ? ` — ${i.spec}` : ''}: ${i.desc}${i.aka?.length ? ` ชื่ออื่น: ${i.aka.join(', ')}` : ''}${i.brands?.length ? ` ยี่ห้อที่สอบถามได้: ${i.brands.join(', ')}` : ''}${i.uses?.length ? ` เหมาะกับ: ${i.uses.join(', ')}` : ''}`,
            )
            .join('\n')
          return `### ${s.name}\n\n${s.about}${s.brands?.length ? `\n\nยี่ห้อในหมวด โปรดตรวจรุ่นและสต็อก: ${s.brands.join(', ')}` : ''}\n\n${items}`
        })
        .join('\n\n')
      return `## [${g.name}](${base}${catalogPath(g)})\n\n${g.intro}\n\nการจัดส่ง: ${g.delivery}\n\n${subgroups}`
    })
    .join('\n\n')

  const body = `# ${site.name} — รายการสินค้าวัสดุก่อสร้างทั้งหมด

> ${catalogItemCount()} รายการจากร้าน${site.name} ${fullAddress} ${site.hours.label} ไม่ประกาศราคาบนเว็บ เช็คราคาและสต็อกทาง LINE ${site.line.id} (${site.line.addUrl}) หรือโทร ${site.phone.display} ส่งถึงหน้างานด้วยรถของร้านรอบตลิ่งชัน

[เทียบสี TOA จากรูปหรือฉลาก](${base}/color-match) หาสีใกล้เคียงจากรูปผนังหรือตรวจรหัส Color World และ Color World Expert ต้องเทียบสีจริงก่อนสั่งผสม

${groups}
`

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  })
}
