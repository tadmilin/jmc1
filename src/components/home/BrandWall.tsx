import Image from 'next/image'
import React from 'react'
import { ArrowUpRight } from 'lucide-react'

import { Reveal } from '@/components/site/Reveal'
import { LineIcon } from '@/components/site/icons'
import { brands } from '@/content/brands'
import { lineMessageUrl } from '@/content/site'

export function BrandWall() {
  return (
    <section aria-labelledby="brands-title" className="bg-shop-ice py-10 lg:py-16">
      <div className="container-x">
        <Reveal className="overflow-hidden rounded-2xl border border-shop-blue/30 bg-white text-shop">
          <div className="flex flex-col justify-between gap-3 border-b-[5px] border-shop-sky bg-shop p-5 text-white sm:p-7 lg:flex-row lg:items-end lg:p-9">
            <div>
              <p className="eyebrow text-shop-sky">Brands</p>
              <h2
                id="brands-title"
                className="mt-2 text-[clamp(1.75rem,4vw,3.25rem)] font-bold leading-tight tracking-[-0.03em]"
              >
                แบรนด์ดังที่ช่างใช้ <span className="inline-block text-shop-sky">มีที่นี่</span>
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-white/85 sm:text-base">
              ตั้งแต่ปูน เหล็ก สี ไปจนถึงสุขภัณฑ์และเครื่องมือช่าง
              <br />
              ไม่เจอรุ่นที่ต้องการ ทักไลน์ถามร้านได้เลย
            </p>
          </div>
          <ul className="grid grid-cols-3 gap-px bg-shop-blue/20 sm:grid-cols-5 lg:grid-cols-6">
            {brands.map((brand) => (
              <li
                key={brand.name}
                className="flex h-20 flex-col items-center justify-center bg-white px-2 text-center sm:h-24 sm:px-4 lg:h-28 lg:px-6"
              >
                {brand.logo ? (
                  <Image
                    src={brand.logo}
                    alt={brand.name}
                    width={160}
                    height={64}
                    className="h-10 w-auto max-w-full object-contain sm:h-12 lg:h-16"
                  />
                ) : (
                  <>
                    <span className="text-base font-bold tracking-tight sm:text-xl lg:text-2xl">
                      {brand.name}
                    </span>
                    <span className="text-[0.65rem] leading-tight text-ink-600 sm:text-xs">
                      {brand.note}
                    </span>
                  </>
                )}
              </li>
            ))}
            <li>
              <a
                href={lineMessageUrl('ขอสอบถามยี่ห้อและรุ่นสินค้าครับ')}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-full min-h-20 flex-col items-center justify-center gap-1 bg-shop text-center text-sm font-semibold text-white hover:bg-shop-blue focus-visible:outline-offset-[-4px] lg:text-lg"
              >
                <LineIcon className="h-6 w-6 text-line lg:h-8 lg:w-8" letterColor="#032957" />
                <span className="flex items-center gap-0.5">
                  ถามรุ่นสินค้า <ArrowUpRight size={16} />
                </span>
              </a>
            </li>
          </ul>
        </Reveal>
      </div>
    </section>
  )
}
