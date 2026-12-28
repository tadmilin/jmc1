export type Reference = {
  code: string
  group: string
  name: string
  hint?: boolean
  inactive?: boolean
  photo?: string
}

export type ReferencePage = {
  rows: Reference[]
  total: number
  page: number
}

export const referencePageSize = 12

export const additionalGroups = {
  household: 'ของใช้ในบ้าน',
  furniture: 'เฟอร์นิเจอร์และของแต่งบ้าน',
  kitchen: 'อุปกรณ์ครัว',
  appliances: 'เครื่องใช้ไฟฟ้า',
  automotive: 'ยานยนต์และอะไหล่',
  garden: 'สวนและเกษตร',
  industrial: 'อุปกรณ์อุตสาหกรรม',
  other: 'หมวดอื่น ๆ',
}
