// Navigation only. Existing group and item slugs remain the public URLs.
export const departments = [
  {
    name: 'วัสดุก่อสร้าง',
    hint: 'ปูน อิฐ หิน ทราย เสาเข็ม',
    groups: ['cement', 'bricks', 'sand-stone', 'precast'],
  },
  { name: 'เหล็กและโลหะ', hint: 'เหล็กเส้น เหล็กรูปพรรณ ลวด', groups: ['steel'] },
  { name: 'หลังคาและฉนวน', hint: 'กระเบื้องหลังคา เมทัลชีท', groups: ['roofing'] },
  { name: 'ไม้ ฝ้า และผนัง', hint: 'ไม้อัด ยิปซัม ไฟเบอร์ซีเมนต์', groups: ['ceiling-wall'] },
  { name: 'กระเบื้องและพื้น', hint: 'กระเบื้อง ปูนกาว ยาแนว', groups: ['tiles'] },
  { name: 'ประตูและหน้าต่าง', hint: 'วงกบ บานเกล็ด อุปกรณ์', groups: ['doors-windows'] },
  {
    name: 'สีและเคมีภัณฑ์',
    hint: 'สีทาบ้าน กันซึม กาว ซีลแลนท์',
    groups: ['paint-chemicals', 'construction-chemicals'],
  },
  { name: 'ระบบประปา', hint: 'ท่อ ข้อต่อ ปั๊มและถังน้ำ', groups: ['plumbing'] },
  { name: 'ห้องน้ำและสุขภัณฑ์', hint: 'โถสุขภัณฑ์ ก๊อกน้ำ ฝักบัว', groups: ['bathroom'] },
  { name: 'ไฟฟ้าและแสงสว่าง', hint: 'สายไฟ เบรกเกอร์ หลอดไฟ', groups: ['electrical'] },
  { name: 'เครื่องมือช่างและฮาร์ดแวร์', hint: 'สว่าน ใบตัด เครื่องมือช่าง', groups: ['tools'] },
  {
    name: 'อุปกรณ์ก่อสร้าง',
    hint: 'เครื่องผสมปูน นั่งร้าน แบบหล่อ',
    groups: ['construction-equipment'],
  },
]

export const cementBrands = [
  { name: 'TPI', work: 'ปูนซีเมนต์', query: 'ปูน TPI' },
  { name: 'เสือ', work: 'ปูนก่อและฉาบ', query: 'ปูน เสือ' },
  { name: 'จิงโจ้', work: 'ปูนสำเร็จรูป', query: 'ปูน จิงโจ้' },
  { name: 'จระเข้', work: 'กาวซีเมนต์', query: 'กาวซีเมนต์ จระเข้' },
  { name: 'เบเยอร์', work: 'ปูนฉาบบาง', query: 'สกิม เบเยอร์' },
]
