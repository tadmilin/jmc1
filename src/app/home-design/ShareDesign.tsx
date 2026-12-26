import { useEffect, useRef, useState } from 'react'
import { Download, FileJson, FileBox, Share2, X } from 'lucide-react'
import { customerFile, downloadFile, safeName, type CameraState } from './delivery'
import { projectSchema, type Project } from './design'

type Props = {
  project: Project
  camera: CameraState
  template?: () => string
  close: () => void
}
export default function ShareDesign({ project, camera, template, close }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [photos, setPhotos] = useState(false)
  const [location, setLocation] = useState(false)
  const [source, setSource] = useState('')
  const [message, setMessage] = useState('')
  const [failed, setFailed] = useState(false)
  const hasPhotos = Object.values(project.photos).some(Boolean)
  useEffect(() => {
    const modal = ref.current!
    modal.showModal()
    const controller = new AbortController()
    async function prepare() {
      if (template) return template()
      const response = await fetch('/jmc-home-3d.html', {
        signal: controller.signal,
        mode: 'same-origin',
        redirect: 'error',
      })
      if (!response.ok) throw Error()
      return response.text()
    }
    prepare()
      .then((text) => {
        if (!text.includes('id="jmc-app"') || !text.includes('id="jmc-data"')) throw Error()
        setSource(text)
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true)
      })
    return () => {
      controller.abort()
      modal.close()
    }
  }, [template])
  function deliver(native: boolean) {
    try {
      const file = customerFile(source, projectSchema.parse(project), camera, photos, location)
      if (native) {
        if (!navigator.canShare?.({ files: [file] })) {
          setMessage('แอปนี้ไม่รองรับการแนบ HTML ใช้ปุ่มดาวน์โหลดแล้วแนบไฟล์เองได้')
          return
        }
        navigator.share({ files: [file], title: file.name }).catch((e) => {
          if (e.name !== 'AbortError') setMessage('แชร์ไม่ได้บนเครื่องนี้ โปรดใช้ปุ่มดาวน์โหลด')
        })
      } else {
        downloadFile(file)
        setMessage('ตรวจไฟล์ ' + file.name + ' ในรายการดาวน์โหลด แล้วส่งเป็นเอกสารแนบ')
      }
    } catch {
      setMessage('สร้างไฟล์ไม่ได้ โปรดตรวจแบบแล้วลองใหม่ หรือบันทึกเป็น JSON')
    }
  }
  return (
    <dialog
      ref={ref}
      onCancel={close}
      aria-labelledby="hd-share"
      className="m-auto max-h-[90dvh] w-[min(440px,94vw)] overflow-y-auto rounded-2xl bg-white p-6 text-ink shadow-xl backdrop:bg-ink/50"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id="hd-share" className="text-xl font-bold">
          ส่งแบบให้ลูกค้าลอง
        </h2>
        <button
          className="rounded-full bg-concrete p-2"
          aria-label="ปิดหน้าต่างส่งต่อ"
          onClick={close}
        >
          <X size={17} />
        </button>
      </div>
      <div className="my-4 flex items-center gap-3 rounded-xl bg-concrete p-4">
        <FileBox className="shrink-0 text-signal" size={30} />
        <div>
          <b className="block break-words">{safeName(project.name)}</b>
          <p className="text-sm">
            {project.width} × {project.depth} ม. · {project.levels.length} ชั้น
          </p>
        </div>
      </div>
      <p className="text-sm leading-relaxed">
        ลูกค้าเปิดไฟล์ HTML ด้วย Chrome หรือ Edge บนคอมพิวเตอร์เพื่อหมุนดูและแก้ต่อได้ทันที
        ไฟล์มีชื่อห้อง งบประมาณ และค่าโซลาร์ที่คุณตั้งไว้
      </p>
      <div className="my-4 space-y-3 text-sm">
        {hasPhotos && (
          <label className="flex cursor-pointer items-center gap-3">
            <input
              className="h-5 w-5 accent-signal"
              type="checkbox"
              checked={photos}
              onChange={(e) => {
                setPhotos(e.target.checked)
                setMessage('')
              }}
            />
            รวมรูปถ่ายและภาพแปลน
          </label>
        )}
        <label className="flex cursor-pointer items-center gap-3">
          <input
            className="h-5 w-5 accent-signal"
            type="checkbox"
            checked={location}
            onChange={(e) => {
              setLocation(e.target.checked)
              setMessage('')
            }}
          />
          รวมพิกัดและข้อมูลแดดของสถานที่
        </label>
        <p className="text-xs text-stone-600">
          {location
            ? 'ผู้รับจะเห็นพิกัดที่บันทึกไว้'
            : 'หากไม่รวมพิกัด ระบบจะใช้ตำแหน่งร้านเป็นตัวอย่าง เงาและผลผลิตอาจเปลี่ยนไป'}
        </p>
      </div>
      {failed ? (
        <div role="alert" className="rounded-xl bg-concrete p-3 text-sm">
          <FileJson className="mb-2" />
          ยังโหลดโปรแกรมสำหรับส่งต่อไม่ได้ โปรดเชื่อมต่ออินเทอร์เน็ตแล้วเปิดหน้านี้อีกครั้ง
          หรือใช้บันทึกแบบเพื่อดาวน์โหลด JSON ซึ่งรวมรูปและพิกัด
        </div>
      ) : (
        <>
          <button className="hd-action w-full" disabled={!source} onClick={() => deliver(false)}>
            <Download size={17} />
            {source ? 'ดาวน์โหลดไฟล์ให้ลูกค้า' : 'กำลังเตรียมไฟล์…'}
          </button>
          {typeof navigator.share === 'function' && (
            <button
              disabled={!source}
              className="hd-secondary mt-2 w-full"
              onClick={() => deliver(true)}
            >
              <Share2 size={17} />
              เลือกแอปส่งไฟล์
            </button>
          )}
        </>
      )}
      <p role="status" className="mt-3 break-words text-sm text-signal">
        {message}
      </p>
    </dialog>
  )
}
