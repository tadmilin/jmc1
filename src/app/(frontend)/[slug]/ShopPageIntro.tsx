import Link from 'next/link'
import React from 'react'

import { site } from '@/content/site'
import type { Page } from '@/payload-types'

export const downloads = {
  title: 'ดาวน์โหลดแคตตาล็อกสินค้า',
  description:
    'เลือกดูและดาวน์โหลดแคตตาล็อกสินค้าเป็นไฟล์ PDF เช็กรุ่นและรายละเอียดก่อนสอบถามราคาและสต็อกกับร้านจงมีชัยค้าวัสดุ ตลิ่งชัน',
}

// Match only the original one-line CMS placeholder. Keep editor drafts and real blocks intact.
function isAboutPlaceholder(block: Page['layout'][number]) {
  if (block.blockType !== 'content' || block.columns?.length !== 1) return false
  const column = block.columns[0]
  const nodes = column?.richText?.root.children
  if (column?.enableLink || nodes?.length !== 1 || nodes[0]?.type !== 'paragraph') return false
  const children = nodes[0].children
  return (
    Array.isArray(children) &&
    children.length === 1 &&
    children[0]?.type === 'text' &&
    children[0].text?.trim() === 'ข้อความทำ SEO'
  )
}

export function publishedAboutBlocks(layout: Page['layout']) {
  return layout.filter((block) => !isAboutPlaceholder(block))
}

export function ShopPageIntro({ slug }: { slug: 'aboutus' | 'catalogs' }) {
  const about = slug === 'aboutus'
  return (
    <header className="bg-shop-ice py-10 text-shop sm:py-14">
      <div className="container-x">
        <h1 className="text-3xl font-bold leading-tight sm:text-5xl">
          {about ? `เกี่ยวกับ${site.name}` : downloads.title}
        </h1>
        <div className="mt-5 max-w-3xl space-y-3 text-base leading-8 sm:text-lg">
          {about ? (
            <>
              <p>
                ร้านวัสดุก่อสร้างที่{site.address.short} มีประสบการณ์กว่า {site.facts.years} ปี
                จำหน่ายอิฐ หิน ปูน ทราย เหล็ก ท่อประปาและอุปกรณ์ไฟฟ้า ที่ร้านมีศูนย์ผสมสี TOA Color
                World
              </p>
              <p>
                ส่งรายการวัสดุพร้อมพิกัดหน้างานทาง LINE ให้ร้านเช็กของและเลือกขนาดรถ
                เรามีทั้งรถกระบะ รถ 6 ล้อ และรถเครนสำหรับงานยกของหนัก
              </p>
              <p>{site.hours.label}</p>
            </>
          ) : (
            <p>{downloads.description}</p>
          )}
          <div className="flex flex-wrap gap-x-6 gap-y-2 font-semibold text-shop-blue underline-offset-4">
            <Link className="underline" href="/catalog">
              ค้นหาวัสดุก่อสร้าง
            </Link>
            <Link className="underline" href="/construction-materials-near-me">
              แผนที่และเส้นทางมาร้าน
            </Link>
            <a className="underline" href={site.line.addUrl}>
              สอบถามทาง LINE
            </a>
          </div>
        </div>
      </div>
    </header>
  )
}
