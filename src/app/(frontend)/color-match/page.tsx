import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowUpRight, LockKeyhole } from 'lucide-react'

import { Faq } from '@/components/home/Faq'
import { site } from '@/content/site'
import { getServerSideURL } from '@/utilities/getURL'
import { totalColors } from '@/utils/toa-color'
import { ColorMatcher } from './ColorMatcher'

const title = 'เทียบสี TOA จากรูปภาพและค้นรหัสสี'
const description =
  'แตะสีผนังเพื่อเทียบเฉดใกล้เคียงกับ TOA Color World และ Color World Expert หรืออ่านรหัสจากรูปฉลากก่อนสั่งผสมสีที่ชักพระ ตลิ่งชัน'
const url = getServerSideURL() + '/color-match'
export const metadata: Metadata = {
  title: `${title} | ${site.name} ตลิ่งชัน`,
  description,
  alternates: { canonical: url },
  openGraph: {
    title,
    description,
    url,
    images: [
      {
        url: '/images/catalog/toa-room.webp',
        width: 1536,
        height: 1024,
        alt: 'ตัวอย่างผนังสีเขียวสำหรับทดลองเทียบสี',
      },
    ],
  },
}

const faq = [
  {
    q: 'รูปถ่ายบอกรหัสสีเดิมได้แม่นยำ 100% ไหม',
    a: 'ยืนยันไม่ได้ แสง กล้อง อายุสี และความเงาของผนังทำให้สีต่างจากตอนผสม แม้ภาพจะตรงกับสีบนหน้าจอก็อาจมีหลายรหัส ให้ตรวจฉลากเดิม ชื่อพัดสี และลองทาแผ่นตัวอย่างจนแห้งก่อนตัดสินใจ',
  },
  {
    q: 'ถ่ายผนังอย่างไรให้เทียบได้ใกล้ขึ้น',
    a: 'ถ่ายตรง ๆ ในแสงธรรมชาติกระจาย ปิดฟิลเตอร์และแฟลช วางแผ่นเทากลางหรือกระดาษขาวไว้ข้างผนังในแสงเดียวกัน ตั้งจุดขาวบนแผ่นแล้วแตะสีผนังหลายจุด หากแต่ละจุดได้คนละเฉด ให้ถ่ายใหม่หรือเทียบกับวัสดุจริง',
  },
  {
    q: 'ค่า ΔE บอกอะไร',
    a: 'ค่า ΔE คำนวณด้วยสูตร CIEDE2000 ค่ายิ่งต่ำ สีในรูปยิ่งใกล้ค่าสีดิจิทัลในพัดสี ค่า 0 หมายถึงค่าสีดิจิทัลตรงกัน ยังต้องตรวจสีบนพื้นผิวจริง',
  },
  {
    q: 'ถ้ามีรหัสอยู่แล้วต้องทำอย่างไร',
    a: 'เปิดรหัสบนฉลาก พิมพ์รหัสหรือเลือกรูปฉลาก ตรวจตัวอักษรและตัวเลขทุกหลักกับถังเดิม แล้วแจ้งร้านพร้อมชื่อรุ่นสี ชนิดผิว และบริเวณที่จะทา',
  },
  {
    q: 'รูปฉลากหรือรูปบ้านจะถูกส่งให้ร้านไหม',
    a: 'เครื่องมือนี้ประมวลผลรูปในเบราว์เซอร์ เมื่อกดปุ่มถามร้าน ระบบจะเปิด LINE พร้อมข้อความร่างที่มีรหัสสี โดยไม่แนบรูปอัตโนมัติ',
  },
]

export default function ColorMatchPage() {
  return (
    <main id="main" className="bg-paper">
      <div className="container-x py-7 sm:py-10">
        <p className="kicker text-signal">TOA Color World · {site.address.short}</p>
        <h1 className="mt-2 text-[clamp(1.9rem,4vw,3.5rem)] font-bold leading-tight tracking-tight">
          เทียบสี TOA จากรูปภาพ
        </h1>
        <p className="mb-5 mt-3 text-stone-600">
          ลองแตะสีในภาพ หรือเลือกรูปของคุณเพื่อเทียบกับ {totalColors.toLocaleString('th-TH')} รหัส
          จากพัดสี 2 รุ่น
        </p>
        <noscript>
          โปรดเปิด JavaScript เพื่อเทียบสี หรือโทร{' '}
          <a href={site.phone.href}>{site.phone.display}</a> เพื่อสอบถามรหัสสี
        </noscript>
        <p className="mb-4 max-w-3xl border-l-4 border-signal pl-3 text-sm leading-6 text-ink">
          ภาพถ่ายยืนยันรหัสสีเดิมไม่ได้ แม้สีบนจอจะดูตรงกัน หากต้องทาซ่อม ให้เลือกรหัสบนฉลากหรือเทียบพัดสีจริงก่อนผสม
        </p>
        <ColorMatcher />
        <div className="mt-6 flex flex-wrap justify-between gap-3 border-t border-hairline pt-5 text-sm leading-6 text-stone-600">
          <span className="flex items-start gap-2">
            <LockKeyhole size={16} className="mt-1 shrink-0" />
            รูปอยู่ในเครื่องคุณ · รองรับ JPG และ PNG สูงสุด 20 MB
          </span>
          <a
            href="https://www.toagroup.com/color-search"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 underline underline-offset-4"
          >
            ข้อมูลพัดสีจาก TOA <ArrowUpRight size={16} />
          </a>
        </div>
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 font-semibold text-signal">
          <Link className="py-2 hover:underline" href="/calculator">
            คำนวณปริมาณสีทาบ้าน →
          </Link>
          <Link className="py-2 hover:underline" href="/catalog/paint-chemicals/custom-tint-paint">
            ดูสีผสมตามเฉด →
          </Link>
        </div>
      </div>
      <Faq title="เรื่องน่ารู้ก่อนผสมสี" items={faq} />
    </main>
  )
}
