import Image from 'next/image'
import React from 'react'
import { ArrowUpRight, Clock3, MapPin, Phone, Truck } from 'lucide-react'

import { CountUp } from '@/components/site/CountUp'
import { LineIcon } from '@/components/site/icons'
import { site } from '@/content/site'

export function Hero() {
  return (
    <section className="bg-white text-ink">
      <div className="relative isolate overflow-hidden bg-[#050f89] text-white">
        <div className="container-x relative grid items-center lg:grid-cols-[45%_55%]">
          <div className="z-10 pt-8 sm:pt-12 lg:py-12 xl:py-14">
            <h1>
              <span className="kicker flex items-center gap-2 text-sm text-white sm:text-base">
                <MapPin className="h-4 w-4 shrink-0 text-[#ffce4a]" />
                ร้านวัสดุก่อสร้างใกล้ฉัน · {site.address.short}
              </span>
              <span className="mt-4 block text-[clamp(2.45rem,11.6vw,4.6rem)] font-bold leading-[1.18] tracking-[-0.035em] lg:text-[clamp(3.5rem,5.55vw,5.1rem)]">
                <span className="mask-line">
                  <span>วัสดุก่อสร้าง</span>
                </span>
                <span className="mask-line text-[#ffda66]">
                  <span style={{ animationDelay: '100ms' }}>ส่งถึงหน้างาน</span>
                </span>
              </span>
            </h1>
            <p className="fade-in mt-5 max-w-md text-base leading-relaxed text-white/90 sm:text-lg">
              ตั้งแต่งานฐานรากถึงหลังคา ส่งรายการหรือรูปสินค้าทาง LINE
              ให้ร้านเช็กราคาและจัดรถให้เหมาะกับหน้างาน
            </p>
            <div className="fade-in mt-6 flex flex-wrap items-center gap-2.5 sm:mt-8 sm:gap-3">
              <a
                href={site.line.addUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-line h-[3.25rem] rounded-xl px-4 max-[359px]:px-2 max-[359px]:text-sm sm:h-14 sm:px-6 sm:text-base"
              >
                <LineIcon className="h-6 w-6 text-white" />
                แอดไลน์ ขอราคา
              </a>
              <a
                href={site.phone.href}
                className="btn h-[3.25rem] rounded-xl bg-white/10 px-3 max-[359px]:px-2 ring-1 ring-inset ring-white/60 hover:bg-white/20 sm:h-14 sm:px-6"
              >
                <Phone className="h-4 w-4" />
                <span className="font-mono text-[0.84rem] max-[359px]:text-xs sm:text-base">
                  {site.phone.display}
                </span>
              </a>
            </div>
            <a
              href="#callback"
              className="mt-3 inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-white/90 hover:underline"
            >
              ฝากเบอร์ให้ร้านโทรกลับ <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>

          <div className="hero-materials relative mx-auto -mt-3 w-full max-w-xs sm:max-w-md lg:mt-0 lg:max-w-none lg:scale-110">
            <Image
              src="/images/catalog/materials.webp"
              alt="ภาพประกอบอิฐมอญ บล็อกคอนกรีต เหล็กเส้น ท่อประปา และหมวกนิรภัย"
              width={1536}
              height={1024}
              priority
              unoptimized
              className="h-auto w-full"
            />
          </div>
        </div>
      </div>

      <div className="border-b border-hairline">
        <dl className="container-x grid grid-cols-3 divide-x divide-hairline py-5 lg:py-6">
          {[
            { icon: Clock3, value: site.facts.years, suffix: '+ ปี', label: 'ประสบการณ์' },
            {
              icon: Truck,
              value: site.facts.deliveryRadiusKm,
              suffix: '+ กม.',
              label: 'ระยะจัดส่ง',
            },
            {
              icon: MapPin,
              value: site.hours.days.length,
              suffix: ' วัน',
              label: site.hours.daysLabel,
              time: `${site.hours.opens}–${site.hours.closes}`,
            },
          ].map(({ icon: Icon, value, suffix, label, time }) => (
            <div
              key={label}
              className="flex flex-col-reverse items-center justify-end gap-1 sm:justify-center px-1 text-center sm:flex-row-reverse sm:gap-3"
            >
              <dt className="text-[0.75rem] leading-5 text-stone-600 sm:text-sm">
                {label}
                {time && <span className="block whitespace-nowrap xl:inline"> {time}</span>}
              </dt>
              <dd className="flex shrink-0 items-center gap-3 text-2xl font-bold tracking-tight lg:text-3xl">
                <Icon className="hidden h-6 w-6 text-signal lg:block" />
                <CountUp value={value} suffix={suffix} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
