// Display options the examples add to the display menu. The choice is part of
// the collection's state and is saved with the view.

import type {DisplayOption} from '../index'

/** How durations are written. The key `duration` is the one tables, row lists and the footer read. */
export const DURATION_FORMAT: DisplayOption = {
  key: 'duration',
  label: 'Zeitformat',
  choices: [
    {value: 'hm', label: 'Stunden:Minuten'},
    {value: 'decimal', label: 'Dezimal'},
  ],
}
