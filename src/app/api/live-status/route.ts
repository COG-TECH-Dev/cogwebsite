import { NextResponse } from 'next/server'

import { getPayloadClient } from '@/lib/payload'
import { getLiveStatus } from '@/lib/youtubeLive'

// The channel address almost never changes, so each server remembers it for an hour instead of asking the database on
// every check. These checks come all day from every open tab, and each database question used to keep the database awake
// (and billed) around the clock.
const CHANNEL_TTL_MS = 60 * 60_000
let channel: { at: number; id: string | null | undefined } | null = null

async function youtubeChannelId() {
  if (channel && Date.now() - channel.at < CHANNEL_TTL_MS) return channel.id
  const payload = await getPayloadClient()
  const settings = await payload.findGlobal({ slug: 'settings' }).catch(() => null)
  channel = { at: Date.now(), id: settings?.socialLinks?.youtubeChannelId }
  return channel.id
}

// Public and tiny: the header button asks this about once a minute. The CDN
// holds each answer for 30 seconds, so YouTube is asked far less often than
// visitors ask us.
export async function GET() {
  const status = await getLiveStatus(await youtubeChannelId())
  return NextResponse.json(status, {
    headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=30' },
  })
}
