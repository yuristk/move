import type { Metadata, Viewport } from 'next'
import '@/styles/c.css'
import './globals.css'
import { Providers } from '@/components/Providers'

const FONTES =
  'https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Inter:wght@400;500;600;700;800&family=Unbounded:wght@800&display=swap'

export const metadata: Metadata = {
  title: 'TB3 Move Junto',
  description: 'Treine junto com seus amigos: sessões em grupo por QR code, mapa ao vivo, cartão do treino e dicas de alimentação do Roger e da Ana. Demonstração para o time.',
  applicationName: 'TB3 Move Junto',
  manifest: '/manifest.webmanifest',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  formatDetection: { telephone: false, email: false, address: false },
  appleWebApp: { capable: true, title: 'TB3', statusBarStyle: 'black' },
  icons: {
    icon: [
      { url: '/icons/icon.svg', type: 'image/svg+xml' },
      { url: '/icons/icon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  other: { 'apple-mobile-web-app-capable': 'yes' },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
  themeColor: '#06121A',
  colorScheme: 'dark',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={FONTES} />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
