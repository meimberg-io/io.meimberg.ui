import {useState} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {act, screen, waitFor, within} from '@testing-library/react'
import {renderWithUi} from '../testing'
import {multiSelect as multiSelectDe} from '../i18n/de/multiSelect'
import {MultiSelect} from './MultiSelect'
import type {ComboboxItem} from './Combobox'
import {FormField} from '../molecules/FormField'

const items: ComboboxItem[] = [
  {id: 'a', label: 'Alpha', sub: 'First letter'},
  {id: 'b', label: 'Bravo', disabled: true},
  {id: 'c', label: 'Charlie'},
  {id: 'd', label: 'Delta'},
  {id: 'e', label: 'Echo'},
]

/** Controlled wrapper so the value follows the component's changes. */
function Controlled({initial = [], onChange, ...props}: Partial<React.ComponentProps<typeof MultiSelect>> & {initial?: string[]}) {
  const [value, setValue] = useState<string[]>(initial)
  return (
    <MultiSelect
      items={items}
      aria-label="Letters"
      {...props}
      value={value}
      onChange={next => {
        setValue(next)
        onChange?.(next)
      }}
    />
  )
}

function activeOption(owner: HTMLElement): HTMLElement | null {
  const id = owner.getAttribute('aria-activedescendant')
  return id ? document.getElementById(id) : null
}

