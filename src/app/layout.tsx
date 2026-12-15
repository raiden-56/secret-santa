import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import Script from 'next/script'
import '@fontsource-variable/outfit'
import '@fontsource-variable/plus-jakarta-sans'
import './globals.css'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { Providers } from '@/components/layout/Providers'
import { themeScript } from '@/lib/theme'
import { getUser } from '@/server/session'

export const metadata: Metadata = {
  title: { default: 'Secret Santa: draw names, share wishlists', template: '%s · Secret Santa' },
  description: 'Organise a Secret Santa in minutes. Invite people with a link, draw names fairly, share wishlists and reveal your match with a festive gift-box animation.',
  openGraph: {
    title: 'Secret Santa',
    description: 'Draw names fairly, share wishlists and keep every gift a surprise.',
    type: 'website',
  },
}

export const viewport: Viewport = {
  themeColor: '#164B38',
  width: 'device-width',
  initialScale: 1,
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await getUser()
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Script id="theme" strategy="beforeInteractive">
          {themeScript}
        </Script>
        <Providers>
          <div className="flex min-h-dvh flex-col">
            <Header user={user ? { id: user.id, name: user.name, email: user.email } : null} />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
        </Providers>
      </body>
    </html>
  )
}
