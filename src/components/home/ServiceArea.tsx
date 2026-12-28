import Link from 'next/link'
import React from 'react'
import { ArrowUpRight } from 'lucide-react'

import { Reveal } from '@/components/site/Reveal'
import { serviceAreas } from '@/content/areas'
import { site } from '@/content/site'
import { DeliveryRoute } from './DeliveryRoute'

export function ServiceArea() {
  return (
    <section
      id="service-area"
      aria-labelledby="area-title"
      className="bg-white py-12 text-shop lg:py-20"
    >
      <div className="container-x grid gap-y-7 lg:grid-cols-2 lg:gap-x-12">
        <Reveal>
          <p className="eyebrow text-shop-blue">Service area</p>
          <h2
            id="area-title"
            className="mt-3 text-[clamp(2rem,4vw,3.25rem)] font-bold leading-tight tracking-[-0.03em]"
          >
            ส่งถึงหน้างาน
            <br />
            รอบตลิ่งชัน {site.facts.deliveryRadiusKm}+ กม.
          </h2>
          <p className="mt-4 max-w-lg leading-relaxed text-stone-600">
            ร้านอยู่{site.address.short} ส่งวัสดุถึงบ้านและไซต์งานฝั่งธนฯ และนนทบุรีฝั่งใต้
            พื้นที่ไกลกว่านี้ทักไลน์มาถามได้
          </p>
        </Reveal>

        <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <DeliveryRoute />
        </div>

        <div>
          <h3 className="text-xl font-bold">พื้นที่จัดส่งและระยะโดยประมาณ</h3>
          <ul className="mt-3 grid grid-cols-1 border-t border-hairline sm:grid-cols-2 sm:gap-x-6">
            {serviceAreas.map((area) => (
              <li key={area.slug} className="border-b border-hairline">
                <Link
                  href={`/service-areas/${area.slug}`}
                  className="flex min-h-12 items-center justify-between gap-2 py-2 font-medium hover:text-shop-blue"
                >
                  <span>
                    <span className="sr-only">วัสดุก่อสร้าง </span>
                    {area.name}
                  </span>
                  <span className="flex shrink-0 items-center gap-2 text-sm text-stone-600">
                    ~{area.distanceKm} กม. <ArrowUpRight size={16} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <a
            href={site.maps.shareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4"
          >
            ดูรีวิวบน Google Maps <ArrowUpRight size={16} />
          </a>
        </div>
      </div>
    </section>
  )
}
