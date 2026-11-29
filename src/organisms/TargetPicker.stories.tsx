import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState} from 'react'
import {expect, userEvent, within} from 'storybook/test'
import {Boxes, FolderOpen, FolderPlus, Inbox, Target} from '../particles/icons'
import {TargetPicker, type TargetPickerSingleProps, type TargetPickerTarget} from './TargetPicker'

const meta: Meta<TargetPickerSingleProps> = {
  title: '04 Organisms/TargetPicker',
  component: TargetPicker,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Choose a target among records of several groups, e.g. where to move an entry. A search filters the targets, each group stands ' +
          'under its head with icon and count, every target is a tile with the icon of its group. The data is that of a `reference` field ' +
          '(`FieldReference` with `group` and `description`, `FieldReferenceGroup`), whose input lists the same groups. Single choice runs ' +
          '`onChoose` at once and keeps the tile busy while it runs; `selection="multiple"` toggles and the dialog acts on the ids. One tile ' +
          'is in the tab order, the arrow keys move between tiles by rows, arrow down in the search moves into them.',
      },
    },
  },
}
export default meta

type Story = StoryObj<typeof meta>

const GROUPS = [
  {id: 'cluster', label: 'Clusters', icon: Boxes},
  {id: 'mission', label: 'Missions', icon: Target},
  {id: 'folder', label: 'Folders', icon: FolderOpen},
]

const TARGETS: TargetPickerTarget[] = [
  {id: 'inbox', label: 'Keep in the inbox', description: 'Decide later', icon: Inbox},
  {id: 'c-valves', label: 'Valves', description: 'Plant North · 14 entries', group: 'cluster'},
  {id: 'c-gaskets', label: 'Gaskets', description: 'Plant North · 6 entries', group: 'cluster'},
  {id: 'c-pumps', label: 'Pumps', description: 'Plant South · 9 entries', group: 'cluster'},
  {id: 'c-seals', label: 'Shaft seals', group: 'cluster', disabled: 'Already here'},
  {id: 'm-shop', label: 'Launch the spare parts shop', description: 'Sales · 3 open', group: 'mission'},
  {id: 'm-returns', label: 'Halve the returns', description: 'Service · 5 open', group: 'mission'},
  {id: 'f-offers', label: 'Offers 2026', description: 'Sales', group: 'folder'},
  {id: 'f-audits', label: 'Supplier audits', description: 'Purchasing', group: 'folder'},
]

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))

function Single() {
  const [moved, setMoved] = useState<string | null>(null)
  return (
    <div className="flex max-w-3xl flex-col gap-3">
      <TargetPicker
        aria-label="Move to"
        targets={TARGETS}
        groups={GROUPS}
        value="c-seals"
        onChoose={async target => {
          await wait(800)
          setMoved(target.label)
        }}
        actions={[{id: 'new-folder', label: 'New folder', icon: FolderPlus, run: () => window.alert('The app opens its own dialog here.')}]}
      />
      <p className="caption text-muted-foreground">{moved === null ? 'Choose a target.' : `Moved to ${moved}.`}</p>
    </div>
  )
}

/** Choosing runs at once; the tile is busy while the move runs. The current place is locked with its reason. */
export const Default: Story = {
  render: () => <Single />,
}

function SeveralDemo() {
  const [value, setValue] = useState<string[]>(['c-valves'])
  return (
    <div className="flex max-w-3xl flex-col gap-3">
      <TargetPicker aria-label="Add to" selection="multiple" targets={TARGETS.filter(target => target.group !== undefined)} groups={GROUPS} value={value} onValueChange={setValue} />
      <p className="caption text-muted-foreground tabular-nums">{value.length} chosen</p>
    </div>
  )
}

/** Several targets toggle; the dialog around acts on the ids, e.g. "Add (2)". */
export const Several: Story = {
  render: () => <SeveralDemo />,
}

/** The search keeps the groups and hides those without a hit; the count is announced. */
export const Searching: Story = {
  render: () => <Single />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement)
    await userEvent.type(canvas.getByRole('textbox'), 'plant')
    await expect(canvas.queryByRole('group', {name: 'Missions'})).not.toBeInTheDocument()
  },
}

/** Nothing matches the search. */
export const NoMatch: Story = {
  render: () => <Single />,
  play: async ({canvasElement}) => {
    await userEvent.type(within(canvasElement).getByRole('textbox'), 'turbine')
  },
}

/** The targets load: placeholder tiles stand in their place. */
export const Loading: Story = {
  args: {targets: [], groups: GROUPS, loading: true, searchable: true, onChoose: () => {}},
}

/** There is no target at all; the action to create one stays. */
export const Empty: Story = {
  args: {targets: [], groups: GROUPS, onChoose: () => {}, actions: [{id: 'new-folder', label: 'New folder', icon: FolderPlus, run: () => {}}]},
}

/** In a narrow container the tiles stand in one column. */
export const Narrow: Story = {
  render: () => (
    <div className="w-[22rem]">
      <TargetPicker aria-label="Move to" targets={TARGETS} groups={GROUPS} onChoose={() => {}} />
    </div>
  ),
}
