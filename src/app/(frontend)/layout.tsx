import type { Metadata } from 'next'
import { Fraunces, Inter } from 'next/font/google'
import React from 'react'

import { dayKey } from '@/lib/eventCalendar'
import { getPayloadClient } from '@/lib/payload'
import { getSiteUrl } from '@/lib/siteUrl'
import { Analytics } from '@/components/site/Analytics'
import { AnnouncementBanner } from '@/components/site/AnnouncementBanner'
import { CookieConsentBanner } from '@/components/site/CookieConsentBanner'
import { Footer } from '@/components/site/Footer'
import { Nav } from '@/components/site/Nav'
import { WhatsAppButton } from '@/components/site/WhatsAppButton'
import './styles.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-fraunces' })

// Site-wide defaults. Facebook, WhatsApp, Instagram and X read these Open Graph
// / Twitter tags to build the preview card when a link is shared. The preview
// image comes from opengraph-image.tsx next to this file; pages with their own
// content (news posts, ministries, sermons, events) override title/description.
export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: 'City of God Christian Centre',
  description: 'A Place to Belong, Believe, and Become.',
  openGraph: {
    type: 'website',
    siteName: 'City of God Christian Centre',
    locale: 'en_GB',
    title: 'City of God Christian Centre',
    description: 'A Place to Belong, Believe, and Become.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'City of God Christian Centre',
    description: 'A Place to Belong, Believe, and Become.',
  },
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const payload = await getPayloadClient()
  const settings = await payload.findGlobal({ slug: 'settings' }).catch(() => null)
  const churchName = settings?.siteName || 'City of God Christian Centre'
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID
  const announcement = await payload.findGlobal({ slug: 'announcement', depth: 0 }).catch(() => null)
  const notice = announcement?.show ? announcement.message?.trim() : undefined

  return (
    <html lang="en" className={`${inter.variable} ${fraunces.variable}`}>
      <body className="flex min-h-screen flex-col font-sans">
        {announcement && notice && (
          <AnnouncementBanner
            message={notice}
            linkUrl={announcement.linkUrl?.trim() || undefined}
            linkLabel={announcement.linkLabel?.trim() || undefined}
            from={announcement.startDate ? dayKey(announcement.startDate) : undefined}
            until={announcement.endDate ? dayKey(announcement.endDate) : undefined}
            today={dayKey(new Date())}
          />
        )}
        <Nav churchName={churchName} />
        <main className="flex-1">{children}</main>
        <Footer settings={settings} churchName={churchName} />
        <WhatsAppButton />
        {gaId && <Analytics measurementId={gaId} />}
        <CookieConsentBanner />
      </body>
    </html>
  )
}
