import type { Metadata } from 'next'
import { site } from '@/content/site'
import { featureMetadata } from '@/utilities/featureMetadata'
import Designer from './Designer'

export const metadata: Metadata = featureMetadata('home-design', {
  title: 'ออกแบบบ้าน 3D วางแปลนห้องและจำลองโซลาร์ | ' + site.name + ' ตลิ่งชัน',
  description:
    'จัดผังบ้านและห้องจากรูปด้วยขนาดจริง ทดลองสี วางเฟอร์นิเจอร์ ดูเงาแดดตามพิกัดไทย และประมาณผลตอบแทนโซลาร์บนหลังคา',
  icons: { icon: '/favicon.svg' },
})
export default function HomeDesignPage() {
  return <Designer />
}
