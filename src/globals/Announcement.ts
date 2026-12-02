import type { GlobalConfig } from 'payload'

import { isContentEditorOrUp } from '../access'
import { revalidateGlobal } from '../hooks/revalidate'

export const Announcement: GlobalConfig = {
  slug: 'announcement',
  label: 'Announcement Banner',
  admin: {
    group: 'Settings',
    description: 'A short notice across the top of every page of the website. Tick "Show the banner", write the message and save.',
  },
  hooks: {
    // The banner is on every page, so a change shows everywhere straight away.
    afterChange: [revalidateGlobal(['/'])],
  },
  access: {
    read: () => true,
    update: isContentEditorOrUp,
  },
  fields: [
    { name: 'show', type: 'checkbox', label: 'Show the banner', defaultValue: false },
    {
      name: 'message',
      type: 'text',
      maxLength: 200,
      admin: { description: 'One short sentence, for example: Throughout December we have one Sunday service only, at 10am.' },
      validate: (value: string | null | undefined, { siblingData }: { siblingData: unknown }) => {
        if ((siblingData as { show?: boolean })?.show && !value?.trim()) return 'Write the message, or untick "Show the banner".'
        if (value && value.length > 200) return 'Please keep the message under 200 characters.'
        return true
      },
    },
    {
      name: 'linkUrl',
      type: 'text',
      label: 'Link address (optional)',
      admin: { description: 'Where the link goes: a page on this site such as /programmes, or a full address starting https://' },
      validate: (value: string | null | undefined) =>
        !value || /^(\/(?!\/)|https:\/\/)\S*$/.test(value.trim()) || 'Start with / for a page on this site (such as /programmes), or with https:// for another site.',
    },
    {
      name: 'linkLabel',
      type: 'text',
      label: 'Link words (optional)',
      maxLength: 60,
      admin: { description: 'For example: See December events. If empty, the link says "Find out more".' },
    },
    {
      name: 'startDate',
      type: 'date',
      label: 'First day to show (optional)',
      admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'd MMMM yyyy' } },
    },
    {
      name: 'endDate',
      type: 'date',
      label: 'Last day to show (optional)',
      admin: {
        date: { pickerAppearance: 'dayOnly', displayFormat: 'd MMMM yyyy' },
        description: 'The banner disappears by itself after this day. Leave empty to keep it until you untick it.',
      },
    },
  ],
}
