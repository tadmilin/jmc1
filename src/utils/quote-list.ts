export type Selection = { id: string; name: string; quantity: string }

export function readSelection(saved: string | null): Selection[] {
  if (!saved) return []
  try {
    const value: unknown = JSON.parse(saved)
    if (!Array.isArray(value)) return []
    const items: Selection[] = value.filter(
      (row) =>
        row &&
        typeof row.id === 'string' &&
        typeof row.name === 'string' &&
        typeof row.quantity === 'string',
    )
    return items.map((item, index) =>
      item.id.startsWith('ref/')
        ? {
            id: 'saved/' + index,
            name: item.name.replace(/ · รหัสเทียบ [PI]\d+$/, ''),
            quantity: item.quantity,
          }
        : item,
    )
  } catch {
    return []
  }
}

export function formatRequest(items: Selection[]) {
  const rows = items.map(
    ({ name, quantity }, i) => `${i + 1}. ${name}${quantity.trim() ? ' × ' + quantity.trim() : ''}`,
  )
  return ['ขอเช็กราคาและของสำหรับหน้างาน', ...rows, 'สถานที่จัดส่ง (ระบุในแชต)'].join('\n')
}
