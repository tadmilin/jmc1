import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'

import { CategoryImage } from '@/components/catalog/CategoryGrid'
import { site } from '@/content/site'
import { getServerSideURL } from '@/utilities/getURL'
import { PaintCalculator } from './PaintCalculator'

export const metadata: Metadata = {
  title: `คำนวณปริมาณสีทาบ้านและสีรองพื้น | ${site.name} ตลิ่งชัน`,
  description: 'ประมาณจำนวนลิตรและขนาดถังสีสำหรับทาผนังและฝ้าเพดาน จากขนาดห้องหรือพื้นที่จริง',
  alternates: { canonical: `${getServerSideURL()}/calculator` },
}

export default function CalculatorPage() {
  return (
    <main id="main" className="bg-paper">
      <section className="border-b border-hairline bg-white">
        <div className="container-x flex items-center justify-between gap-6 py-8 sm:py-10">
          <div>
            <p className="kicker text-signal">TOA Color World · {site.address.short}</p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-5xl">
              คำนวณปริมาณสีทาบ้าน
            </h1>
            <p className="mt-4 max-w-xl leading-7 text-stone-600">
              กรอกขนาดผนังหรือพื้นที่ทาสี เพื่อประมาณปริมาณสีรองพื้นและสีทับหน้า
            </p>
            <Link
              className="mr-5 inline-flex items-center gap-1 py-2 font-semibold text-signal hover:underline"
              href="/color-match"
            >
              เทียบสี TOA จากรูป <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              href="/catalog/paint-chemicals"
              className="mt-3 inline-flex items-center gap-1 py-2 font-semibold text-signal hover:underline"
            >
              เลือกชนิดสีและอุปกรณ์ <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
          <CategoryImage icon="paint" className="hidden w-44 sm:block" />
        </div>
      </section>
      <div className="mx-auto max-w-4xl px-4 py-8 text-ink sm:py-12">
        <PaintCalculator />
      </div>
    </main>
  )
}