describe('MultiSelect', () => {
  it('renders the trigger as a combobox with the placeholder', () => {
    renderWithUi(<Controlled />)
    const trigger = screen.getByRole('combobox', {name: 'Letters'})
    expect(trigger).toHaveAttribute('aria-haspopup', 'listbox')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(trigger).toHaveClass('field-shell')
    expect(trigger).toHaveTextContent('Select…')
    expect(screen.queryByRole('button', {name: 'Clear all'})).not.toBeInTheDocument()
  })

  it('opens a multiselectable listbox with the search field focused', async () => {
    const {user} = renderWithUi(<Controlled />)
    await user.click(screen.getByRole('combobox', {name: 'Letters'}))
    const listbox = screen.getByRole('listbox')
    expect(listbox).toHaveAttribute('aria-multiselectable', 'true')
    expect(screen.getByPlaceholderText('Search…')).toHaveFocus()
    expect(screen.getAllByRole('option')).toHaveLength(5)
  })

  it('toggles items and keeps the popover open', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled onChange={onChange} />)
    await user.click(screen.getByRole('combobox', {name: 'Letters'}))
    await user.click(screen.getByRole('option', {name: /Alpha/}))
    await user.click(screen.getByRole('option', {name: 'Delta'}))
    expect(onChange).toHaveBeenLastCalledWith(['a', 'd'])
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    expect(screen.getByRole('option', {name: 'Delta'})).toHaveAttribute('aria-selected', 'true')

    await user.click(screen.getByRole('option', {name: /Alpha/}))
    expect(onChange).toHaveBeenLastCalledWith(['d'])
    expect(screen.getByRole('option', {name: /Alpha/})).toHaveAttribute('aria-selected', 'false')
  })

  it('does not toggle disabled items', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled onChange={onChange} />)
    await user.click(screen.getByRole('combobox', {name: 'Letters'}))
    await user.click(screen.getByRole('option', {name: 'Bravo'}))
    expect(onChange).not.toHaveBeenCalled()
  })

  it('lists the selected items first when the popover opens', async () => {
    const {user} = renderWithUi(<Controlled initial={['d', 'a']} />)
    await user.click(screen.getByRole('combobox', {name: 'Letters'}))
    expect(screen.getAllByRole('option').map(o => o.textContent)).toEqual([
      'AlphaFirst letter', 'Delta', 'Bravo', 'Charlie', 'Echo',
    ])
    // Toggling does not reorder while open.
    await user.click(screen.getByRole('option', {name: 'Delta'}))
    expect(screen.getAllByRole('option')[1]).toHaveTextContent('Delta')
  })

  it('filters with the search field and shows the empty label', async () => {
    const {user} = renderWithUi(<Controlled />)
    await user.click(screen.getByRole('combobox', {name: 'Letters'}))
    await user.keyboard('ch')
    expect(screen.getAllByRole('option').map(o => o.textContent)).toEqual(['Charlie', 'Echo'])
    await user.keyboard('x')
    expect(screen.getByText('No results')).toBeInTheDocument()
  })

  it('navigates with arrows skipping disabled items and toggles with Enter and Space', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled onChange={onChange} />)
    await user.click(screen.getByRole('combobox', {name: 'Letters'}))
    const input = screen.getByPlaceholderText('Search…')
    expect(activeOption(input)).toHaveTextContent('Alpha')
    await user.keyboard('{ArrowDown}')
    expect(activeOption(input)).toHaveTextContent('Charlie')
    await user.keyboard('{Enter}')
    expect(onChange).toHaveBeenLastCalledWith(['c'])
    await user.keyboard('{ArrowDown} ')
    expect(onChange).toHaveBeenLastCalledWith(['c', 'd'])
    await user.keyboard('{ArrowUp}{ArrowUp}{ArrowUp}')
    expect(activeOption(input)).toHaveTextContent('Alpha')
    await user.keyboard('{End}')
    expect(activeOption(input)).toHaveTextContent('Echo')
    expect(screen.getByRole('listbox')).toBeInTheDocument()
  })

  it('types a space into a non-empty query instead of toggling', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled onChange={onChange} />)
    await user.click(screen.getByRole('combobox', {name: 'Letters'}))
    await user.keyboard('a b')
    expect(screen.getByPlaceholderText('Search…')).toHaveValue('a b')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('removes the last value with Backspace in an empty search only', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled initial={['a', 'c']} onChange={onChange} />)
    await user.click(screen.getByRole('combobox', {name: 'Letters'}))
    await user.keyboard('z{Backspace}')
    expect(onChange).not.toHaveBeenCalled()
    await user.keyboard('{Backspace}')
    expect(onChange).toHaveBeenLastCalledWith(['a', 'c'].slice(0, 1))
  })

  it('closes on Escape and returns focus to the trigger', async () => {
    const {user} = renderWithUi(<Controlled />)
    const trigger = screen.getByRole('combobox', {name: 'Letters'})
    await user.click(trigger)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('opens from the trigger with ArrowDown', async () => {
    const {user} = renderWithUi(<Controlled />)
    screen.getByRole('combobox', {name: 'Letters'}).focus()
    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('listbox')).toBeInTheDocument()
  })

  it('shows the selected labels as chips and removes one by its chip', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled initial={['a', 'c']} onChange={onChange} />)
    const trigger = screen.getByRole('combobox', {name: 'Letters'})
    expect(trigger).toHaveTextContent('Alpha')
    expect(trigger).toHaveTextContent('Charlie')
    await user.click(within(trigger).getByRole('button', {name: 'Remove Alpha'}))
    expect(onChange).toHaveBeenLastCalledWith(['c'])
    expect(trigger).not.toHaveTextContent('Alpha')
    // The chip button does not open the popover.
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('clears all values', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled initial={['a', 'c']} onChange={onChange} />)
    await user.click(screen.getByRole('button', {name: 'Clear all'}))
    expect(onChange).toHaveBeenLastCalledWith([])
    expect(screen.getByRole('combobox', {name: 'Letters'})).toHaveTextContent('Select…')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('shows "+N" beyond maxVisible', () => {
    renderWithUi(<Controlled initial={['a', 'c', 'd', 'e']} />)
    const trigger = screen.getByRole('combobox', {name: 'Letters'})
    expect(within(trigger).getAllByRole('button', {name: /^Remove/})).toHaveLength(3)
    expect(trigger).toHaveTextContent('+1')
    expect(trigger).not.toHaveTextContent('Echo')
  })

  it('honours maxVisible', () => {
    renderWithUi(<Controlled initial={['a', 'c', 'd']} maxVisible={1} />)
    expect(screen.getByRole('combobox', {name: 'Letters'})).toHaveTextContent('+2')
  })

  it('does not open, show buttons or accept input when disabled', async () => {
    const {user} = renderWithUi(<Controlled initial={['a']} disabled />)
    const trigger = screen.getByRole('combobox', {name: 'Letters'})
    expect(trigger).toHaveAttribute('aria-disabled', 'true')
    await user.click(trigger)
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', {name: 'Clear all'})).not.toBeInTheDocument()
  })

  it('shows the empty label outside the listbox', async () => {
    const {user} = renderWithUi(<Controlled items={[]} />)
    await user.click(screen.getByRole('combobox', {name: 'Letters'}))
    expect(screen.getByText('No options')).toBeInTheDocument()
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('renders German labels from the message pack', () => {
    renderWithUi(<Controlled initial={['a']} />, {messages: {multiSelect: multiSelectDe}})
    expect(screen.getByRole('button', {name: 'Auswahl aufheben'})).toBeInTheDocument()
    expect(screen.getByRole('button', {name: 'Entfernen: Alpha'})).toBeInTheDocument()
  })

  it('names the popover from the German labels', async () => {
    const {user} = renderWithUi(<Controlled />, {messages: {multiSelect: multiSelectDe}})
    await user.click(screen.getByRole('combobox', {name: 'Letters'}))
    expect(screen.getByRole('dialog', {name: 'Optionen'})).toBeInTheDocument()
    expect(screen.getByRole('listbox', {name: 'Optionen'})).toBeInTheDocument()
  })

  it('is named by the label of the surrounding FormField, which focuses it on click', async () => {
    const {user} = renderWithUi(
      <FormField label="Letters field">
        <Controlled aria-label={undefined} />
      </FormField>,
    )
    const trigger = screen.getByRole('combobox', {name: 'Letters field'})
    await user.click(screen.getByText('Letters field'))
    expect(trigger).toHaveFocus()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })

  it('keeps its own aria-label inside a FormField', () => {
    renderWithUi(
      <FormField label="Letters field">
        <Controlled aria-label="Own name" />
      </FormField>,
    )
    expect(screen.getByRole('combobox', {name: 'Own name'})).toBeInTheDocument()
  })

  it('renders without search when searchable is false and navigates on the listbox', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled searchable={false} onChange={onChange} />)
    await user.click(screen.getByRole('combobox', {name: 'Letters'}))
    const listbox = screen.getByRole('listbox')
    expect(listbox).toHaveFocus()
    await user.keyboard('{ArrowDown}{Enter}')
    expect(onChange).toHaveBeenLastCalledWith(['c'])
  })

  it('uses renderItem for the rows', async () => {
    const {user} = renderWithUi(<Controlled renderItem={item => <i>Item {item.id}</i>} />)
    await user.click(screen.getByRole('combobox', {name: 'Letters'}))
    expect(screen.getByRole('option', {name: 'Item a'})).toBeInTheDocument()
  })
})

