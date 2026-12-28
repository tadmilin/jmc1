import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'

const tools = [
  {
    href: '/home-design',
    title: 'ออกแบบบ้าน 3D',
    description: 'วางผังห้อง จัดเฟอร์นิเจอร์ แล้วดูบ้านแบบสามมิติ',
  },
  {
    href: '/calculator',
    title: 'คำนวณสี',
    description: 'กรอกขนาดห้อง ดูปริมาณสีและขนาดถังที่ต้องใช้',
  },
]

export function HomeTools() {
  return (
    <nav aria-label="เครื่องมือวางแผนงานบ้าน" className="border-b border-hairline bg-white">
      <div className="container-x grid divide-y divide-hairline md:grid-cols-2 md:divide-x md:divide-y-0">
        {tools.map(({ href, title, description }) => (
          <Link
            key={href}
            href={href}
            prefetch={false}
            className="group flex items-center justify-between gap-3 py-5 text-shop md:first:pr-6 md:last:pl-6 lg:gap-6 lg:py-6 lg:first:pr-10 lg:last:pl-10"
          >
            <div>
              <h2 className="flex items-center gap-1 text-xl font-bold tracking-tight group-hover:text-shop-blue lg:gap-2 lg:text-3xl">
                {title}
                <ArrowUpRight className="h-5 w-5 shrink-0 text-shop-blue transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 lg:h-6 lg:w-6" />
              </h2>
              <p className="mt-1.5 max-w-[15rem] text-sm leading-relaxed text-ink-600 lg:text-base">
                {description}
              </p>
            </div>
            <div className="relative aspect-[3/2] w-[39%] shrink-0">
              <Image
                src={`/images/hero${href}.svg`}
                alt=""
                fill
                unoptimized
                className="object-contain transition-transform duration-500 group-hover:scale-105"
              />
            </div>
          </Link>
        ))}
      </div>
    </nav>
  )
}
