import React from 'react'
import { ArrowUpRight, Clock3, MapPin, Navigation, Phone, Store, Truck } from 'lucide-react'

import { CountUp } from '@/components/site/CountUp'
import { LineIcon } from '@/components/site/icons'
import { site } from '@/content/site'
import { HeroSlides } from './HeroSlides'

export function Hero({ nearby = false }: { nearby?: boolean }) {
  return (
    <section className="delivery-hero text-shop">
      <div className="container-x grid gap-y-5 py-6 sm:py-9 md:grid-cols-[46%_1fr] md:gap-x-7 lg:gap-x-12 lg:gap-y-7 lg:py-12">
        <div className="hero-copy relative">
          <h1>
            <span className="shop-sign kicker relative isolate inline-flex items-center gap-2 bg-shop py-2 pl-3 pr-7 text-sm font-semibold text-white lg:text-base">
              <MapPin size={17} className="text-shop-sky" />
              {!nearby && <span className="sr-only">ร้านวัสดุก่อสร้างใกล้ฉัน </span>}
              {site.address.short}{' '}
            </span>
            <span className="hero-title mt-2 block text-[min(14.6vw,4.8rem)] font-bold leading-[1.12] tracking-[-0.035em] md:text-[min(6.7vw,5.75rem)] lg:mt-4">
              <span className={nearby ? 'mask-line text-[0.86em]' : 'mask-line'}>
                <span>{nearby ? 'ร้านวัสดุก่อสร้าง' : 'วัสดุก่อสร้าง '}</span>
              </span>
              <span className="mask-line text-shop-blue">
                <span className="relative w-fit" style={{ animationDelay: '100ms' }}>
                  {nearby ? 'ใกล้ฉัน' : 'ส่งถึงหน้างาน'}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 260 17"
                    className="absolute -bottom-[0.15em] right-0 w-[51%] fill-shop-sky"
                  >
                    <path d="M0 16 11 8 260 1 246 12ZM220 14l29-1-5 3h-41Z" />
                  </svg>
                </span>
              </span>
            </span>
          </h1>
          <p className="fade-in mt-5 font-medium leading-relaxed text-ink-600 max-[359px]:text-[0.9375rem] sm:text-lg md:text-base lg:mt-7 lg:text-xl">
            {nearby ? (
              <>
                {site.name}
                <br />
                {site.hours.label}
              </>
            ) : (
              <>
                ส่งรูปหรือรายการวัสดุพร้อมพิกัดทาง LINE
                <br />
                เราช่วยเช็กราคาและเลือกขนาดรถให้
              </>
            )}
          </p>
          <div className="fade-in mt-5 flex flex-wrap items-center gap-2 lg:mt-7 lg:gap-3">
            <a
              href={nearby ? site.maps.directionsUrl : site.line.addUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-line h-[3.25rem] rounded-xl px-4 max-[359px]:px-2 max-[359px]:text-sm lg:h-14 lg:px-6 lg:text-base"
            >
              {nearby ? (
                <>
                  <Navigation size={19} />
                  นำทางมาร้าน
                </>
              ) : (
                <>
                  <LineIcon className="h-6 w-6 text-white" />
                  แอดไลน์ ขอราคา
                </>
              )}
            </a>
            <a
              href={site.phone.href}
              className="btn h-[3.25rem] rounded-xl bg-shop px-3 text-white hover:bg-shop-blue max-[359px]:px-2 lg:h-14 lg:px-5"
            >
              <Phone size={16} />
              <span className="font-mono text-[0.84rem] max-[359px]:text-xs lg:text-base">
                {site.phone.display}
              </span>
            </a>
          </div>
          <a
            href={nearby ? '#service-area' : '#callback'}
            className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-shop-blue underline decoration-shop-blue/40 underline-offset-4 hover:decoration-current lg:mt-2"
          >
            {nearby ? 'เช็กระยะทางจากจุดของคุณ' : 'ฝากเบอร์ให้ร้านโทรกลับ'}
            <ArrowUpRight size={16} />
          </a>
        </div>

        <div className="relative -mt-4 aspect-[1.25] md:col-start-2 md:row-span-2 md:row-start-1 md:mt-0 md:aspect-auto">
          <HeroSlides />
        </div>

        <dl className="grid grid-cols-3 divide-x divide-shop-blue/25 text-center md:border-t-2 md:border-shop-blue/30 md:pt-5">
          {[
            { icon: Store, value: site.facts.years, suffix: '+ ปี', label: 'ประสบการณ์' },
            {
              icon: Truck,
              value: site.facts.deliveryRadiusKm,
              suffix: '+ กม.',
              label: 'ระยะจัดส่ง',
            },
            {
              icon: Clock3,
              value: site.hours.days.length,
              suffix: ' วัน',
              label: site.hours.daysLabel,
              time: `${site.hours.opens}–${site.hours.closes}`,
            },
          ].map(({ icon: Icon, value, suffix, label, time }) => (
            <div key={label} className="flex flex-col-reverse justify-end gap-1">
              <dt className="text-xs leading-5 text-ink-600 lg:text-sm">
                {label}
                {time && <span className="block whitespace-nowrap xl:inline"> {time}</span>}
              </dt>
              <dd className="flex items-center justify-center gap-2 text-xl font-bold tracking-tight lg:text-2xl">
                <Icon className="hidden text-shop-blue lg:block" size={21} />
                <CountUp value={value} suffix={suffix} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
