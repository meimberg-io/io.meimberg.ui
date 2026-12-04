import {describe, expect, it, vi} from 'vitest'
import {act, screen, waitFor, within} from '@testing-library/react'
import {renderWithUi} from '../testing'
import {deMessages} from '../i18n/de'
import {Dialog, DialogContent, DialogTitle} from '../ui/dialog'
import {FormDialog} from '../organisms/FormDialog'
import {Combobox, type ComboboxItem} from './Combobox'

const items: ComboboxItem[] = [
  {id: 'a', label: 'Alpha', sub: 'First letter'},
  {id: 'b', label: 'Bravo', disabled: true},
  {id: 'c', label: 'Charlie'},
  {id: 'd', label: 'Delta'},
]

function activeOption(owner: HTMLElement): HTMLElement | null {
  const id = owner.getAttribute('aria-activedescendant')
  return id ? document.getElementById(id) : null
}

describe('Combobox', () => {
  it('lets a custom selected value fill the trigger, so the chevron stands at the right edge', () => {
    renderWithUi(<Combobox items={items} value="a" onChange={() => {}} renderSelected={item => <span>{item.label}</span>} data-testid="picker" />)
    const trigger = screen.getByTestId('picker')
    const value = trigger.querySelector('[data-slot="combobox-value"]')
    expect(value).toHaveClass('flex-1')
    expect(value).toHaveTextContent('Alpha')
    expect(trigger.lastElementChild?.tagName.toLowerCase()).toBe('svg')
  })

  it('renders the trigger as a combobox with listbox popup and the default placeholder', () => {
    renderWithUi(<Combobox items={items} value={null} onChange={() => {}} data-testid="picker" />)
    const trigger = screen.getByTestId('picker')
    expect(trigger).toHaveAttribute('role', 'combobox')
    expect(trigger).toHaveAttribute('aria-haspopup', 'listbox')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(trigger).toHaveClass('field-shell')
    expect(trigger).toHaveTextContent('Select…')
  })

  it('names the popover and the listbox, and the listbox holds only options', async () => {
    const {user} = renderWithUi(<Combobox items={items} value={null} onChange={() => {}} />)
    await user.click(screen.getByRole('combobox'))
    expect(screen.getByRole('dialog', {name: 'Options'})).toBeInTheDocument()
    const listbox = screen.getByRole('listbox', {name: 'Options'})
    expect(Array.from(listbox.children).every(child => child.getAttribute('role') === 'option')).toBe(true)
  })

  it('names the popover from the German labels', async () => {
    const {user} = renderWithUi(<Combobox items={items} value={null} onChange={() => {}} />, {messages: deMessages})
    await user.click(screen.getByRole('combobox'))
    expect(screen.getByRole('dialog', {name: 'Optionen'})).toBeInTheDocument()
  })

  it('renders the selected item via renderSelected', () => {
    renderWithUi(
      <Combobox items={items} value="c" onChange={() => {}} renderSelected={item => <b>Picked {item.label}</b>} />,
    )
    expect(screen.getByRole('combobox')).toHaveTextContent('Picked Charlie')
  })

  it('opens with the listbox focused and navigates with arrows, Home/End, skipping disabled items', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Combobox items={items} value={null} onChange={onChange} />)
    const trigger = screen.getByRole('combobox')
    await user.click(trigger)

    const listbox = screen.getByRole('listbox')
    expect(listbox).toHaveFocus()
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(trigger).toHaveAttribute('aria-controls', listbox.id)
    expect(activeOption(listbox)).toHaveTextContent('Alpha')

    await user.keyboard('{ArrowDown}')
    expect(activeOption(listbox)).toHaveTextContent('Charlie')
    await user.keyboard('{ArrowUp}')
    expect(activeOption(listbox)).toHaveTextContent('Alpha')
    await user.keyboard('{ArrowUp}')
    expect(activeOption(listbox)).toHaveTextContent('Alpha')
    await user.keyboard('{End}')
    expect(activeOption(listbox)).toHaveTextContent('Delta')
    await user.keyboard('{ArrowDown}')
    expect(activeOption(listbox)).toHaveTextContent('Delta')
    await user.keyboard('{Home}')
    expect(activeOption(listbox)).toHaveTextContent('Alpha')

    await user.keyboard('{ArrowDown}{Enter}')
    expect(onChange).toHaveBeenCalledWith('c', items[2])
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('starts on the selected item and opens from the trigger with ArrowDown', async () => {
    const {user} = renderWithUi(<Combobox items={items} value="d" onChange={() => {}} />)
    screen.getByRole('combobox').focus()
    await user.keyboard('{ArrowDown}')
    const listbox = screen.getByRole('listbox')
    expect(activeOption(listbox)).toHaveTextContent('Delta')
    expect(screen.getByRole('option', {name: 'Delta'})).toHaveAttribute('aria-selected', 'true')
  })

  it('closes on Escape and Tab and returns focus to the trigger', async () => {
    const {user} = renderWithUi(<Combobox items={items} value={null} onChange={() => {}} />)
    const trigger = screen.getByRole('combobox')
    await user.click(trigger)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()

    await user.click(trigger)
    await user.keyboard('{Tab}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('ignores clicks on disabled items and selects enabled ones', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Combobox items={items} value={null} onChange={onChange} />)
    await user.click(screen.getByRole('combobox'))
    await user.click(screen.getByRole('option', {name: 'Bravo'}))
    expect(onChange).not.toHaveBeenCalled()
    await user.click(screen.getByRole('option', {name: /Alpha/}))
    expect(onChange).toHaveBeenCalledWith('a', items[0])
  })

  it('focuses the search input when searchable, filters and resets the query on close', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Combobox items={items} value={null} onChange={onChange} searchable />)
    await user.click(screen.getByRole('combobox'))
    const input = screen.getByPlaceholderText('Search…')
    expect(input).toHaveFocus()
    expect(input).toHaveAttribute('aria-autocomplete', 'list')
    expect(input).toHaveAttribute('aria-controls', screen.getByRole('listbox').id)

    await user.type(input, 'del')
    expect(screen.getAllByRole('option')).toHaveLength(1)
    expect(activeOption(input)).toHaveTextContent('Delta')

    await user.clear(input)
    await user.type(input, 'zzz')
    expect(screen.getByText('No results')).toBeInTheDocument()
    expect(input).not.toHaveAttribute('aria-activedescendant')

    await user.keyboard('{Escape}')
    await user.click(screen.getAllByRole('combobox')[0])
    expect(screen.getByPlaceholderText('Search…')).toHaveValue('')
    expect(screen.getAllByRole('option')).toHaveLength(items.length)
  })

  it('uses a custom filterItem', async () => {
    const {user} = renderWithUi(
      <Combobox items={items} value={null} onChange={() => {}} searchable filterItem={(item, q) => item.id === q} />,
    )
    await user.click(screen.getByRole('combobox'))
    await user.type(screen.getByPlaceholderText('Search…'), 'c')
    expect(screen.getAllByRole('option').map(o => o.textContent)).toEqual(['Charlie'])
  })

  it('generates unique listbox and option ids per instance', async () => {
    const {user} = renderWithUi(
      <>
        <Combobox items={items} value={null} onChange={() => {}} data-testid="one" />
        <Combobox items={items} value={null} onChange={() => {}} data-testid="two" />
      </>,
    )
    const one = screen.getByTestId('one').getAttribute('aria-controls')
    const two = screen.getByTestId('two').getAttribute('aria-controls')
    expect(one).toBeTruthy()
    expect(one).not.toEqual(two)

    await user.click(screen.getByTestId('one'))
    const firstOption = screen.getAllByRole('option')[0].id
    await user.keyboard('{Escape}')
    await user.click(screen.getByTestId('two'))
    expect(screen.getAllByRole('option')[0].id).not.toEqual(firstOption)
  })

  it('prefers props over labels and labels over defaults', async () => {
    const {user, rerender} = renderWithUi(
      <Combobox items={[]} value={null} onChange={() => {}} labels={{placeholder: 'Choose', noOptions: 'Nothing here'}} />,
    )
    expect(screen.getByRole('combobox')).toHaveTextContent('Choose')
    await user.click(screen.getByRole('combobox'))
    expect(screen.getByText('Nothing here')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    rerender(<Combobox items={[]} value={null} onChange={() => {}} placeholder="Pick one" labels={{placeholder: 'Choose'}} />)
    expect(screen.getByRole('combobox')).toHaveTextContent('Pick one')
  })

  it('renders German labels from the app-wide messages', async () => {
    const {user} = renderWithUi(<Combobox items={[]} value={null} onChange={() => {}} searchable />, {
      messages: deMessages,
    })
    expect(screen.getByRole('combobox')).toHaveTextContent('Wählen…')
    await user.click(screen.getByRole('combobox'))
    expect(screen.getByPlaceholderText('Suchen…')).toBeInTheDocument()
    expect(screen.getByText('Keine Optionen')).toBeInTheDocument()
  })

  it('works inside a Radix dialog', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(
      <Dialog open>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Edit</DialogTitle>
          <Combobox items={items} value={null} onChange={onChange} searchable />
        </DialogContent>
      </Dialog>,
    )
    await user.click(screen.getByRole('combobox'))
    expect(screen.getByPlaceholderText('Search…')).toHaveFocus()
    await user.click(screen.getByRole('option', {name: /Charlie/}))
    expect(onChange).toHaveBeenCalledWith('c', items[2])
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('stacks above FormDialog and keeps the dialog open on select and Escape', async () => {
    const onChange = vi.fn()
    const onOpenChange = vi.fn()
    const {user} = renderWithUi(
      <FormDialog open onOpenChange={onOpenChange} title="Create item">
        <Combobox items={items} value={null} onChange={onChange} data-testid="in-dialog" />
      </FormDialog>,
    )
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByTestId('in-dialog'))
    const content = document.querySelector('[data-slot="combobox-content"]')
    // Dialog-Overlay und -Content sitzen auf z-50.
    expect(content).toHaveClass('z-60')

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(onOpenChange).not.toHaveBeenCalled()

    await user.click(within(dialog).getByTestId('in-dialog'))
    await user.click(screen.getByRole('option', {name: 'Delta'}))
    expect(onChange).toHaveBeenCalledWith('d', items[3])
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })
})

