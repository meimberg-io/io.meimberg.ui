import {useState} from 'react'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {fireEvent, render, screen, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {de} from '../i18n/de'
import {UiI18nProvider} from '../i18n/context'
import type {Action, RowActions} from '../lib/actions'
import {RowList, type RowListGroup, type RowListProps, type RowParts} from './RowList'

interface Task {
  id: string
  title: string
  team: string
}

const tasks: Task[] = [
  {id: 'a', title: 'Replace printer toner', team: 'desk'},
  {id: 'b', title: 'Update router firmware', team: 'network'},
  {id: 'c', title: 'Renew licence', team: 'desk'},
  {id: 'd', title: 'Order printer paper', team: 'network'},
  {id: 'e', title: 'Move a desk phone', team: 'desk'},
]

const groups: RowListGroup<Task>[] = [
  {key: 'desk', label: 'Service desk', rows: tasks.filter(task => task.team === 'desk'), aggregates: [{label: 'Estimate', value: '2:30 h'}]},
  {key: 'network', label: 'Network', rows: tasks.filter(task => task.team === 'network'), aggregates: [{label: 'Estimate', value: '1:15 h'}]},
]

const getRowId = (task: Task) => task.id
const renderRow: RowListProps<Task>['renderRow'] = (task, context) => ({
  title: (
    <span data-selected={context.selected} data-focused={context.focused}>
      {task.title}
    </span>
  ),
})

function List(props: Partial<RowListProps<Task>>) {
  return <RowList<Task> rows={tasks} getRowId={getRowId} renderRow={renderRow} {...props} />
}

/** A list that keeps its selection, like a page would. */
function SelectableList({initial = [], onChange, ...props}: Partial<RowListProps<Task>> & {initial?: string[]; onChange?: (ids: string[]) => void}) {
  const [selection, setSelection] = useState(initial)
  return (
    <List
      {...props}
      selection={selection}
      onSelectionChange={ids => {
        onChange?.(ids)
        setSelection(ids)
      }}
    />
  )
}

const entries = () => screen.getAllByRole('listitem')
const entry = (title: string) => screen.getByText(title).closest<HTMLElement>('[role="listitem"]')!
const groupHeader = (label: string) => screen.getByText(label).closest<HTMLElement>('[data-slot="group-header"]')!
const titles = () => entries().map(item => item.querySelector('[data-slot="row-title"]')?.textContent)
const checkboxOf = (element: HTMLElement) => within(element).getByRole('checkbox')

afterEach(() => {
  vi.restoreAllMocks()
})

describe('RowList', () => {
  describe('structure', () => {
    it('renders the rows as items of a named list', () => {
      render(<List aria-label="Tasks" />)
      const list = screen.getByRole('list', {name: 'Tasks'})
      expect(within(list).getAllByRole('listitem')).toHaveLength(5)
      expect(titles()).toEqual(tasks.map(task => task.title))
    })

    it('names the list from the labels without an aria-label, and from aria-labelledby with one', () => {
      const {rerender} = render(<List />)
      expect(screen.getByRole('list', {name: 'List'})).toBeInTheDocument()
      rerender(
        <>
          <h2 id="heading">Open tasks</h2>
          <List aria-labelledby="heading" aria-label="ignored" />
        </>,
      )
      expect(screen.getByRole('list', {name: 'Open tasks'})).toBeInTheDocument()
    })

    it('shows no checkbox and no actions unless asked to', () => {
      render(<List />)
      expect(screen.queryByRole('checkbox')).toBeNull()
      expect(screen.queryByRole('button')).toBeNull()
    })

    it('uses the German labels of the language pack', () => {
      render(
        <UiI18nProvider {...de}>
          <SelectableList />
        </UiI18nProvider>,
      )
      expect(screen.getByRole('list', {name: 'Liste'})).toBeInTheDocument()
      expect(screen.getAllByRole('checkbox', {name: 'Eintrag auswählen'})).toHaveLength(5)
    })
  })

  describe('keyboard', () => {
    it('has one tab stop and moves the focus with the arrow keys, Home and End', async () => {
      const user = userEvent.setup()
      render(<List />)
      expect(entries().filter(item => item.tabIndex === 0)).toHaveLength(1)
      await user.tab()
      expect(entry('Replace printer toner')).toHaveFocus()
      await user.keyboard('{ArrowDown}')
      expect(entry('Update router firmware')).toHaveFocus()
      expect(entries().filter(item => item.tabIndex === 0)).toEqual([entry('Update router firmware')])
      await user.keyboard('{End}')
      expect(entry('Move a desk phone')).toHaveFocus()
      await user.keyboard('{ArrowDown}')
      expect(entry('Move a desk phone')).toHaveFocus()
      await user.keyboard('{ArrowUp}')
      expect(entry('Order printer paper')).toHaveFocus()
      await user.keyboard('{Home}')
      expect(entry('Replace printer toner')).toHaveFocus()
      await user.tab()
      expect(document.body).toHaveFocus()
    })

    it('opens the focused row with Enter', async () => {
      const user = userEvent.setup()
      const onRowOpen = vi.fn()
      render(<List onRowOpen={onRowOpen} />)
      await user.tab()
      await user.keyboard('{ArrowDown}{Enter}')
      expect(onRowOpen).toHaveBeenCalledExactlyOnceWith(tasks[1])
    })

    it('selects the focused row with Space and a range with Shift+Space', async () => {
      const user = userEvent.setup()
      const onChange = vi.fn()
      render(<SelectableList onChange={onChange} />)
      await user.tab()
      await user.keyboard(' ')
      expect(onChange).toHaveBeenLastCalledWith(['a'])
      await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{Shift>} {/Shift}')
      expect(onChange).toHaveBeenLastCalledWith(['a', 'b', 'c', 'd'])
      await user.keyboard(' ')
      expect(onChange).toHaveBeenLastCalledWith(['a', 'b', 'c'])
    })

    it('does not select with Space when the list has no selection', async () => {
      const user = userEvent.setup()
      render(<List />)
      await user.tab()
      await user.keyboard(' ')
      expect(screen.queryByRole('checkbox')).toBeNull()
    })

    it('tells the row renderer which row is selected and which holds the focus', async () => {
      const user = userEvent.setup()
      render(<SelectableList initial={['b']} />)
      expect(screen.getByText('Update router firmware')).toHaveAttribute('data-selected', 'true')
      expect(screen.getByText('Replace printer toner')).toHaveAttribute('data-selected', 'false')
      expect(screen.getByText('Replace printer toner')).toHaveAttribute('data-focused', 'false')
      await user.tab()
      expect(screen.getByText('Replace printer toner')).toHaveAttribute('data-focused', 'true')
      await user.keyboard('{ArrowDown}')
      expect(screen.getByText('Replace printer toner')).toHaveAttribute('data-focused', 'false')
      expect(screen.getByText('Update router firmware')).toHaveAttribute('data-focused', 'true')
      await user.tab()
      expect(screen.getByText('Update router firmware')).toHaveAttribute('data-focused', 'false')
    })
  })

  describe('pointer', () => {
    it('opens a row on click, but not when the click hits its checkbox', async () => {
      const user = userEvent.setup()
      const onRowOpen = vi.fn()
      render(<SelectableList onRowOpen={onRowOpen} />)
      await user.click(screen.getByText('Renew licence'))
      expect(onRowOpen).toHaveBeenCalledExactlyOnceWith(tasks[2])
      await user.click(checkboxOf(entry('Renew licence')))
      expect(onRowOpen).toHaveBeenCalledTimes(1)
      expect(checkboxOf(entry('Renew licence'))).toBeChecked()
    })

    it('selects a range with a Shift click on a checkbox', async () => {
      const user = userEvent.setup()
      const onChange = vi.fn()
      render(<SelectableList onChange={onChange} />)
      await user.click(checkboxOf(entry('Update router firmware')))
      await user.keyboard('{Shift>}')
      await user.click(checkboxOf(entry('Move a desk phone')))
      await user.keyboard('{/Shift}')
      expect(onChange).toHaveBeenLastCalledWith(['b', 'c', 'd', 'e'])
      expect(entry('Renew licence')).toHaveAttribute('data-selected', 'true')
      expect(entry('Replace printer toner')).not.toHaveAttribute('data-selected')
    })
  })

  describe('grouping', () => {
    it('shows a header per group with label, count and sums, and names the list of each group', () => {
      render(<List groups={groups} aria-label="Tasks" />)
      const desk = groupHeader('Service desk')
      expect(within(desk).getByText('3 entries')).toBeInTheDocument()
      expect(within(desk).getByText('Estimate')).toBeInTheDocument()
      expect(within(desk).getByText('2:30 h')).toBeInTheDocument()
      expect(within(groupHeader('Network')).getByText('2 entries')).toBeInTheDocument()
      expect(within(screen.getByRole('list', {name: 'Service desk'})).getAllByRole('listitem')).toHaveLength(3)
      expect(within(screen.getByRole('list', {name: 'Network'})).getAllByRole('listitem')).toHaveLength(2)
      expect(titles()).toEqual(['Replace printer toner', 'Renew licence', 'Move a desk phone', 'Update router firmware', 'Order printer paper'])
    })

    it('uses the count a group names instead of the number of its rows', () => {
      render(<List groups={[{...groups[0], count: 40}]} />)
      expect(within(groupHeader('Service desk')).getByText('40 entries')).toBeInTheDocument()
    })

    it('collapses and expands a group with its button', async () => {
      const user = userEvent.setup()
      const onCollapsedGroupsChange = vi.fn()
      render(<List groups={groups} onCollapsedGroupsChange={onCollapsedGroupsChange} />)
      const toggle = within(groupHeader('Service desk')).getByRole('button', {name: 'Collapse group'})
      expect(toggle).toHaveAttribute('aria-expanded', 'true')
      await user.click(toggle)
      expect(onCollapsedGroupsChange).toHaveBeenLastCalledWith(['desk'])
      expect(entries()).toHaveLength(2)
      expect(within(groupHeader('Service desk')).getByText('3 entries')).toBeInTheDocument()
      await user.click(within(groupHeader('Service desk')).getByRole('button', {name: 'Expand group'}))
      expect(entries()).toHaveLength(5)
    })

    it('keeps the collapsed groups it is given', () => {
      render(<List groups={groups} collapsedGroups={['network']} />)
      expect(entries()).toHaveLength(3)
      expect(groupHeader('Network')).toHaveAttribute('data-state', 'collapsed')
    })

    it('includes the group headers in the arrow keys and toggles a focused header with Enter', async () => {
      const user = userEvent.setup()
      render(<List groups={groups} />)
      await user.tab()
      expect(groupHeader('Service desk')).toHaveFocus()
      await user.keyboard('{Enter}')
      expect(entries()).toHaveLength(2)
      expect(groupHeader('Service desk')).toHaveFocus()
      await user.keyboard('{ArrowDown}')
      expect(groupHeader('Network')).toHaveFocus()
      await user.keyboard('{ArrowLeft}')
      expect(screen.queryAllByRole('listitem')).toHaveLength(0)
      await user.keyboard('{ArrowRight}{ArrowDown}')
      expect(entry('Update router firmware')).toHaveFocus()
    })

    it('selects a whole group with its checkbox and shows a partly selected group as indeterminate', async () => {
      const user = userEvent.setup()
      const onChange = vi.fn()
      render(<SelectableList groups={groups} onChange={onChange} initial={['b']} />)
      const network = checkboxOf(groupHeader('Network'))
      expect(network).toHaveAttribute('data-state', 'indeterminate')
      await user.click(network)
      expect(onChange).toHaveBeenLastCalledWith(['b', 'd'])
      expect(checkboxOf(groupHeader('Network'))).toBeChecked()
      await user.click(checkboxOf(groupHeader('Network')))
      expect(onChange).toHaveBeenLastCalledWith([])
    })

    it('selects a group with Space on its header, also while it is collapsed', async () => {
      const user = userEvent.setup()
      const onChange = vi.fn()
      render(<SelectableList groups={groups} collapsedGroups={['desk']} onChange={onChange} />)
      await user.tab()
      await user.keyboard(' ')
      expect(onChange).toHaveBeenLastCalledWith(['a', 'c', 'e'])
    })

    it('runs a range over the rows that are shown', async () => {
      const user = userEvent.setup()
      const onChange = vi.fn()
      render(<SelectableList groups={groups} onChange={onChange} />)
      await user.click(checkboxOf(entry('Move a desk phone')))
      await user.keyboard('{Shift>}')
      await user.click(checkboxOf(entry('Order printer paper')))
      await user.keyboard('{/Shift}')
      expect(onChange).toHaveBeenLastCalledWith(['e', 'b', 'd'])
    })
  })

  describe('group header', () => {
    it('shows a description after label and count and describes the group and its toggle with it', () => {
      const groupDescription = vi.fn(({key, rows}: {key: string; rows: Task[]}) => (key === 'desk' ? `${rows.length} tasks at the desk` : undefined))
      render(<List groups={groups} groupDescription={groupDescription} />)
      expect(groupDescription).toHaveBeenCalledWith({key: 'desk', rows: groups[0].rows, label: 'Service desk'})
      const header = groupHeader('Service desk')
      const description = within(header).getByText('3 tasks at the desk')
      expect(description).toHaveAttribute('data-slot', 'group-description')
      expect(screen.getByRole('group', {name: 'Service desk'})).toHaveAccessibleDescription('3 tasks at the desk')
      expect(within(header).getByRole('button', {name: 'Collapse group'})).toHaveAccessibleDescription('3 tasks at the desk')
      // The description is no part of the name of the group.
      expect(screen.getByRole('list', {name: 'Service desk'})).toBeInTheDocument()
      const network = screen.getByRole('group', {name: 'Network'})
      expect(network).not.toHaveAttribute('aria-describedby')
      expect(groupHeader('Network').querySelector('[data-slot="group-description"]')).toBeNull()
    })

    it('places a passive summary before the sums and the actions', () => {
      render(
        <List
          groups={groups}
          groupSummary={({key, rows}) => (key === 'desk' ? <span>{rows.length} waiting</span> : null)}
          groupActions={() => [{id: 'add', label: 'Add', primary: true}]}
        />,
      )
      const header = groupHeader('Service desk')
      const summary = header.querySelector<HTMLElement>('[data-slot="group-summary"]')!
      expect(summary).toHaveTextContent('3 waiting')
      const following = (other: Element) => Boolean(summary.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING)
      expect(following(header.querySelector('[data-slot="aggregates"]')!)).toBe(true)
      expect(following(header.querySelector('[data-slot="group-actions"]')!)).toBe(true)
      expect(groupHeader('Network').querySelector('[data-slot="group-summary"]')).toBeNull()
    })

    it('tells the renderer of a row the group it stands in', () => {
      const seen = new Map<string, string | null>()
      render(
        <List
          groups={groups}
          renderRow={(task, context) => {
            seen.set(task.id, context.group?.key ?? null)
            return {title: task.title}
          }}
        />,
      )
      expect(Object.fromEntries(seen)).toEqual({a: 'desk', c: 'desk', e: 'desk', b: 'network', d: 'network'})
    })

    it('names no group to the renderer in a list without grouping', () => {
      const groupsSeen: unknown[] = []
      render(
        <List
          renderRow={(task, context) => {
            groupsSeen.push(context.group)
            return {title: task.title}
          }}
        />,
      )
      expect(groupsSeen.every(group => group === null)).toBe(true)
    })

    it('renders the label of a group through `groupLabel`, with the key, the rows and the label of the group', () => {
      const groupLabel = vi.fn(({key, rows}: {key: string; rows: Task[]}) => (
        <span>
          {key.toUpperCase()} <em>{rows.length} open</em>
        </span>
      ))
      render(<List groups={groups} groupLabel={groupLabel} />)
      expect(groupHeader('3 open')).toHaveTextContent('DESK 3 open')
      expect(groupLabel).toHaveBeenCalledWith({key: 'network', rows: groups[1].rows, label: groups[1].label})
      // The label still names the list of the group.
      expect(within(screen.getByRole('list', {name: 'DESK 3 open'})).getAllByRole('listitem')).toHaveLength(3)
      expect(screen.queryByText('Service desk')).toBeNull()
    })

    describe('actions', () => {
      const add = vi.fn()
      const archive = vi.fn()
      const groupActions = vi.fn((group: RowListGroup<Task>): Action[] => [
        {id: 'add', label: `Add to ${group.key}`, primary: true, run: add},
        {id: 'archive', label: 'Archive all', run: archive},
        {id: 'status', label: 'Set status', children: [{id: 'done', label: 'Done'}]},
        {id: 'hidden', label: 'Hidden', hidden: true},
      ])

      it('shows the action marked primary as a button and the rest in a menu, at the end of the header', async () => {
        const user = userEvent.setup()
        render(<List groups={groups} groupActions={groupActions} />)
        const header = groupHeader('Service desk')
        const area = header.querySelector<HTMLElement>('[data-slot="group-actions"]')!
        expect(header.lastElementChild).toBe(area)
        expect(groupActions).toHaveBeenCalledWith(groups[0])

        await user.click(within(area).getByRole('button', {name: 'Add to desk'}))
        expect(add).toHaveBeenCalledTimes(1)
        await user.click(within(area).getByRole('button', {name: 'Group actions'}))
        expect((await screen.findAllByRole('menuitem')).map(item => item.textContent)).toEqual(['Archive all', 'Set status'])
        await user.click(screen.getByRole('menuitem', {name: 'Archive all'}))
        expect(archive).toHaveBeenCalledTimes(1)
        // A click on an action neither collapses the group nor selects it.
        expect(header).toHaveAttribute('data-state', 'expanded')
      })

      it('shows only the menu without a primary action, and nothing without a visible action', () => {
        const {rerender} = render(<List groups={groups} groupActions={() => [{id: 'archive', label: 'Archive all'}]} />)
        const area = groupHeader('Network').querySelector<HTMLElement>('[data-slot="group-actions"]')!
        expect(within(area).getAllByRole('button').map(button => button.getAttribute('aria-label'))).toEqual(['Group actions'])
        rerender(<List groups={groups} groupActions={() => [{id: 'hidden', label: 'Hidden', hidden: true}]} />)
        expect(document.querySelector('[data-slot="group-actions"]')).toBeNull()
      })

      it('reaches the actions of the focused header with Tab only, and their keys stay theirs', async () => {
        const user = userEvent.setup()
        render(<List groups={groups} groupActions={groupActions} />)
        const first = within(groupHeader('Service desk')).getByRole('button', {name: 'Add to desk'})
        const second = within(groupHeader('Network')).getByRole('button', {name: 'Add to network'})
        expect(first).toHaveAttribute('tabindex', '0')
        expect(second).toHaveAttribute('tabindex', '-1')

        groupHeader('Service desk').focus()
        await user.tab()
        expect(first).toHaveFocus()
        await user.keyboard('{Enter}')
        expect(add).toHaveBeenCalled()
        // Enter on the button ran the action; it did not collapse the group.
        expect(groupHeader('Service desk')).toHaveAttribute('data-state', 'expanded')
      })

      it('names the menu in German with the language package', () => {
        render(
          <UiI18nProvider {...de}>
            <List groups={groups} groupActions={() => [{id: 'archive', label: 'Alle archivieren'}]} />
          </UiI18nProvider>,
        )
        expect(within(groupHeader('Network')).getByRole('button', {name: 'Aktionen der Gruppe'})).toBeInTheDocument()
      })
    })
  })

  describe('row actions', () => {
    const run = {open: vi.fn(), assign: vi.fn(), close: vi.fn()}
    const rowActions = (task: Task): RowActions => ({
      primary: {id: 'open', label: `Open ${task.id}`, run: () => run.open(task.id)},
      menu: [
        {id: 'assign', label: 'Assign', run: () => run.assign(task.id)},
        {id: 'close', label: 'Close', tone: 'destructive', run: () => run.close(task.id)},
      ],
    })

    it('shows one direct action and a menu of all actions per row, without opening the row', async () => {
      const user = userEvent.setup()
      const onRowOpen = vi.fn()
      render(<List rowActions={rowActions} onRowOpen={onRowOpen} />)
      const row = entry('Renew licence')
      await user.click(within(row).getByRole('button', {name: 'Open c'}))
      expect(run.open).toHaveBeenLastCalledWith('c')
      await user.click(within(row).getByRole('button', {name: 'More actions'}))
      // The menu holds the direct action too: a narrow row shows the menu alone (A-19).
      expect(screen.getAllByRole('menuitem').map(item => item.textContent)).toEqual(['Open c', 'Assign', 'Close'])
      await user.click(screen.getByRole('menuitem', {name: 'Assign'}))
      expect(run.assign).toHaveBeenLastCalledWith('c')
      expect(onRowOpen).not.toHaveBeenCalled()
    })

    it('offers the same actions as a context menu, the direct action first', async () => {
      const user = userEvent.setup()
      render(<List rowActions={rowActions} />)
      fireEvent.contextMenu(entry('Update router firmware'))
      const menu = await screen.findByRole('menu', {name: 'More actions'})
      expect(within(menu).getAllByRole('menuitem').map(item => item.textContent)).toEqual(['Open b', 'Assign', 'Close'])
      await user.click(within(menu).getByRole('menuitem', {name: 'Close'}))
      expect(run.close).toHaveBeenLastCalledWith('b')
    })

    it('opens the context menu of the focused row with Shift+F10', async () => {
      const user = userEvent.setup()
      render(<List rowActions={rowActions} />)
      await user.tab()
      await user.keyboard('{Shift>}{F10}{/Shift}')
      expect(await screen.findByRole('menu', {name: 'More actions'})).toBeInTheDocument()
    })

    it('makes the controls of the active row reachable with Tab only', () => {
      render(<List rowActions={rowActions} />)
      const first = within(entry('Replace printer toner')).getAllByRole('button')
      const second = within(entry('Update router firmware')).getAllByRole('button')
      expect(first.map(button => button.tabIndex)).toEqual([0, 0])
      expect(second.map(button => button.tabIndex)).toEqual([-1, -1])
    })
  })

  describe('states', () => {
    it('shows skeleton rows while the first rows load', () => {
      const {container} = render(<List rows={[]} loading />)
      expect(screen.queryAllByRole('listitem')).toHaveLength(0)
      expect(container.querySelector('[aria-busy="true"]')).not.toBeNull()
      expect(screen.getByRole('status')).toHaveTextContent('Loading')
      expect(screen.queryByText('Nothing here yet')).toBeNull()
    })

    it('keeps the rows while more load', () => {
      render(<List loading />)
      expect(entries()).toHaveLength(5)
      expect(screen.getByRole('status')).toHaveTextContent('Loading')
    })

    it('shows the empty state, or the one it is given', () => {
      const {rerender} = render(<List rows={[]} />)
      expect(screen.getByText('Nothing here yet')).toBeInTheDocument()
      expect(screen.queryByRole('list')).toBeNull()
      rerender(<List rows={[]} empty={<p>No task matches the filters.</p>} />)
      expect(screen.getByText('No task matches the filters.')).toBeInTheDocument()
      expect(screen.queryByText('Nothing here yet')).toBeNull()
    })

    it('counts a grouped list without rows as empty', () => {
      render(<List groups={[]} />)
      expect(screen.getByText('Nothing here yet')).toBeInTheDocument()
    })

    it('shows the error instead of the rows and offers to retry', async () => {
      const user = userEvent.setup()
      const onRetry = vi.fn()
      render(<List error={{title: 'The tasks could not be loaded', onRetry}} />)
      expect(screen.getByRole('alert')).toHaveTextContent('The tasks could not be loaded')
      expect(screen.queryAllByRole('listitem')).toHaveLength(0)
      await user.click(screen.getByRole('button', {name: 'Try again'}))
      expect(onRetry).toHaveBeenCalledTimes(1)
    })
  })

  describe('virtualisation', () => {
    const many = Array.from({length: 2000}, (_, index) => ({id: `t${index}`, title: `Task ${index}`, team: 'desk'}))

    it('renders only a window of the rows with maxHeight', () => {
      // jsdom lays nothing out: the scroll area reports 300 px and every row 40 px.
      vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(300)
      vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(40)
      const {container} = render(<List rows={many} maxHeight={300} />)
      const count = screen.queryAllByRole('listitem').length
      expect(count).toBeGreaterThan(5)
      expect(count).toBeLessThan(40)
      expect(screen.getByText('Task 0')).toBeInTheDocument()
      expect(container.querySelector('[style*="max-height: 300px"]')).not.toBeNull()
    })

    it('renders every row without maxHeight', () => {
      render(<List rows={many.slice(0, 200)} />)
      expect(entries()).toHaveLength(200)
    })

    it('fills the height of its parent with `maxHeight="fill"`: no fixed height, the scroll area shrinks inside the frame', () => {
      vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(800)
      vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(300)
      vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(40)
      const {container} = render(<List rows={many} maxHeight="fill" />)
      const frame = container.querySelector<HTMLElement>('[data-slot="row-list"]')!
      expect(frame).toHaveClass('flex', 'max-h-full', 'min-h-0', 'flex-col')
      expect(frame.firstElementChild).toHaveClass('overflow-auto')
      expect((frame.firstElementChild as HTMLElement).style.maxHeight).toBe('')
      expect(screen.queryAllByRole('listitem').length).toBeLessThan(40)
      expect(screen.getByText('Task 0')).toBeInTheDocument()
    })

    it('renders every row with `maxHeight="fill"` where nothing is laid out', () => {
      const {container} = render(<List rows={many.slice(0, 200)} maxHeight="fill" />)
      expect(entries()).toHaveLength(200)
      expect(container.querySelector('[data-slot="row-list"]')).not.toHaveClass('max-h-full')
    })
  })
})

describe('RowList current entry', () => {
  it('marks the entry open elsewhere, makes it the tab stop and scrolls it into view', () => {
    const scrolled: string[] = []
    vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (this: Element) {
      scrolled.push((this as HTMLElement).dataset.key ?? '')
    })
    const {rerender} = render(<List currentRowId="c" />)
    const entry = (id: string) => document.querySelector<HTMLElement>(`[data-key="row:${id}"]`)!
    expect(entry('c')).toHaveAttribute('aria-current', 'true')
    expect(entry('c')).toHaveAttribute('tabindex', '0')
    expect(entry('a')).toHaveAttribute('tabindex', '-1')
    expect(scrolled).toEqual(['row:c'])

    rerender(<List currentRowId={null} />)
    expect(document.querySelector('[aria-current]')).toBeNull()
  })

  describe('anatomy of a row (E-08)', () => {
    const parts = (task: Task): RowParts => ({
      leading: <svg data-testid={`mark-${task.id}`} />,
      title: task.title,
      description: `About ${task.id}`,
      meta: [
        {kind: 'text', text: `Due ${task.id}`, width: 'sm', align: 'end'},
        {kind: 'badge', label: 'Desk'},
      ],
    })
    const slots = (element: Element) => Array.from(element.children).map(child => (child as HTMLElement).dataset.slot)

    it('lays the parts out as leading, title with description, and meta, and names the link by the title', () => {
      render(<List renderRow={parts} rowHref={task => `#/${task.id}`} />)
      const row = entry('Renew licence')
      expect(slots(row).filter(Boolean)).toEqual(expect.arrayContaining(['row-leading', 'content']))
      const content = row.querySelector('[data-slot="content"]')!
      expect(content.querySelector('[data-slot="row-title"]')).toHaveTextContent('Renew licence')
      expect(content.querySelector('[data-slot="row-description"]')).toHaveTextContent('About c')
      const meta = content.querySelector('[data-slot="row-meta"]')!
      expect(slots(meta)).toEqual(['meta-item', 'meta-item'])
      expect(meta.children[0]).toHaveClass('h-6.5', '@md/entry:w-24', '@md/entry:justify-end')
      expect(meta.children[1]).toHaveClass('h-6.5')
      expect(within(row).getByRole('link', {hidden: true})).toHaveAccessibleName('Renew licence')
    })

    it('follows its own width: the row is a container, a wide one keeps title and meta in one line', () => {
      render(<List renderRow={parts} />)
      const row = entry('Renew licence')
      expect(row).toHaveClass('@container/entry')
      const content = row.querySelector('[data-slot="content"]')!
      expect(content).toHaveClass('flex-col', '@md/entry:flex-row')
      expect(content.querySelector('[data-slot="row-title"]')).toHaveClass('line-clamp-2', '@md/entry:line-clamp-1')
    })

    it('shows the direct action as a button only in a wide row; the menu holds it in every width', () => {
      const rowActions = (task: Task): RowActions => ({primary: {id: 'open', label: `Open ${task.id}`, run: () => {}}})
      render(<List renderRow={parts} rowActions={rowActions} />)
      const row = entry('Renew licence')
      expect(within(row).getByRole('button', {name: 'Open c'}).parentElement).toHaveClass('hidden', '@md/entry:inline-flex')
      expect(within(row).getByRole('button', {name: 'More actions'}).parentElement).toHaveClass('inline-flex', '@md/entry:hidden')
    })
  })
})
