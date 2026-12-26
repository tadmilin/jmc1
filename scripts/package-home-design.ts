import { build, type BuildOptions } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { gzipSync } from 'node:zlib'
import { shell } from '../src/app/home-design/shell'

const resolve = createRequire(import.meta.url).resolve
const read = (filename: string) => readFileSync(filename, 'utf8')
const page = read('.next/server/app/home-design.html')
const fonts = page.match(/<html[^>]*class="([^"]+)"/)?.[1]
const css = Array.from(
  page.matchAll(/href="\/_next\/(static\/css\/[a-z\d.-]+\.css)"/gi),
  ([, asset]) => {
    const filename = path.join('.next', asset!)
    return read(filename).replace(/url\(["']?([^"')]+\.woff2)["']?\)/g, (_, url: string) => {
      const file = url.startsWith('/_next/')
        ? path.join('.next', url.slice(7))
        : path.join(path.dirname(filename), url)
      return 'url(data:font/woff2;base64,' + readFileSync(file).toString('base64') + ')'
    })
  },
).join('\n')
if (!fonts || !css.includes('.hd-app') || !css.includes('font/woff2'))
  throw Error('Missing designer CSS or fonts')
const wasm = gzipSync(
  readFileSync(resolve('onnxruntime-web/ort-wasm-simd-threaded.wasm')),
).toString('base64')

async function bundle(entry: string, extra: BuildOptions['define'] = {}) {
  const result = await build({
    entryPoints: ['src/app/home-design/' + entry],
    bundle: true,
    platform: 'browser',
    format: 'iife',
    write: false,
    jsx: 'automatic',
    minify: true,
    legalComments: 'inline',
    target: 'es2022',
    define: {
      'process.env.NODE_ENV': '"production"',
      'process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY': 'undefined',
      ...extra,
    },
    tsconfigRaw: { compilerOptions: { baseUrl: process.cwd(), paths: { '@/*': ['src/*'] } } },
    logOverride: { 'empty-import-meta': 'silent' },
  })
  return result.outputFiles[0]!.text.replace(/<\/script/gi, '<\\/script')
}
const app = await bundle('portable.tsx')
const worker = await bundle('depth.worker.ts', { JMC_WASM_GZIP: JSON.stringify(wasm) })
const licenses = [
  ...['react', 'react-dom', 'three', 'lucide-react', 'zod'].map(
    (pkg) => pkg + '\n' + read('node_modules/' + pkg + '/LICENSE'),
  ),
  'ONNX Runtime Web\n' + read('scripts/onnxruntime-LICENSE.txt'),
  'Copyright 2019 The Anuphan Project Authors (https://github.com/cadsondemak/Anuphan)\n' +
    read('node_modules/geist/LICENSE.TXT'),
].join('\n\n')
const html = shell(fonts, css, app, worker, licenses)
writeFileSync('public/jmc-home-3d.html', html)
console.log('JMC portable editor', (Buffer.byteLength(html) / 1e6).toFixed(1), 'MB')
