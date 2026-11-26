import type { Where } from 'payload'

// An event stays "upcoming" until it has finished, not just until it has
// started — a three-day conference that began yesterday is still on. Start and
// end dates are stored as dates, so an event that starts or ends today counts as
// upcoming all day (a one-day event is not "past" on the morning it happens).
function startOfToday(): string {
  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)
  return today.toISOString()
}

export function upcomingEventsWhere(): Where {
  const today = startOfToday()
  return { or: [{ startDate: { greater_than_equal: today } }, { endDate: { greater_than_equal: today } }] }
}

export function pastEventsWhere(): Where {
  const today = startOfToday()
  return {
    and: [
      { startDate: { less_than: today } },
      { or: [{ endDate: { exists: false } }, { endDate: { less_than: today } }] },
    ],
  }
}
