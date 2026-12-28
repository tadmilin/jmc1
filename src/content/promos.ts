/**
 * Promo posters (the shop's Facebook ad creatives, 1:1). Files live in /public/images/promos.
 * The text is baked into the images, so they are always shown whole (never cropped) and the
 * alt text repeats the poster copy. Each tile opens a LINE chat prefilled with `lineText`.
 * Featured posters come first, followed by #พร้อมส่ง posts and the older delivery series.
 */
export type Promo = {
  src: string
  alt: string
  title: string
  lineText: string
}

export const deliveryPosters: Promo[] = [
  ['mix', 'ปูนสำเร็จรูป', 'ขนถุงปูนจากกระบะลงหน้าร้าน'],
  ['pile', 'เสาเข็มคอนกรีต', 'ยกเสาเข็มด้วยเครน'],
  ['steel', 'เหล็กเส้น', 'มัดเหล็กบนแร็ครถกระบะ'],
  ['drain', 'บ่อพักคอนกรีต', 'ขนบ่อพักและรางระบายน้ำ'],
  ['block', 'อิฐมวลเบา', 'เรียงอิฐมวลเบาบนรถกระบะ'],
  ['pipe', 'ท่อคอนกรีต', 'ขนท่อขึ้นรถกระบะ'],
  ['board', 'แผ่นบอร์ดซีเมนต์', 'บรรทุกแผ่นบอร์ดบนกระบะ'],
  ['pvc', 'ท่อ PVC', 'ส่งท่อและอิฐบล็อกที่หน้างาน'],
  ['cement', 'ปูนซีเมนต์', 'จัดส่งปูนเป็นถุงด้วยรถบรรทุก'],
  ['site', 'วัสดุก่อสร้าง', 'รถกระบะจอดส่งวัสดุที่บ้านลูกค้า'],
].map(([file, product, scene]) => ({
  src: `/images/promos/delivery-${file}.webp`,
  title: `${product} ส่งถึงหน้างาน`,
  alt: `${product} ส่งถึงหน้างาน · ${scene} · จงมีชัยค้าวัสดุ ทักแชทสั่งซื้อ`,
  lineText: `สนใจ${product} ขอสอบถามเรื่องสินค้าและการจัดส่งครับ`,
}))

export const promos: Promo[] = [
  {
    src: '/images/promos/materials-delivery.webp',
    alt: 'วัสดุก่อสร้าง พร้อมส่งถึงหน้างาน เสาเข็มคอนกรีต ปูนซีเมนต์ เหล็กทุกชนิด ส่งไวใกล้ตลิ่งชันและไกลกว่า 10 กม. จงมีชัยค้าวัสดุ ปากซอยชักพระ 6',
    title: 'วัสดุก่อสร้าง พร้อมส่งถึงหน้างาน',
    lineText: 'สนใจสั่งวัสดุก่อสร้าง ส่งถึงหน้างาน',
  },
  {
    src: '/images/promos/tpi-cement.webp',
    alt: 'ปูน TPI พร้อมส่ง ปูนปอร์ตแลนด์ประเภท 1 และปูนผสม TPI 197 ของแท้ สต็อกแน่น รถส่งถึงหน้างาน จงมีชัยค้าวัสดุ ปากซอยชักพระ 6',
    title: 'ปูน TPI พร้อมส่ง',
    lineText: 'สนใจปูน TPI ขอราคาหน่อยครับ',
  },
  {
    src: '/images/promos/boards-plywood.webp',
    alt: 'แผ่นบอร์ด ไม้หน้าสาม พร้อมส่ง ยิปซัมบอร์ด SHERA Board ไม้แบบแดง ไม้หน้าสาม ไม้ดำ จงมีชัยค้าวัสดุ ศูนย์สี TOA Color World ปากซอยชักพระ 6',
    title: 'แผ่นบอร์ด ไม้หน้าสาม พร้อมส่ง',
    lineText: 'สนใจแผ่นบอร์ด / ไม้หน้าสาม ขอราคาหน่อยครับ',
  },
  {
    src: '/images/promos/shop-steel.webp',
    alt: 'เหล็กกล่องในโกดังและเหล็กเส้นบนรถของจงมีชัยค้าวัสดุ ส่งถึงหน้างาน ทักไลน์ขอราคา',
    title: 'เหล็กกล่องและเหล็กเส้น',
    lineText: 'สนใจเหล็กเส้นหรือเหล็กกล่อง ขอสอบถามขนาด ราคา และการจัดส่งครับ',
  },
  {
    src: '/images/promos/shop-bricks.webp',
    alt: 'อิฐบล็อกหน้าร้านและอิฐมวลเบาบนรถกระบะ จงมีชัยค้าวัสดุ แจ้งชนิดและจำนวนทางไลน์ให้ร้านเช็กราคา',
    title: 'อิฐบล็อกและอิฐมวลเบา',
    lineText: 'สนใจอิฐบล็อกหรืออิฐมวลเบา ขอสอบถามราคาและการจัดส่งครับ',
  },
  {
    src: '/images/promos/shop-aggregate.webp',
    alt: 'รถของจงมีชัยค้าวัสดุเทหินและทรายที่หน้างาน ทักไลน์ขอราคา',
    title: 'หินและทราย',
    lineText: 'สนใจหินและทราย ขอสอบถามราคาและการจัดส่งครับ',
  },
]
