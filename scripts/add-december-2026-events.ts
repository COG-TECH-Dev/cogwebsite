// One-off: adds the events on the church's "Upcoming Event Schedule" flyers (30 November 2026 to 3 January 2027) to
// Programmes & Events, published. Run via `npx payload run scripts/add-december-2026-events.ts`.
//
// Add-only and safe to re-run: an event is created only if there is none with the same title on the same day (published or
// draft), and nothing is edited or deleted. The wording is the flyer's. The flyers give no venue, so the location is left
// empty. "14 Days of Glory" (January 2027) is not added: the flyer gives no dates for it yet.
//
// Against production, set NODE_ENV=production first (see the project notes), or Payload treats the database as a dev database.

import { getPayload } from 'payload'

import config from '../src/payload.config'
import { slugify } from '../src/hooks/formatSlug'
import type { Event } from '../src/payload-types'

type Item = { title: string; type: Event['type']; start: string; end?: string; time?: string; lines: string[] }

const ONE_SERVICE = '10am · One service only'

const EVENTS: Item[] = [
  {
    title: 'Week of Spiritual Emphasis / Glorious Entry',
    type: 'programme',
    start: '2026-11-30',
    end: '2026-12-06',
    time: '7pm daily meeting',
    lines: ['Prayer and fasting, with a meeting every day at 7pm.'],
  },
  { title: 'Church Workers Retreat', type: 'programme', start: '2026-12-05', time: '10am – 4pm', lines: ['10am to 4pm. Come fasting.'] },
  {
    title: 'Annual Thanksgiving',
    type: 'programme',
    start: '2026-12-06',
    time: ONE_SERVICE,
    lines: ['Our Sunday service is at 10am. There is only one service this Sunday.'],
  },
  { title: 'Christmas Party', type: 'programme', start: '2026-12-11', time: '7pm', lines: ['Food, music, games and family fun with Christ.'] },
  {
    title: 'All White Sunday',
    type: 'programme',
    start: '2026-12-13',
    time: ONE_SERVICE,
    lines: ['One service at 10am. Come dressed in white.'],
  },
  { title: 'General Church Evangelism', type: 'mission', start: '2026-12-19', lines: ['Stay in touch for more information.'] },
  {
    title: 'Christmas Carol Service',
    type: 'programme',
    start: '2026-12-20',
    time: ONE_SERVICE,
    lines: ['One service at 10am. Come dressed in a Christmas jumper.'],
  },
  { title: 'End of Year Thanksgiving', type: 'programme', start: '2026-12-27', time: ONE_SERVICE, lines: ['One service at 10am.'] },
  { title: 'Crossover Service', type: 'programme', start: '2026-12-31', time: '9pm', lines: ['Cross over to 2027 with us.'] },
  { title: 'Anointing Service', type: 'programme', start: '2027-01-03', time: '10am', lines: ['Join us at 10am.'] },
]

const base = { format: '' as const, indent: 0, version: 1, direction: 'ltr' as const }
const paragraph = (value: string) => ({
  type: 'paragraph',
  ...base,
  textStyle: '',
  textFormat: 0,
  children: [{ mode: 'normal', text: value, type: 'text', style: '', detail: 0, format: 0, version: 1 }],
})
const richText = (lines: string[]) => ({ root: { type: 'root', ...base, children: lines.map(paragraph) } }) as unknown as Event['description']

// Midday, so the day stays the same in any time zone.
const noon = (day: string) => `${day}T12:00:00.000Z`

try {
  // The host only, never the credentials, so it is clear which database this is.
  console.log('Database host:', new URL(process.env.DATABASE_URI ?? '').hostname || '(unknown)')
} catch {
  console.log('Database host: (could not read)')
}

const payload = await getPayload({ config })
// Published or draft: draft: true returns the latest version of each event.
const existing = await payload.find({ collection: 'events', draft: true, limit: 500, pagination: false, depth: 0 })
const key = (title: string, day: string) => `${title.trim().toLowerCase()}|${day}`
const have = new Set(existing.docs.map((e) => key(e.title, String(e.startDate).slice(0, 10))))
const slugs = new Set(existing.docs.map((e) => e.slug))
console.log(`Events before: ${existing.docs.length}`)

let added = 0
for (const item of EVENTS) {
  if (have.has(key(item.title, item.start))) {
    console.log(`Skipped ${item.title} (${item.start}): already there.`)
    continue
  }
  // The year is part of the address, so next year's event of the same name gets its own.
  let slug = slugify(`${item.title} ${item.start.slice(0, 4)}`)
  if (slugs.has(slug)) slug = `${slug}-${item.start.slice(5).replace('-', '')}`
  await payload.create({
    collection: 'events',
    draft: false,
    data: {
      title: item.title,
      slug,
      type: item.type,
      startDate: noon(item.start),
      ...(item.end ? { endDate: noon(item.end) } : {}),
      ...(item.time ? { timeLabel: item.time } : {}),
      description: richText(item.lines),
      _status: 'published',
    },
  })
  slugs.add(slug)
  added++
  console.log(`Added ${item.start}  ${item.title}`)
}
console.log(added === 0 ? 'Nothing to add.' : `Done: ${added} event(s) added. "14 Days of Glory" can be added in the admin once its dates are known.`)
process.exit(0)
