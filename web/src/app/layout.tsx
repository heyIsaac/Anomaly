import type { Metadata } from 'next'
import { IBM_Plex_Mono, Inter, Source_Serif_4 } from 'next/font/google'
import { Header } from '@/widgets/header'
import { Footer } from '@/widgets/footer'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const ibmPlexMono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-ibm-plex-mono' })
const sourceSerif = Source_Serif_4({ subsets: ['latin'], variable: '--font-source-serif' })

export const metadata: Metadata = {
  title: 'ANOMALY: preços em compras públicas',
  description: 'Preços de compras públicas do RJ, como gasolina e papel A4, comparados com a referência estadual.',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${ibmPlexMono.variable} ${sourceSerif.variable}`}>
      <body className="flex min-h-dvh flex-col antialiased">
        <Header />
        <main className="mx-auto w-full max-w-[1200px] flex-1 px-5 pb-20 sm:px-8">{children}</main>
        <Footer />
      </body>
    </html>
  )
}
