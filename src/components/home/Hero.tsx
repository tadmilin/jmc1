import React from 'react'
import { ArrowUpRight, Clock3, MapPin, Phone, Truck } from 'lucide-react'

import { CountUp } from '@/components/site/CountUp'
import { LineIcon } from '@/components/site/icons'
import { site } from '@/content/site'
import { HeroSlides } from './HeroSlides'

export function Hero() {
  return (
    <section className="bg-white text-ink">
      <div className="delivery-hero relative isolate overflow-hidden text-white">
        <div className="container-x">
          <div className="relative z-10 pb-5 pt-8 sm:py-10 lg:w-[47%] lg:py-14 xl:py-[4.5rem]">
            <h1>
              <span className="kicker flex items-center gap-2 text-sm text-white sm:text-base">
                <MapPin className="h-[1.125rem] w-[1.125rem] shrink-0 text-[#ffda54]" />
                <span className="sr-only">ร้านวัสดุก่อสร้างใกล้ฉัน </span>
                {site.address.short}
              </span>
              <span className="mt-5 block text-[min(13.6vw,5.4rem)] font-bold leading-[1.12] tracking-[-0.035em] lg:mt-7 lg:text-[min(5.8vw,5.25rem)]">
                <span className="mask-line">
                  <span>วัสดุก่อสร้าง</span>
                </span>
                <span className="mask-line text-[#ffda54]">
                  <span style={{ animationDelay: '100ms' }}>ส่งถึงหน้างาน</span>
                </span>
              </span>
            </h1>
            <p className="fade-in mt-4 text-base leading-relaxed text-white/90 sm:text-lg lg:mt-6">
              ส่งรูปหรือรายการวัสดุทาง LINE
              <br />
              เราช่วยเช็กราคาและจัดรถให้เหมาะกับหน้างาน
            </p>
            <div className="fade-in mt-6 flex flex-wrap items-center gap-2.5 sm:mt-8 sm:gap-3">
              <a
                href={site.line.addUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-line h-[3.25rem] rounded-lg px-4 max-[359px]:px-2 max-[359px]:text-sm sm:h-14 sm:px-6 sm:text-base"
              >
                <LineIcon className="h-6 w-6 text-white" />
                แอดไลน์ ขอราคา
              </a>
              <a
                href={site.phone.href}
                className="btn h-[3.25rem] rounded-lg px-3 ring-1 ring-inset ring-white/60 hover:bg-white/15 max-[359px]:px-2 sm:h-14 sm:px-5"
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

        </div>
        <div className="delivery-hero-media relative h-[clamp(19rem,80vw,32rem)] lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[54%]">
          <HeroSlides />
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
