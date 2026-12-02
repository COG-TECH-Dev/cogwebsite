'use client'

import Link from 'next/link'
import { useSyncExternalStore } from 'react'

import { dayKey } from '@/lib/eventCalendar'

const subscribe = () => () => {}

/**
 * The notice across the top of every page, written in the admin (Announcement Banner). A page may have been built some
 * time ago, so the first and last days are checked again against today's date in the visitor's browser.
 */
export function AnnouncementBanner({
  message,
  linkUrl,
  linkLabel,
  from,
  until,
  today,
}: {
  message: string
  linkUrl?: string
  linkLabel?: string
  /** "YYYY-MM-DD" days in UK time. */
  from?: string
  until?: string
  /** Today when the page was built. */
  today: string
}) {
  const day = useSyncExternalStore(
    subscribe,
    () => dayKey(new Date()),
    () => today,
  )
  if ((from && day < from) || (until && day > until)) return null

  const words = linkLabel || 'Find out more'
  const linkClass = 'whitespace-nowrap font-semibold text-gold-300 underline underline-offset-2 hover:text-gold-100'
  return (
    <aside aria-label="Announcement" className="bg-brand-700 text-white">
      <p className="mx-auto max-w-6xl text-balance px-6 py-2.5 text-center text-sm font-medium sm:text-base">
        {message}
        {linkUrl && (
          <>
            {' '}
            {linkUrl.startsWith('/') ? (
              <Link href={linkUrl} className={linkClass}>
                {words}
              </Link>
            ) : (
              <a href={linkUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>
                {words}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            )}
          </>
        )}
      </p>
    </aside>
  )
}
