import { createRoot } from 'react-dom/client'
import Designer from './Designer'
import { readDesign } from './delivery'
import { shell } from './shell'

function source(id: string) {
  return document.getElementById('jmc-' + id)!.textContent!
}
function template() {
  return shell(
    document.documentElement.className,
    source('css'),
    source('app'),
    source('worker'),
    source('licenses'),
  )
}
const data = source('data')
const root = createRoot(document.getElementById('studio')!)
try {
  const initial = data ? readDesign(data) : undefined
  root.render(<Designer template={template} initial={initial} />)
} catch {
  root.render(<p className="p-6">แบบที่แนบมาเปิดไม่ได้ กรุณาให้ผู้ส่งบันทึกไฟล์ส่งต่อใหม่</p>)
}
