// The actions of the list of undertakings as data. An action changes the
// undertakings through the handlers the page passes in, or shows a toast
// where the example has no place to go to.

import {toast} from '../../index'
import type {Action, RowActions} from '../../index'
import {AddIcon, Check, EditIcon, Star, StarOff} from '../../particles/icons'
import type {Undertaking} from './fields'

/** What the actions change; the page owns the undertakings. */
export interface UndertakingHandlers {
  update: (undertaking: Undertaking, patch: Partial<Undertaking>) => void
}

export const undertakingPageActions: Action[] = [
  {id: 'create', label: 'Neues Vorhaben', icon: AddIcon, shortcut: 'c', run: () => void toast('Hier öffnet das Formular für ein neues Vorhaben.')},
]

export function openUndertaking(undertaking: Undertaking): void {
  toast(`Hier öffnet das Vorhaben „${undertaking.title}".`)
}

/** The menu of a tile (R-12); a click on the tile opens the undertaking. */
export function undertakingRowActions(undertaking: Undertaking, handlers: UndertakingHandlers): RowActions {
  return {
    menu: [
      {id: 'edit', label: 'Bearbeiten', icon: EditIcon, run: () => openUndertaking(undertaking)},
      {
        id: 'focus',
        label: undertaking.focus ? 'Aus dem Fokus nehmen' : 'In den Fokus nehmen',
        icon: undertaking.focus ? StarOff : Star,
        run: () => handlers.update(undertaking, {focus: !undertaking.focus}),
      },
      {
        id: 'finish',
        label: 'Abschließen',
        icon: Check,
        hidden: undertaking.status === 'done',
        run: () => {
          handlers.update(undertaking, {status: 'done', progress: 1})
          toast.success(`„${undertaking.title}" ist abgeschlossen.`)
        },
      },
    ],
  }
}
