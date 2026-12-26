import type { Metadata } from 'next'
import { site } from '@/content/site'
import { getServerSideURL } from '@/utilities/getURL'
import Designer from './Designer'

export const metadata: Metadata = {
  title: 'ออกแบบบ้าน 3D วางแปลนห้องและจำลองโซลาร์ | ' + site.name + ' ตลิ่งชัน',
  description:
    'จัดผังบ้านและห้องจากรูปด้วยขนาดจริง ทดลองสี วางเฟอร์นิเจอร์ ดูเงาแดดตามพิกัดไทย และประมาณผลตอบแทนโซลาร์บนหลังคา',
  alternates: { canonical: getServerSideURL() + '/home-design' },
  icons: { icon: '/favicon.svg' },
}
export default function HomeDesignPage() {
  return <Designer />
}
