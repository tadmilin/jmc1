import { labelCodes } from '@/utils/toa-color'

export const acceptImages = 'image/jpeg,image/png,image/webp,image/heic,image/heif,image/avif'
export async function readPhoto(file?: File) {
  if (
    file &&
    (!file.size ||
      file.size > 20 * 1024 * 1024 ||
      (file.type && !acceptImages.split(',').includes(file.type)))
  ) {
    throw Error('เลือกรูปถ่ายขนาดไม่เกิน 20 MB เช่น JPG หรือ PNG')
  }
  const url = file ? URL.createObjectURL(file) : '/images/catalog/toa-room.webp'
  try {
    const img = new Image()
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(Error('อุปกรณ์นี้เปิดรูปไม่ได้ ลองใช้ JPG, PNG หรือภาพหน้าจอ'))
      img.src = url
    })
    const w = img.naturalWidth,
      h = img.naturalHeight
    const scale = Math.min(1, 1600 / Math.max(w, h))
    if (w * h > 50000000 || Math.min(w, h) * scale < 20)
      throw Error('ลองครอปให้เห็นเฉพาะบริเวณที่จะตรวจ แล้วเลือกรูปใหม่')
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(w * scale)
    canvas.height = Math.round(h * scale)
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw Error('เปิดรูปไม่ได้ กรุณาลองใช้รูปที่เล็กลง')
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    return ctx
  } finally {
    if (file) URL.revokeObjectURL(url)
  }
}

// Load the on-device English OCR model only for a label, never for a wall photo.
export async function readLabel(canvas: HTMLCanvasElement) {
  const { createWorker, OEM, PSM } = await import('tesseract.js')
  const root = location.origin + '/color-ocr/v7'
  let worker: Awaited<ReturnType<typeof createWorker>> | undefined
  let timer: number | undefined
  let done = false
  try {
    return await new Promise<string[]>((resolve, reject) => {
      timer = window.setTimeout(() => reject(Error('OCR timeout')), 45000)
      createWorker('eng', OEM.LSTM_ONLY, {
        workerPath: root + '/worker.min.js',
        workerBlobURL: false,
        corePath: root,
        langPath: root,
        errorHandler: reject,
      })
        .then(async (engine) => {
          if (done) return engine.terminate()
          worker = engine
          await engine.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT })
          const { data } = await engine.recognize(canvas)
          resolve(labelCodes(data.text))
        })
        .catch(reject)
    })
  } finally {
    done = true
    window.clearTimeout(timer)
    await worker?.terminate()
  }
}
