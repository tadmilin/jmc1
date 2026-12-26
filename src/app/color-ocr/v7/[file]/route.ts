import { readFile } from 'node:fs/promises'
import Module from 'node:module'
import path from 'node:path'

// Generate only the LSTM runtimes used by the pinned browser worker. No third-party CDN.
const files = [
  'worker.min.js',
  'eng.traineddata.gz',
  'tesseract-core-lstm.wasm.js',
  'tesseract-core-simd-lstm.wasm.js',
  'tesseract-core-relaxedsimd-lstm.wasm.js',
]
export const dynamic = 'force-static'
export const dynamicParams = false
export const generateStaticParams = () => files.map((file) => ({ file }))

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params
  if (!files.includes(file)) return new Response(null, { status: 404 })
  const fromRoot = Module.createRequire(path.resolve('package.json'))
  const worker = fromRoot.resolve('tesseract.js/dist/worker.min.js')
  const data = file === 'eng.traineddata.gz'
  const source = data
    ? fromRoot.resolve('@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz')
    : file === 'worker.min.js'
      ? worker
      : Module.createRequire(worker).resolve('tesseract.js-core/' + file)
  return new Response(await readFile(source), {
    headers: {
      'Content-Type': data ? 'application/octet-stream' : 'application/javascript; charset=utf-8',
      'Cache-Control': 'public, max-age=604800',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
