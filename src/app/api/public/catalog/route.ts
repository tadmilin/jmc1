import { catalog } from '@/content/catalog'
import { additionalGroups } from '@/content/catalog/reference'
import { searchReferences } from '@/content/catalog/reference-db'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const groups = new Set([
  '',
  ...Object.keys(additionalGroups),
  ...catalog.map((group) => group.slug),
])

export function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const query = (params.get('q') ?? '').trim()
  const group = params.get('group') ?? ''
  const kind = params.get('kind') ?? ''
  const page = Number(params.get('page') ?? '1')
  if (
    !groups.has(group) ||
    !['', 'product', 'variant'].includes(kind) ||
    query.length > 120 ||
    !Number.isSafeInteger(page) ||
    page < 1
  ) {
    return Response.json({ error: 'ตัวเลือกค้นหาไม่ถูกต้อง' }, { status: 400 })
  }
  try {
    return Response.json(searchReferences(query, group, kind, page), {
      headers: { 'Cache-Control': 'public, max-age=60, s-maxage=600' },
    })
  } catch (error) {
    console.error('Catalogue lookup unavailable', error)
    return Response.json({ error: 'โหลดรายการสินค้าไม่ได้ กรุณาลองใหม่' }, { status: 503 })
  }
}
