import {describe, expect, it, vi} from 'vitest'
import {act, screen, waitFor, within} from '@testing-library/react'
import {mockLayout, renderZone} from '../internal/collection/test-harness'
import type {Action} from '../lib/actions'
import {BulkActionBar} from './BulkActionBar'
import {serviceRequests, type ServiceRequest} from './collection-story-data'

const SELECTION = ['SR-2002', 'SR-2005', 'SR-2009']

function setup(options: Parameters<typeof renderZone>[1] = {}) {
  const runs = {assign: vi.fn(), archive: vi.fn(), remove: vi.fn()}
  const actions = vi.fn((rows: ServiceRequest[]): Action[] => [
    {id: 'assign', label: `Assign ${rows.length}`, run: runs.assign},
    {id: 'archive', label: 'Archive', run: runs.archive},
    {id: 'skipped', label: 'Skipped', hidden: true},
    {id: 'delete', label: 'Delete', tone: 'destructive', run: runs.remove},
  ])
  return {actions, runs, ...renderZone(<BulkActionBar<ServiceRequest> actions={actions} />, options)}
}

const bar = () => screen.queryByRole('group', {name: 'Bulk actions'})

describe('BulkActionBar', () => {
  it('does not appear without a selection', () => {
    const {actions} = setup()
    expect(bar()).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    expect(actions).not.toHaveBeenCalled()
  })

  it('appears with the count and the actions for the selected rows', async () => {
    const {actions} = setup({initialSelection: SELECTION})
    await waitFor(() => expect(bar()).toBeInTheDocument())
    expect(within(bar()!).getByText('3 selected')).toBeInTheDocument()
    expect(actions).toHaveBeenLastCalledWith(serviceRequests.filter(row => SELECTION.includes(row.id)))
    expect(within(bar()!).getAllByRole('button').map(button => button.textContent)).toEqual(['Assign 3', 'Archive', 'Delete', 'Clear selection'])
  })

  it('announces the count politely', async () => {
    const {collection} = setup()
    const status = screen.getByRole('status')
    expect(status).toHaveAttribute('aria-live', 'polite')
    collection().setSelection(['SR-2002'])
    await waitFor(() => expect(status).toHaveTextContent('1 selected'))
    collection().setSelection(['SR-2002', 'SR-2003'])
    await waitFor(() => expect(status).toHaveTextContent('2 selected'))
  })

  it('runs an action and clears the selection', async () => {
    const {user, runs, collection} = setup({initialSelection: SELECTION})
    await user.click(await screen.findByRole('button', {name: 'Archive'}))
    expect(runs.archive).toHaveBeenCalledTimes(1)
    expect(collection().selection).toEqual(SELECTION)

    await user.click(screen.getByRole('button', {name: 'Clear selection'}))
    expect(collection().selection).toEqual([])
    expect(bar()).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('counts the selection and hands over the loaded rows in server mode', async () => {
    const {actions} = setup({mode: 'server', rows: serviceRequests.slice(0, 5), total: 60, initialSelection: ['SR-2002', 'SR-2040']})
    await waitFor(() => expect(bar()).toBeInTheDocument())
    expect(within(bar()!).getByText('2 selected')).toBeInTheDocument()
    expect(actions).toHaveBeenLastCalledWith([serviceRequests[1]])
  })

  it('moves the actions that do not fit into a menu and keeps "Clear selection"', async () => {
    // 60 for the menu and 100 per action in 200: one action fits.
    const restore = mockLayout({containerWidth: 200, itemWidth: 100})
    try {
      const {user, runs} = setup({initialSelection: SELECTION})
      await waitFor(() => expect(bar()).toBeInTheDocument())
      expect(within(bar()!).getAllByRole('button').map(button => button.textContent || button.getAttribute('aria-label'))).toEqual([
        'Assign 3', 'More actions', 'Clear selection',
      ])
      await user.click(screen.getByRole('button', {name: 'More actions'}))
      const items = await screen.findAllByRole('menuitem')
      expect(items.map(item => item.textContent)).toEqual(['Archive', 'Delete'])
      await user.click(items[1])
      expect(runs.remove).toHaveBeenCalledTimes(1)
    } finally {
      restore()
    }
  })

  it('takes the German labels from the language package', async () => {
    setup({german: true, initialSelection: SELECTION})
    const group = await screen.findByRole('group', {name: 'Sammelaktionen'})
    expect(within(group).getByText('3 ausgewählt')).toBeInTheDocument()
    expect(within(group).getByRole('button', {name: 'Auswahl aufheben'})).toBeInTheDocument()
  })

  it('follows the density of the state: the compact bar is lower and its buttons one step smaller', async () => {
    const {collection} = setup({initialSelection: SELECTION})
    await waitFor(() => expect(bar()).toBeInTheDocument())
    expect(bar()).toHaveAttribute('data-density', 'comfortable')
    expect(bar()).toHaveClass('py-2')
    expect(within(bar()!).getByRole('button', {name: 'Clear selection'})).toHaveClass('h-8')
    act(() => collection().setDensity('compact'))
    expect(bar()).toHaveAttribute('data-density', 'compact')
    expect(bar()).toHaveClass('py-1.5')
    expect(within(bar()!).getByRole('button', {name: 'Clear selection'})).toHaveClass('h-6.5')
    expect(within(bar()!).getByRole('button', {name: 'Archive'})).toHaveClass('h-6.5')
  })
})
