import {useState} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {screen, waitFor, within} from '@testing-library/react'
import {renderWithUi} from '../testing'
import {targetPicker as targetPickerDe} from '../i18n/de/targetPicker'
import {Boxes, Target} from '../particles/icons'
import {TargetPicker, type TargetPickerTarget} from './TargetPicker'

const groups = [
  {id: 'cluster', label: 'Clusters', icon: Boxes},
  {id: 'mission', label: 'Missions', icon: Target},
]

const targets: TargetPickerTarget[] = [
  {id: 'c-valves', label: 'Valves', description: 'Plant North', group: 'cluster'},
  {id: 'm-shop', label: 'Launch the shop', group: 'mission'},
  {id: 'c-gaskets', label: 'Gaskets', group: 'cluster', disabled: 'Already here'},
  {id: 'c-pumps', label: 'Pumps', description: 'Plant South', group: 'cluster'},
  {id: 'inbox', label: 'Keep in the inbox'},
]

function tileNames(container: HTMLElement = document.body): string[] {
  return Array.from(container.querySelectorAll('[data-slot="target-tile"]')).map(tile => tile.querySelector('[data-slot="selectable-tile-label"]')?.textContent ?? tile.textContent ?? '')
}

describe('TargetPicker', () => {
  it('stands the targets under the heads of their groups with a count, those of no group first', () => {
    renderWithUi(<TargetPicker targets={targets} groups={groups} onChoose={() => {}} aria-label="Move to" />)
    expect(screen.getByRole('group', {name: 'Move to'})).toBeInTheDocument()
    expect(tileNames()).toEqual(['Keep in the inbox', 'Valves', 'Gaskets', 'Pumps', 'Launch the shop'])
    const clusters = screen.getByRole('group', {name: 'Clusters'})
    expect(within(clusters).getAllByRole('button')).toHaveLength(3)
    expect(clusters.querySelector('[data-slot="target-group-head"]')).toHaveTextContent('Clusters3')
    expect(within(clusters).getByRole('button', {name: /Gaskets/})).toBeDisabled()
    expect(within(clusters).getByRole('button', {name: /Gaskets/})).toHaveTextContent('Already here')
  })

  it('runs onChoose and keeps the tile busy while its promise runs', async () => {
    let settle: () => void = () => {}
    const onChoose = vi.fn(() => new Promise<void>(resolve => (settle = resolve)))
    const {user} = renderWithUi(<TargetPicker targets={targets} groups={groups} onChoose={onChoose} />)
    await user.click(screen.getByRole('button', {name: /Valves/}))
    expect(onChoose).toHaveBeenCalledWith(expect.objectContaining({id: 'c-valves'}))
    expect(screen.getByRole('button', {name: /Valves/})).toHaveAttribute('aria-busy', 'true')
    await user.click(screen.getByRole('button', {name: /Pumps/}))
    expect(onChoose).toHaveBeenCalledTimes(1)
    settle()
    await waitFor(() => expect(screen.getByRole('button', {name: /Valves/})).not.toHaveAttribute('aria-busy'))
  })

  it('marks the current target active', () => {
    renderWithUi(<TargetPicker targets={targets} groups={groups} value="m-shop" onChoose={() => {}} />)
    expect(screen.getByRole('button', {name: /Launch the shop/})).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', {name: /Valves/})).toHaveAttribute('aria-pressed', 'false')
  })

  it('toggles several targets and reports their ids', async () => {
    function Several() {
      const [value, setValue] = useState<string[]>(['m-shop'])
      return (
        <>
          <TargetPicker selection="multiple" targets={targets} groups={groups} value={value} onValueChange={setValue} />
          <output data-testid="chosen">{value.join(',')}</output>
        </>
      )
    }
    const {user} = renderWithUi(<Several />)
    await user.click(screen.getByRole('button', {name: /Valves/}))
    await user.click(screen.getByRole('button', {name: /Launch the shop/}))
    expect(screen.getByTestId('chosen')).toHaveTextContent('c-valves')
    expect(screen.getByRole('button', {name: /Valves/})).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', {name: /Launch the shop/})).toHaveAttribute('aria-pressed', 'false')
  })

  it('filters by label and second line, hides groups without a hit and announces the count', async () => {
    const {user} = renderWithUi(<TargetPicker targets={targets} groups={groups} onChoose={() => {}} searchable />)
    await user.type(screen.getByRole('textbox', {name: 'Filter targets…'}), 'plant')
    expect(tileNames()).toEqual(['Valves', 'Pumps'])
    expect(screen.queryByRole('group', {name: 'Missions'})).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('2 targets')
    await user.clear(screen.getByRole('textbox', {name: 'Filter targets…'}))
    await user.type(screen.getByRole('textbox', {name: 'Filter targets…'}), 'zzz')
    expect(screen.getByText('No target matches “zzz”')).toBeInTheDocument()
  })

  it('shows the search from seven targets on', () => {
    const many = Array.from({length: 7}, (_, index) => ({id: `t${index}`, label: `Target ${index}`}))
    const {unmount} = renderWithUi(<TargetPicker targets={many.slice(0, 6)} onChoose={() => {}} />)
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    unmount()
    renderWithUi(<TargetPicker targets={many} onChoose={() => {}} />)
    expect(screen.getByRole('textbox')).toBeInTheDocument()
  })

  it('keeps one tile in the tab order and moves with the arrow keys, from and back to the search', async () => {
    const onChoose = vi.fn()
    const {user} = renderWithUi(<TargetPicker targets={targets} groups={groups} onChoose={onChoose} searchable />)
    const tabbable = Array.from(document.querySelectorAll('[data-slot="target-tile"]')).filter(tile => tile.getAttribute('tabindex') === '0')
    expect(tabbable).toHaveLength(1)
    const search = screen.getByRole('textbox')
    await user.click(search)
    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('button', {name: /Keep in the inbox/})).toHaveFocus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('button', {name: /Valves/})).toHaveFocus()
    // The locked tile is skipped.
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('button', {name: /Pumps/})).toHaveFocus()
    await user.keyboard('{End}')
    expect(screen.getByRole('button', {name: /Launch the shop/})).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(onChoose).toHaveBeenCalledWith(expect.objectContaining({id: 'm-shop'}))
    await user.keyboard('{Home}{ArrowUp}')
    expect(search).toHaveFocus()
  })

  it('shows placeholders while loading, the empty text without targets, and its actions', () => {
    const create = vi.fn()
    const {rerender} = renderWithUi(<TargetPicker targets={[]} loading onChoose={() => {}} actions={[{id: 'new', label: 'New folder', run: create}]} />)
    expect(screen.getByRole('status')).toHaveTextContent('Loading targets…')
    expect(document.querySelector('[data-slot="target-tile"]')).toBeNull()
    rerender(<TargetPicker targets={[]} onChoose={() => {}} actions={[{id: 'new', label: 'New folder', run: create}]} />)
    expect(screen.getByText('No targets')).toBeInTheDocument()
    expect(screen.getByRole('button', {name: 'New folder'})).toBeInTheDocument()
  })

  it('reads its labels from the app-wide messages', () => {
    renderWithUi(<TargetPicker targets={[]} onChoose={() => {}} searchable />, {messages: {targetPicker: targetPickerDe}})
    expect(screen.getByRole('textbox', {name: 'Ziele filtern…'})).toBeInTheDocument()
    expect(screen.getByText('Keine Ziele')).toBeInTheDocument()
  })
})
