'use client'

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Check, ClipboardList, Copy, Plus, Trash2, X } from 'lucide-react'
import { lineMessageUrl, site } from '@/content/site'
import { LineIcon } from '@/components/site/icons'
import { formatRequest, readSelection, type Selection } from '@/utils/quote-list'

const storageKey = 'jmc.request.v1'
const QuoteContext = createContext<{
  items: Selection[]
  toggle: (item: Selection) => void
} | null>(null)

export function AddToQuote({ id, name }: { id: string; name: string }) {
  const context = useContext(QuoteContext)
  if (!context) return null
  const selected = context.items.some((row) => row.id === id)
  const Icon = selected ? Check : Plus
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={`${selected ? 'นำออกจาก' : 'เพิ่มใน'}รายการขอราคา ${name}`}
      onClick={() => context.toggle({ id, name, quantity: '' })}
      className="relative z-10 inline-flex min-h-10 items-center justify-center gap-1 rounded-xl border border-signal/20 bg-paper px-2 py-2 text-sm font-semibold text-signal hover:bg-concrete aria-pressed:bg-signal aria-pressed:text-white"
    >
      <Icon size={16} className="shrink-0" />
      {selected ? 'เลือกแล้ว' : 'เก็บขอราคา'}
    </button>
  )
}

export function QuoteList({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Selection[]>([])
  const [copied, setCopied] = useState(false)
  const [manual, setManual] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const fallback = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(storageKey)
      const restored = readSelection(saved)
      setItems(restored)
      if (saved?.includes('"ref/')) sessionStorage.setItem(storageKey, JSON.stringify(restored))
    } catch {
      /* Private browsing can block storage. */
    }
  }, [])
  function update(next: Selection[]) {
    setItems(next)
    setCopied(false)
    setManual(false)
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(next))
    } catch {
      /* Keep the current list in memory. */
    }
    if (!next.length) dialog.current?.close?.()
  }
  function toggle(item: Selection) {
    update(
      items.some((i) => i.id === item.id)
        ? items.filter((i) => i.id !== item.id)
        : [...items, item],
    )
  }
  const message = formatRequest(items)
  const link = lineMessageUrl(message)
  const long = link.length > 1900
  async function copy() {
    try {
      await navigator.clipboard.writeText(message)
      setCopied(true)
    } catch {
      setManual(true)
      requestAnimationFrame(() => fallback.current?.select())
    }
  }
  return (
    <QuoteContext.Provider value={{ items, toggle }}>
      {children}
      {items.length > 0 && (
        <>
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => {
              const panel = dialog.current
              if (panel?.showModal) panel.showModal()
              else panel?.setAttribute('open', '')
            }}
            className="btn btn-ink fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] left-3 z-40 h-11 px-4 shadow-lg lg:bottom-6 lg:left-6"
          >
            <ClipboardList size={18} />
            ขอราคา {items.length} รายการ
          </button>
          <dialog
            ref={dialog}
            aria-labelledby="request-heading"
            className="fixed inset-0 z-50 m-auto max-h-[88vh] w-[calc(100%-1.5rem)] max-w-xl overflow-y-auto overscroll-contain rounded-2xl bg-white text-ink shadow-xl backdrop:bg-ink/60"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-hairline bg-white px-4 py-3 sm:px-6">
              <h2 id="request-heading" className="text-xl font-bold">
                รายการขอราคา ({items.length})
              </h2>
              <button
                aria-label="ปิดรายการ"
                type="button"
                className="grid size-11 place-items-center rounded-full hover:bg-paper"
                onClick={() => {
                  if (dialog.current?.close) dialog.current.close()
                  else dialog.current?.removeAttribute('open')
                }}
              >
                <X size={20} />
              </button>
            </div>
            <div className="px-4 sm:px-6">
              <p className="pt-4 text-sm leading-6 text-stone-600">
                ระบุจำนวนพร้อมหน่วยเท่าที่ทราบ แล้วส่งรายการให้ร้านเช็กราคาและค่าจัดส่ง
              </p>
              <ol className="divide-y divide-hairline">
                {items.map((item, i) => (
                  <li key={item.id} className="flex items-start gap-2 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="break-words font-medium">
                        {i + 1}. {item.name}
                      </p>
                      <input
                        aria-label={`จำนวนและหน่วย ${item.name}`}
                        type="text"
                        maxLength={60}
                        className="mt-2 h-11 w-full rounded-lg border border-hairline bg-paper px-3 text-base"
                        placeholder="เช่น 40 ถุง หรือ 2 คิว"
                        value={item.quantity}
                        onChange={(e) =>
                          update(
                            items.map((row) =>
                              row.id === item.id ? { ...row, quantity: e.target.value } : row,
                            ),
                          )
                        }
                      />
                    </div>
                    <button
                      type="button"
                      aria-label={`ลบ ${item.name}`}
                      onClick={() => toggle(item)}
                      className="grid size-11 shrink-0 place-items-center rounded-full text-stone-600 hover:bg-concrete"
                    >
                      <Trash2 size={18} />
                    </button>
                  </li>
                ))}
              </ol>
              {manual && (
                <textarea
                  readOnly
                  ref={fallback}
                  aria-label="ข้อความสำหรับคัดลอก"
                  className="my-2 h-32 w-full rounded-xl border p-3"
                  value={message}
                />
              )}
            </div>
            <div className="sticky bottom-0 border-t border-hairline bg-white p-4 sm:px-6">
              <p role="status" className="mb-2 text-sm text-stone-600">
                {manual
                  ? 'เลือกข้อความด้านบนแล้วคัดลอกไปวางใน LINE'
                  : copied
                    ? 'คัดลอกแล้ว นำไปวางในแชตร้านได้เลย'
                    : long
                      ? 'รายการยาว กรุณาคัดลอกรายการแล้ววางในแชต LINE'
                      : 'ตรวจข้อความใน LINE ก่อนกดส่งให้ร้าน'}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn btn-ghost flex-1 rounded-xl px-3"
                  onClick={copy}
                >
                  <Copy size={16} />
                  คัดลอก
                </button>
                <a
                  href={long ? site.line.addUrl : link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-line flex-1 rounded-xl px-3"
                >
                  <LineIcon className="size-5" />
                  {long ? 'เปิด LINE ร้าน' : 'ขอราคาทาง LINE'}
                </a>
              </div>
            </div>
          </dialog>
        </>
      )}
    </QuoteContext.Provider>
  )
}
