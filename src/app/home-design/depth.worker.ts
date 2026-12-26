import { env, InferenceSession, Tensor } from 'onnxruntime-web/wasm'

declare const JMC_WASM_GZIP: string

// Depth Anything V2 Small (Apache-2.0), with the preprocessing from this model revision.
const weights =
  'https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/4472b7362082ad9968fee890ca0f1e5aca36b93d/onnx/model_quantized.onnx'

async function loadModel() {
  const cache = await self.caches?.open('jmc-depth-v2').catch(() => undefined)
  const cached = await cache?.match(weights)
  if (cached) return cached.arrayBuffer()

  const response = await fetch(weights, {
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    integrity: 'sha256-/PUfGyMDYrKGkLudGAm/BDHynK0gU04/WJvXKFVH8g0=',
    signal: AbortSignal.timeout(90000),
  })
  if (!response.ok) throw new Error()
  const data = await response.arrayBuffer()
  await cache?.put(weights, new Response(data)).catch(() => undefined)
  return data
}

self.onmessage = async ({ data: photo }: MessageEvent<string>) => {
  try {
    env.wasm.numThreads = 1
    const bundled = typeof JMC_WASM_GZIP !== 'undefined' && JMC_WASM_GZIP
    if (bundled) {
      const bytes = Uint8Array.from(atob(bundled), (ch) => ch.charCodeAt(0))
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
      env.wasm.wasmBinary = await new Response(stream).arrayBuffer()
    } else
      env.wasm.wasmPaths = {
        wasm: new URL('onnxruntime-web/ort-wasm-simd-threaded.wasm', import.meta.url).href,
      }
    const model = await loadModel()
    self.postMessage('กำลังประเมินระยะใกล้ไกลบนเครื่องนี้')
    const session = await InferenceSession.create(model, { executionProviders: ['wasm'] })
    const bitmap = await createImageBitmap(await (await fetch(photo)).blob())
    // Multiple of patch size 14. Bound the long edge to keep attention memory small on phones.
    const patches = (length: number) =>
      14 * Math.max(2, Math.round((26 * length) / Math.max(bitmap.width, bitmap.height)))
    const width = patches(bitmap.width)
    const height = patches(bitmap.height)
    const ctx = new OffscreenCanvas(width, height).getContext('2d')!
    ctx.drawImage(bitmap, 0, 0, width, height)
    bitmap.close()
    const rgba = ctx.getImageData(0, 0, width, height).data
    const n = width * height
    const channels = new Float32Array(3 * n)
    for (let i = 0; i < n; i++) {
      channels[i] = (rgba[i * 4]! / 255 - 0.485) / 0.229
      channels[i + n] = (rgba[i * 4 + 1]! / 255 - 0.456) / 0.224
      channels[i + n * 2] = (rgba[i * 4 + 2]! / 255 - 0.406) / 0.225
    }
    const output = await session.run({
      pixel_values: new Tensor('float32', channels, [1, 3, height, width]),
    })
    const depth = output.predicted_depth!.data as Float32Array
    if (depth.length !== n) throw new Error()
    const sorted = depth.slice().sort()
    const low = sorted[Math.floor(n * 0.01)]!
    const high = sorted[Math.floor(n * 0.99)]!
    if (!(high > low)) throw new Error()
    for (let i = 0; i < n; i++) {
      depth[i] = Math.min(1, Math.max(0, (depth[i]! - low) / (high - low))) - 0.5
    }
    self.postMessage({ width, height, depth }, { transfer: [depth.buffer] })
  } catch {
    self.postMessage(null)
  }
}