interface Deferred {
  query: string
  signal: AbortSignal
  resolve: (items: ComboboxItem[]) => void
  reject: (error: Error) => void
}

/** A loader whose requests stay pending until the test settles them. */
function createDeferredLoader() {
  const calls: Deferred[] = []
  const loadItems = vi.fn((query: string, signal: AbortSignal) =>
    new Promise<ComboboxItem[]>((resolve, reject) => {
      calls.push({query, signal, resolve, reject})
    }),
  )
  return {calls, loadItems}
}

describe('Combobox with loadItems', () => {
  it('loads with an empty query when the popover opens and shows the loading row', async () => {
    const {calls, loadItems} = createDeferredLoader()
    const {user} = renderWithUi(<Combobox items={[]} value={null} onChange={() => {}} loadItems={loadItems} />)
    await user.click(screen.getByRole('combobox'))
    expect(loadItems).toHaveBeenCalledTimes(1)
    expect(calls[0].query).toBe('')
    expect(screen.getByRole('status')).toHaveTextContent('Loading…')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()

    await act(async () => calls[0].resolve([items[0], items[2]]))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.getAllByRole('option').map(o => o.textContent)).toEqual(['AlphaFirst letter', 'Charlie'])
  })

  it('shows the initial items while the first request is pending', async () => {
    const {loadItems} = createDeferredLoader()
    const {user} = renderWithUi(<Combobox items={items} value={null} onChange={() => {}} loadItems={loadItems} />)
    await user.click(screen.getByRole('combobox'))
    expect(screen.getAllByRole('option')).toHaveLength(4)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('debounces query changes', async () => {
    const {calls, loadItems} = createDeferredLoader()
    const {user} = renderWithUi(
      <Combobox items={[]} value={null} onChange={() => {}} loadItems={loadItems} loadDelay={60} />,
    )
    await user.click(screen.getByRole('combobox'))
    await user.keyboard('abc')
    expect(loadItems).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(loadItems).toHaveBeenCalledTimes(2))
    expect(calls.map(c => c.query)).toEqual(['', 'abc'])
  })

  it('aborts the previous request when the query changes', async () => {
    const {calls, loadItems} = createDeferredLoader()
    const {user} = renderWithUi(
      <Combobox items={[]} value={null} onChange={() => {}} loadItems={loadItems} loadDelay={20} />,
    )
    await user.click(screen.getByRole('combobox'))
    expect(calls[0].signal.aborted).toBe(false)
    await user.keyboard('a')
    expect(calls[0].signal.aborted).toBe(true)
    await waitFor(() => expect(loadItems).toHaveBeenCalledTimes(2))
    expect(calls[1].signal.aborted).toBe(false)
  })

  it('ignores a stale response', async () => {
    const {calls, loadItems} = createDeferredLoader()
    const {user} = renderWithUi(
      <Combobox items={[]} value={null} onChange={() => {}} loadItems={loadItems} loadDelay={20} />,
    )
    await user.click(screen.getByRole('combobox'))
    await user.keyboard('c')
    await waitFor(() => expect(loadItems).toHaveBeenCalledTimes(2))
    await act(async () => calls[1].resolve([items[2]]))
    await act(async () => calls[0].resolve([items[0], items[3]]))
    expect(screen.getAllByRole('option').map(o => o.textContent)).toEqual(['Charlie'])
  })

  describe('keyboard selection', () => {
    const people: ComboboxItem[] = [
      {id: 'a', label: 'Aaron'},
      {id: 's', label: 'Schmidt'},
    ]

    it('selects nothing with Enter while a newer query is still debouncing', async () => {
      const onChange = vi.fn()
      const {calls, loadItems} = createDeferredLoader()
      const {user} = renderWithUi(
        <Combobox items={[]} value={null} onChange={onChange} loadItems={loadItems} loadDelay={60} />,
      )
      await user.click(screen.getByRole('combobox'))
      await act(async () => calls[0].resolve(people))
      const input = screen.getByPlaceholderText('Search…')
      expect(activeOption(input)).toHaveTextContent('Aaron')

      await user.keyboard('Schmidt{Enter}')
      expect(onChange).not.toHaveBeenCalled()
      expect(screen.getByRole('listbox')).toBeInTheDocument()
      expect(activeOption(input)).toBeNull()

      await waitFor(() => expect(loadItems).toHaveBeenCalledTimes(2))
      expect(calls[1].query).toBe('Schmidt')
      await user.keyboard('{Enter}')
      expect(onChange).not.toHaveBeenCalled()

      await act(async () => calls[1].resolve([people[1]]))
      expect(activeOption(input)).toHaveTextContent('Schmidt')
      await user.keyboard('{Enter}')
      expect(onChange).toHaveBeenCalledExactlyOnceWith('s', people[1])
    })

    it('selects nothing with Enter while the first request is pending, although initial items are shown', async () => {
      const onChange = vi.fn()
      const {loadItems} = createDeferredLoader()
      const {user} = renderWithUi(<Combobox items={people} value={null} onChange={onChange} loadItems={loadItems} />)
      await user.click(screen.getByRole('combobox'))
      await user.keyboard('{ArrowDown}{Enter}')
      expect(onChange).not.toHaveBeenCalled()
    })

    it('selects nothing with Enter or the arrow keys after a rejected request', async () => {
      const onChange = vi.fn()
      const {calls, loadItems} = createDeferredLoader()
      const {user} = renderWithUi(
        <Combobox items={[]} value={null} onChange={onChange} loadItems={loadItems} loadDelay={20} />,
      )
      await user.click(screen.getByRole('combobox'))
      await act(async () => calls[0].resolve(people))
      await user.keyboard('x')
      await waitFor(() => expect(loadItems).toHaveBeenCalledTimes(2))
      await act(async () => calls[1].reject(new Error('offline')))
      expect(screen.getByRole('alert')).toBeInTheDocument()

      await user.keyboard('{ArrowDown}{Home}{Enter}')
      expect(onChange).not.toHaveBeenCalled()
      expect(screen.getByRole('alert')).toBeInTheDocument()
    })

    it('selects with Enter again after a retry succeeded', async () => {
      const onChange = vi.fn()
      const {calls, loadItems} = createDeferredLoader()
      const {user} = renderWithUi(<Combobox items={[]} value={null} onChange={onChange} loadItems={loadItems} />)
      await user.click(screen.getByRole('combobox'))
      await act(async () => calls[0].reject(new Error('offline')))
      await user.click(screen.getByRole('button', {name: 'Retry'}))
      await act(async () => calls[1].resolve(people))
      await user.keyboard('{Enter}')
      expect(onChange).toHaveBeenCalledExactlyOnceWith('a', people[0])
    })
  })

  it('shows the empty label', async () => {
    const {calls, loadItems} = createDeferredLoader()
    const {user} = renderWithUi(<Combobox items={[]} value={null} onChange={() => {}} loadItems={loadItems} />)
    await user.click(screen.getByRole('combobox'))
    await act(async () => calls[0].resolve([]))
    expect(screen.getByText('No options')).toBeInTheDocument()
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('shows the error label and retries the last query', async () => {
    const {calls, loadItems} = createDeferredLoader()
    const {user} = renderWithUi(
      <Combobox items={[]} value={null} onChange={() => {}} loadItems={loadItems} loadDelay={20} />,
    )
    await user.click(screen.getByRole('combobox'))
    await user.keyboard('x')
    await waitFor(() => expect(loadItems).toHaveBeenCalledTimes(2))
    await act(async () => calls[1].reject(new Error('offline')))
    expect(screen.getByRole('alert')).toHaveTextContent('Could not load the list')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', {name: 'Retry'}))
    expect(loadItems).toHaveBeenCalledTimes(3)
    expect(calls[2].query).toBe('x')
    await act(async () => calls[2].resolve([items[3]]))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('option', {name: 'Delta'})).toBeInTheDocument()
  })

  it('selects a loaded item and closes', async () => {
    const onChange = vi.fn()
    const {calls, loadItems} = createDeferredLoader()
    const {user} = renderWithUi(<Combobox items={[]} value={null} onChange={onChange} loadItems={loadItems} />)
    await user.click(screen.getByRole('combobox'))
    await act(async () => calls[0].resolve([items[2], items[3]]))
    await user.click(screen.getByRole('option', {name: 'Delta'}))
    expect(onChange).toHaveBeenCalledWith('d', items[3])
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('shows the narrowing hint when the list has exactly pageSize items', async () => {
    const {calls, loadItems} = createDeferredLoader()
    const {user} = renderWithUi(
      <Combobox items={[]} value={null} onChange={() => {}} loadItems={loadItems} pageSize={2} />,
    )
    await user.click(screen.getByRole('combobox'))
    await act(async () => calls[0].resolve([items[0], items[2]]))
    expect(screen.getByText('Type to narrow the results')).toBeInTheDocument()
  })

  it('omits the narrowing hint below pageSize', async () => {
    const {calls, loadItems} = createDeferredLoader()
    const {user} = renderWithUi(
      <Combobox items={[]} value={null} onChange={() => {}} loadItems={loadItems} pageSize={3} />,
    )
    await user.click(screen.getByRole('combobox'))
    await act(async () => calls[0].resolve([items[0], items[2]]))
    expect(screen.queryByText('Type to narrow the results')).not.toBeInTheDocument()
  })

  it('shows selectedItem in the trigger although it is not in items', () => {
    renderWithUi(
      <Combobox
        items={[]}
        value="z"
        onChange={() => {}}
        loadItems={async () => []}
        selectedItem={{id: 'z', label: 'Zulu'}}
      />,
    )
    expect(screen.getByRole('combobox')).toHaveTextContent('Zulu')
  })
})

describe('Combobox as a chip', () => {
  it('takes the form of the chips of a record’s head row at `sm`, with its clear control inside', async () => {
    const onClear = vi.fn()
    const {user} = renderWithUi(<Combobox items={items} value="a" onChange={() => {}} aria-label="Owner" size="sm" onClear={onClear} />)
    const trigger = screen.getByRole('combobox', {name: 'Owner'})
    expect(trigger).toHaveClass('h-6.5', 'rounded-control', 'caption', 'pr-6')
    expect(trigger).not.toHaveClass('field-shell')
    await user.click(screen.getByRole('button', {name: 'Clear'}))
    expect(onClear).toHaveBeenCalledTimes(1)
  })
})

describe('Combobox with groups', () => {
  const groups = [
    {id: 'cluster', label: 'Clusters'},
    {id: 'mission', label: 'Missions'},
  ]
  const grouped: ComboboxItem[] = [
    {id: 'm1', label: 'Launch the shop', group: 'mission'},
    {id: 'c1', label: 'Valves', group: 'cluster', sub: 'Plant North'},
    {id: 'x', label: 'Inbox'},
    {id: 'c2', label: 'Gaskets', group: 'cluster'},
  ]

  it('lists the items under the heads of their groups, the items of no group first', async () => {
    const {user} = renderWithUi(<Combobox items={grouped} groups={groups} value={null} onChange={() => {}} aria-label="Target" />)
    await user.click(screen.getByRole('combobox', {name: 'Target'}))
    const listbox = screen.getByRole('listbox')
    expect(within(listbox).getAllByRole('option').map(option => option.textContent)).toEqual(['Inbox', 'ValvesPlant North', 'Gaskets', 'Launch the shop'])
    const clusters = within(listbox).getByRole('group', {name: 'Clusters'})
    expect(within(clusters).getAllByRole('option')).toHaveLength(2)
    expect(within(listbox).getByRole('group', {name: 'Missions'})).toBeInTheDocument()
  })

  it('runs the arrow keys across the groups and chooses with Enter', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Combobox items={grouped} groups={groups} value={null} onChange={onChange} aria-label="Target" searchable />)
    await user.click(screen.getByRole('combobox', {name: 'Target'}))
    const search = screen.getByPlaceholderText('Search…')
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}')
    expect(activeOption(search)).toHaveTextContent('Launch the shop')
    await user.keyboard('{Enter}')
    expect(onChange).toHaveBeenCalledWith('m1', expect.objectContaining({id: 'm1'}))
  })

  it('hides a group without a hit while searching', async () => {
    const {user} = renderWithUi(<Combobox items={grouped} groups={groups} value={null} onChange={() => {}} aria-label="Target" searchable />)
    await user.click(screen.getByRole('combobox', {name: 'Target'}))
    await user.type(screen.getByPlaceholderText('Search…'), 'north')
    const listbox = screen.getByRole('listbox')
    expect(within(listbox).queryByRole('group', {name: 'Missions'})).not.toBeInTheDocument()
    expect(within(listbox).getAllByRole('option').map(option => option.textContent)).toEqual(['ValvesPlant North'])
    expect(activeOption(screen.getByPlaceholderText('Search…'))).toHaveTextContent('Valves')
  })
})