describe('MultiSelect with loadItems', () => {
  function createLoader() {
    const calls: Array<{query: string; signal: AbortSignal; resolve: (list: ComboboxItem[]) => void}> = []
    const loadItems = vi.fn((query: string, signal: AbortSignal) =>
      new Promise<ComboboxItem[]>(resolve => {
        calls.push({query, signal, resolve})
      }),
    )
    return {calls, loadItems}
  }

  it('loads on open, debounces the query and resolves chips from selectedItems', async () => {
    const {calls, loadItems} = createLoader()
    const {user} = renderWithUi(
      <Controlled items={[]} initial={['z']} loadItems={loadItems} loadDelay={30} selectedItems={[{id: 'z', label: 'Zulu'}]} />,
    )
    expect(screen.getByRole('combobox', {name: 'Letters'})).toHaveTextContent('Zulu')
    await user.click(screen.getByRole('combobox', {name: 'Letters'}))
    expect(calls.map(c => c.query)).toEqual([''])
    expect(screen.getByRole('status')).toHaveTextContent('Loading…')
    await act(async () => calls[0].resolve([items[0], items[3]]))
    // The selected item that the server list lacks stays on top.
    expect(screen.getAllByRole('option').map(o => o.textContent)).toEqual(['Zulu', 'AlphaFirst letter', 'Delta'])

    await user.keyboard('del')
    expect(loadItems).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(loadItems).toHaveBeenCalledTimes(2))
    expect(calls[1].query).toBe('del')
    expect(calls[0].signal.aborted).toBe(true)
    await act(async () => calls[1].resolve([items[3]]))
    expect(screen.getAllByRole('option').map(o => o.textContent)).toEqual(['Delta'])
  })

  it('toggles nothing with Enter or Space while a newer query is still debouncing', async () => {
    const onChange = vi.fn()
    const {calls, loadItems} = createLoader()
    const {user} = renderWithUi(<Controlled items={[]} loadItems={loadItems} loadDelay={60} onChange={onChange} />)
    await user.click(screen.getByRole('combobox', {name: 'Letters'}))
    await act(async () => calls[0].resolve([items[0], items[2]]))
    const input = screen.getByPlaceholderText('Search…')
    expect(activeOption(input)).toHaveTextContent('Alpha')

    await user.keyboard('Charlie')
    await user.keyboard('{Enter}')
    expect(onChange).not.toHaveBeenCalled()
    expect(activeOption(input)).toBeNull()

    await waitFor(() => expect(loadItems).toHaveBeenCalledTimes(2))
    await user.keyboard('{Enter}')
    expect(onChange).not.toHaveBeenCalled()

    await act(async () => calls[1].resolve([items[2]]))
    await user.keyboard('{Enter}')
    expect(onChange).toHaveBeenCalledExactlyOnceWith(['c'])
  })

  it('toggles nothing with Enter or Space while the first request is pending, although initial items are shown', async () => {
    const onChange = vi.fn()
    const {loadItems} = createLoader()
    const {user} = renderWithUi(<Controlled items={items} loadItems={loadItems} onChange={onChange} />)
    await user.click(screen.getByRole('combobox', {name: 'Letters'}))
    await user.keyboard('{Enter} ')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('toggles nothing with Enter or the arrow keys after a rejected request', async () => {
    const onChange = vi.fn()
    let fail = false
    const loadItems = vi.fn(async () => {
      if (fail) throw new Error('offline')
      return [items[0], items[2]]
    })
    const {user} = renderWithUi(<Controlled items={[]} loadItems={loadItems} loadDelay={20} onChange={onChange} />)
    await user.click(screen.getByRole('combobox', {name: 'Letters'}))
    expect(await screen.findByRole('option', {name: /Alpha/})).toBeInTheDocument()
    fail = true
    await user.keyboard('x')
    expect(await screen.findByRole('alert')).toBeInTheDocument()

    await user.keyboard('{ArrowDown}{Home}{Enter}')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('names the popover and the listbox, and keeps the loading and error rows out of the listbox', async () => {
    const {calls, loadItems} = createLoader()
    const {user} = renderWithUi(<Controlled items={[]} loadItems={loadItems} />)
    await user.click(screen.getByRole('combobox', {name: 'Letters'}))
    expect(screen.getByRole('dialog', {name: 'Options'})).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Loading…')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    await act(async () => calls[0].resolve([items[0]]))
    const listbox = screen.getByRole('listbox', {name: 'Options'})
    expect(Array.from(listbox.children).every(child => child.getAttribute('role') === 'option')).toBe(true)
  })

  it('keeps the label of an item toggled from a loaded list', async () => {
    const {calls, loadItems} = createLoader()
    const {user} = renderWithUi(<Controlled items={[]} loadItems={loadItems} loadDelay={20} />)
    await user.click(screen.getByRole('combobox', {name: 'Letters'}))
    await act(async () => calls[0].resolve([items[3]]))
    await user.click(screen.getByRole('option', {name: 'Delta'}))
    await user.keyboard('x')
    await waitFor(() => expect(loadItems).toHaveBeenCalledTimes(2))
    await act(async () => calls[1].resolve([]))
    expect(document.querySelector('[data-slot="multiselect-trigger"]')).toHaveTextContent('Delta')
  })

  it('shows the error row and retries', async () => {
    let fail = true
    const loadItems = vi.fn(async () => {
      if (fail) throw new Error('offline')
      return [items[0]]
    })
    const {user} = renderWithUi(<Controlled items={[]} loadItems={loadItems} />)
    await user.click(screen.getByRole('combobox', {name: 'Letters'}))
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load the list')
    fail = false
    await user.click(screen.getByRole('button', {name: 'Retry'}))
    expect(await screen.findByRole('option', {name: /Alpha/})).toBeInTheDocument()
  })
})
