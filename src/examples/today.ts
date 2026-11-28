// The day every example counts as today: Wednesday, 20 May 2026. Data, views
// and derived fields refer to it, so an example shows the same on any day.

import {addDays, format} from 'date-fns'

export const TODAY = new Date(2026, 4, 20)

/** The ISO date `offset` days from `TODAY`. */
export function dayFromToday(offset: number): string {
  return format(addDays(TODAY, offset), 'yyyy-MM-dd')
}

export const TODAY_ISO = dayFromToday(0)
