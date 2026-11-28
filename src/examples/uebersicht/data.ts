// What the overview shows of an area beyond its tasks and undertakings: the
// items that came in and wait to be sorted, when its lists were last
// refreshed, and how its key figures stood a week ago and ran over the last
// days. Invented; the current figures are counted from the tasks.

import type {ContextId} from '../contexts'

/** The key figures of an area. */
export type FigureId = 'open' | 'overdue' | 'today' | 'done' | 'incoming'

export interface AreaFigures {
  /** Items that came in and nobody has sorted yet. */
  incoming: number
  /** How long ago the lists were refreshed, in words. */
  synced: string
  /** Each figure a week ago. */
  lastWeek: Record<FigureId, number>
  /** How each figure moved from day to day, oldest first; the overview ends the curve at today's value. */
  steps: Record<FigureId, number[]>
}

export const AREA_FIGURES: Record<ContextId, AreaFigures> = {
  clients: {
    incoming: 7,
    synced: 'vor 5 Minuten',
    lastWeek: {open: 14, overdue: 5, today: 2, done: 4, incoming: 9},
    steps: {open: [1, 0, 2, -1, 1, -2, -1], overdue: [0, 1, -1, 1, 0, -2, 1], today: [1, 0, -1, 2, -1, 1, -1], done: [0, 0, 1, 0, 1, 0, 1], incoming: [2, -1, 1, 0, -3, 1, -2]},
  },
  sales: {
    incoming: 3,
    synced: 'vor 20 Minuten',
    lastWeek: {open: 9, overdue: 1, today: 5, done: 1, incoming: 3},
    steps: {open: [0, 1, 1, 0, -1, 2, 0], overdue: [0, 0, 1, 0, 0, 1, -1], today: [0, 2, -1, 1, -2, 1, 0], done: [0, 1, 0, 0, 0, 1, 0], incoming: [1, 0, -1, 2, -1, 0, -1]},
  },
  office: {
    incoming: 5,
    synced: 'vor einer Stunde',
    lastWeek: {open: 12, overdue: 1, today: 3, done: 2, incoming: 2},
    steps: {open: [0, 1, 0, -1, 1, 0, 0], overdue: [1, 0, 0, 1, 0, 0, 0], today: [1, 1, -2, 0, 2, -1, 0], done: [1, 0, 0, 1, 0, 0, 0], incoming: [0, 1, 1, 0, 0, 1, 0]},
  },
  team: {
    incoming: 0,
    synced: 'gerade eben',
    lastWeek: {open: 10, overdue: 1, today: 2, done: 0, incoming: 2},
    steps: {open: [1, 0, -1, 0, 1, -1, -1], overdue: [0, 0, 0, 0, -1, 0, 0], today: [1, 0, 0, -1, 1, 0, -1], done: [0, 0, 0, 1, 0, 0, 0], incoming: [0, 0, 1, -1, -1, 0, -1]},
  },
}

/** A curve that ends at `now`: the steps taken backwards from today's value, never below zero. */
export function curve(now: number, steps: number[]): number[] {
  const points = [now]
  for (let index = steps.length - 1; index >= 0; index -= 1) points.unshift(Math.max(points[0]! - steps[index]!, 0))
  return points
}
