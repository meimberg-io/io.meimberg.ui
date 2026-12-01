'use client'

// The keyboard of a list page (ST-01, ST-02), registered as one scope of the
// page: the fixed keys of the page type and the actions of the list, the
// selection and the entry under the focus or open in the detail, for their
// shortcuts and for the command palette. It renders nothing.
//
// J and K move the focus to the next and previous entry as the arrow keys of
// the content do, X selects it as Space does; both go to the entry's own key
// handling, so table, row list and tiles behave the same. Without the focus in
// the content, J or K focus the content's active entry first. With an entry
// open in the detail, J and K open the next and previous one instead, X
// selects the open entry, and Escape closes it.

import {useMemo, type RefObject} from 'react'
import {useActionConfirmHost} from '../../hooks/action-confirm-context'
import {useActionInputHost} from '../../hooks/action-input-context'
import {useCollectionContext} from '../../hooks/collection-context'
import {useListPageDetail} from '../../hooks/list-detail-context'
import {useListPageContext} from '../../hooks/list-page-context'
import {actionScopeContent, useShortcutScope, type ActionShortcutSource, type Shortcut} from '../../hooks/use-shortcuts'
import {useLabels} from '../../i18n/context'
import type {Action} from '../../lib/actions'
import {fillLabel} from '../collection/labels'
import {DEFAULT_SHORTCUT_LABELS} from '../keyboard/labels'

const ROW = '[data-key^="row:"]'

/** The active entry of the content, the one Tab reaches: the entry itself, or the cell of an editable table; else the first entry. */
const ACTIVE_ITEM = '[data-key][tabindex="0"], [data-key] [tabindex="0"]'

function press(element: HTMLElement, key: string): void {
  element.dispatchEvent(new KeyboardEvent('keydown', {key, bubbles: true, cancelable: true}))
}

export interface ListKeyboardProps {
  /** The content area of the list; the scope belongs to the page around it, with header, list and detail. */
  content: RefObject<HTMLElement | null>
  toolbarActions: Action[] | undefined
  /** Whether the toolbar shows a search; without one `/` is no key of the page. */
  search: boolean
}

export function ListKeyboard<Row>({content, toolbarActions, search}: ListKeyboardProps) {
  // Read when a key arrives: the content mounts after this component.
  const page = useMemo<RefObject<HTMLElement | null>>(() => ({get current() {
    return content.current?.closest<HTMLElement>('[data-slot="page"]') ?? null
  }}), [content])
  const collection = useCollectionContext<Row>()
  const list = useListPageContext<Row>()
  const detail = useListPageDetail()
  const host = useActionInputHost()
  const confirmHost = useActionConfirmHost()
  const keys = useLabels('shortcuts', DEFAULT_SHORTCUT_LABELS)

  useShortcutScope(
    () => {
      const area = content.current
      const listElement = area?.closest<HTMLElement>('[data-slot="list-page"]') ?? null
      const focus = document.activeElement
      const active = area !== null && focus instanceof HTMLElement && area.contains(focus) ? focus : null
      const focusedRow = active?.closest<HTMLElement>(ROW) ?? null
      const openId = detail?.openRowId ?? null
      const entryId = focusedRow?.dataset.key?.slice('row:'.length) ?? openId
      const entry = entryId === null ? undefined : collection.allRows.find(row => collection.getRowId(row) === entryId)
      const entryElement = focusedRow ?? (entryId === null ? null : (Array.from(area?.querySelectorAll<HTMLElement>(ROW) ?? []).find(element => element.dataset.key === `row:${entryId}`) ?? null))

      const rowActions = entry !== undefined ? list.rowActions?.(entry) : undefined
      const sources: ActionShortcutSource[] = []
      if (rowActions !== undefined) {
        const actions = [...(rowActions.primary === undefined ? [] : [rowActions.primary]), ...(rowActions.menu ?? [])]
        sources.push({id: 'entry', label: keys.entry, actions, root: () => entryElement})
      }
      const selected = collection.selectedRows
      if (list.bulkActions !== undefined && selected.length > 0) {
        sources.push({
          id: 'selection',
          label: fillLabel(keys.selection, {count: selected.length}),
          actions: list.bulkActions(selected),
          root: () => listElement?.querySelector('[data-slot="bulk-action-bar"]') ?? null,
        })
      }
      sources.push({id: 'list', label: keys.listActions, actions: toolbarActions, root: () => listElement?.querySelector('[data-slot="toolbar"]') ?? null})
      const actions = actionScopeContent(sources, host, confirmHost)

      // The wide toolbar opens its search with the magnifier, which puts the focus in the field as it opens.
      const focusSearch = () => {
        const input = listElement?.querySelector<HTMLInputElement>('[data-slot="toolbar"] [data-slot="search"] input')
        if (input != null) {
          input.focus()
          input.select()
          return
        }
        const toggle = listElement?.querySelector<HTMLElement>('[data-slot="toolbar"] [data-slot="search-toggle"]')
        if (toggle == null) return false
        toggle.click()
      }
      const addFilter = () => {
        const trigger = listElement?.querySelector<HTMLElement>('[data-slot="toolbar"] button[data-slot="filter-menu"], [data-slot="toolbar"] button[data-slot="filter-and-display"]')
        if (trigger == null) return false
        trigger.click()
      }
      const move = (direction: 1 | -1) => {
        if (openId !== null && detail !== null) return detail.step(direction)
        if (active !== null && active.closest('[data-key]') !== null) {
          // Tiles and flow move to the next entry sideways; their arrow down goes to the entry below.
          const layout = active.closest<HTMLElement>('[data-list-layout]')?.dataset.listLayout
          const forward = layout !== undefined && layout !== 'rows' ? 'ArrowRight' : 'ArrowDown'
          const back = forward === 'ArrowRight' ? 'ArrowLeft' : 'ArrowUp'
          press(active, direction === 1 ? forward : back)
          return
        }
        const item = area?.querySelector<HTMLElement>(ACTIVE_ITEM) ?? area?.querySelector<HTMLElement>(ROW)
        if (item == null) return false
        item.focus()
      }
      const select = () => {
        if (focusedRow !== null) {
          press(focusedRow, ' ')
          return
        }
        if (openId === null) return false
        collection.setSelection(current => (current.includes(openId) ? current.filter(id => id !== openId) : [...current, openId]))
      }

      const opens = list.onRowOpen !== undefined || list.rowHref !== undefined
      const fixed: Shortcut[] = [
        ...(search ? [{id: 'search', shortcut: '/', label: keys.search, run: focusSearch}] : []),
        {id: 'filter', shortcut: 'f', label: keys.filter, run: addFilter},
        {id: 'next', shortcut: 'j', label: keys.nextRow, repeat: true, run: () => move(1)},
        {id: 'previous', shortcut: 'k', label: keys.previousRow, repeat: true, run: () => move(-1)},
        ...(list.bulkActions === undefined ? [] : [{id: 'select', shortcut: 'x', label: keys.selectRow, run: select}]),
        // Enter and Cmd+Enter belong to the focused entry; the content handles them.
        ...(opens ? [{id: 'open', shortcut: 'enter', label: keys.openRow}] : []),
        ...(detail?.opensFully === true ? [{id: 'open-fully', shortcut: 'mod+enter', label: keys.openFully}] : []),
        ...(detail === null ? [] : [{id: 'close', shortcut: 'escape', label: keys.closeDetail, run: () => detail.closeOpen()}]),
      ]
      return {shortcuts: [...fixed, ...actions.shortcuts], commands: actions.commands}
    },
    {ref: page},
  )
  return null
}
