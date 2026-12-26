import { Anuphan } from 'next/font/google'
import { GeistMono } from 'geist/font/mono'
import '../(frontend)/globals.css'
import './studio.css'

const anuphan = Anuphan({ subsets: ['thai', 'latin'], display: 'swap', variable: '--font-anuphan' })

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" data-theme="light" className={anuphan.variable + ' ' + GeistMono.variable}>
      <body>{children}</body>
    </html>
  )
}
