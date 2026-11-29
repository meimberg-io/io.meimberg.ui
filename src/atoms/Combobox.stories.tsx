import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState} from 'react'
import {userEvent, within} from 'storybook/test'
import {Combobox, type ComboboxItem} from './Combobox'
import {FormField} from '../molecules/FormField'
import {FormDialog} from '../organisms/FormDialog'
import {Button} from './Button'
import {Boxes, Globe, Inbox, Mail, MessageSquare, Target, Users} from '../particles/icons'

const meta: Meta<typeof Combobox> = {
  title: '02 Atoms/Combobox',
  parameters: {
    docs: {
      description: {
        component:
          'Single select for rich items (label + sub line, custom render slots) with optional search. ' +
          'Radix Popover with an own listbox (`aria-activedescendant`): ↑/↓ skip disabled items, Home/End, Enter selects, ' +
          'Escape/Tab close. Works inside dialogs (portal above the dialog layer). With `groups` the items stand under the heads of their ' +
          'groups; the arrow keys run across them and a search hides a group without a hit.',
      },
    },
  },
}

export default meta
type Story = StoryObj<typeof Combobox>

const PEOPLE: ComboboxItem[] = [
  {id: 'ada', label: 'Ada Lovelace', sub: 'Engineering'},
  {id: 'grace', label: 'Grace Hopper', sub: 'Research'},
  {id: 'alan', label: 'Alan Turing', sub: 'Research', disabled: true},
  {id: 'katherine', label: 'Katherine Johnson', sub: 'Operations'},
  {id: 'margaret', label: 'Margaret Hamilton', sub: 'Engineering'},
]

function BasicDemo({searchable}: {searchable?: boolean}) {
  const [value, setValue] = useState<string | null>(null)
  return (
    <div className="w-80">
      <FormField label="Owner">
        <Combobox
          items={PEOPLE}
          value={value}
          onChange={setValue}
          searchable={searchable}
          leading={<Users className="size-3.5 text-muted-foreground shrink-0" />}
          placeholder="Pick an owner"
        />
      </FormField>
    </div>
  )
}

export const Default: Story = {
  render: () => <BasicDemo />,
}

export const Searchable: Story = {
  render: () => <BasicDemo searchable />,
}

interface Channel extends ComboboxItem {
  icon: typeof Mail
  tint: string
}

const CHANNELS: Channel[] = [
  {id: 'mail', label: 'Mail', sub: 'Shared inbox', icon: Mail, tint: 'bg-sky-500/15 text-sky-500'},
  {id: 'chat', label: 'Chat', sub: 'Team channel', icon: MessageSquare, tint: 'bg-violet-500/15 text-violet-500'},
  {id: 'web', label: 'Web', sub: 'Bookmarks', icon: Globe, tint: 'bg-emerald-500/15 text-emerald-500'},
]

function ChannelRow({item}: {item: Channel}) {
  const Icon = item.icon
  return (
    <>
      <span className={`grid size-7 shrink-0 place-items-center rounded-md ${item.tint}`}>
        <Icon className="size-3.5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block body-sm text-foreground truncate">{item.label}</span>
        <span className="block caption text-muted-foreground truncate">{item.sub}</span>
      </span>
    </>
  )
}

function RichDemo() {
  const [value, setValue] = useState<string | null>('chat')
  return (
    <div className="w-80">
      <FormField label="Channel">
        <Combobox
          items={CHANNELS}
          value={value}
          onChange={setValue}
          searchable
          filterItem={(item, query) => `${item.label} ${item.sub}`.toLowerCase().includes(query.toLowerCase())}
          renderSelected={item => (
            <span className="flex flex-1 items-center gap-2 min-w-0">
              <item.icon className="size-3.5 text-muted-foreground shrink-0" />
              <span className="body-sm font-medium truncate">{item.label}</span>
            </span>
          )}
          renderItem={item => <ChannelRow item={item} />}
        />
      </FormField>
    </div>
  )
}

export const RichItems: Story = {
  name: 'Rich items (renderItem / renderSelected)',
  render: () => <RichDemo />,
}

function EmptyDemo() {
  return (
    <div className="w-80">
      <FormField label="Owner">
        <Combobox items={[]} value={null} onChange={() => {}} />
      </FormField>
    </div>
  )
}

export const Empty: Story = {
  render: () => <EmptyDemo />,
}

// Lang genug, dass die Liste im Dialog scrollt.
const MANY_PEOPLE: ComboboxItem[] = Array.from({length: 40}, (_, i) => ({
  id: `person-${i + 1}`,
  label: `Team member ${i + 1}`,
  sub: ['Engineering', 'Research', 'Operations', 'Design'][i % 4],
}))

function InDialogDemo() {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState<string | null>(null)
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open dialog</Button>
      <FormDialog open={open} onOpenChange={setOpen} title="Assign owner" submitLabel="Save" onSubmit={() => setOpen(false)}>
        <FormField label="Owner">
          <Combobox items={MANY_PEOPLE} value={value} onChange={setValue} searchable />
        </FormField>
      </FormDialog>
    </>
  )
}

export const InsideFormDialog: Story = {
  name: 'Inside FormDialog',
  render: () => <InDialogDemo />,
}

const CITIES: ComboboxItem[] = [
  'Amsterdam', 'Barcelona', 'Copenhagen', 'Dublin', 'Edinburgh', 'Florence', 'Geneva', 'Helsinki', 'Istanbul', 'Lisbon',
].map(name => ({id: name.toLowerCase(), label: name, sub: 'City'}))

/** Fake server: resolves the matching cities after `delay` ms. */
function createFakeLoader(delay: number) {
  return (query: string, signal: AbortSignal) =>
    new Promise<ComboboxItem[]>((resolve, reject) => {
      const timer = setTimeout(
        () => resolve(CITIES.filter(item => String(item.label).toLowerCase().includes(query.trim().toLowerCase()))),
        delay,
      )
      signal.addEventListener('abort', () => {
        clearTimeout(timer)
        reject(new DOMException('Aborted', 'AbortError'))
      })
    })
}

function AsyncDemo({loadItems}: {loadItems: (query: string, signal: AbortSignal) => Promise<ComboboxItem[]>}) {
  const [value, setValue] = useState<string | null>(null)
  const [selected, setSelected] = useState<ComboboxItem | null>(null)
  return (
    <div className="h-80 w-80">
      <FormField label="City">
        <Combobox
          items={[]}
          value={value}
          onChange={(id, item) => {
            setValue(id)
            setSelected(item)
          }}
          selectedItem={selected}
          loadItems={loadItems}
          placeholder="Search cities"
        />
      </FormField>
    </div>
  )
}

export const Async: StoryObj<{delay: number}> = {
  args: {delay: 300},
  argTypes: {delay: {control: {type: 'number'}, description: 'Response time of the fake server in ms.'}},
  render: ({delay}) => <AsyncDemo loadItems={createFakeLoader(delay)} />,
}

async function openList({canvasElement}: {canvasElement: HTMLElement}) {
  await userEvent.click(within(canvasElement).getByRole('combobox'))
}

// Never resolves: the screenshot of the open list shows the loading row.
export const AsyncLoading: Story = {
  play: openList,
  render: () => <AsyncDemo loadItems={() => new Promise<ComboboxItem[]>(() => {})} />,
}

export const AsyncEmpty: Story = {
  play: openList,
  render: () => <AsyncDemo loadItems={async () => []} />,
}

export const AsyncError: Story = {
  play: openList,
  render: () => <AsyncDemo loadItems={() => Promise.reject(new Error('offline'))} />,
}

const TARGET_GROUPS = [
  {id: 'cluster', label: 'Clusters', icon: Boxes},
  {id: 'mission', label: 'Missions', icon: Target},
]

const TARGETS: ComboboxItem[] = [
  {id: 'inbox', label: 'Keep in the inbox', icon: Inbox},
  {id: 'c-valves', label: 'Valves', sub: 'Plant North', group: 'cluster'},
  {id: 'c-gaskets', label: 'Gaskets', sub: 'Plant North', group: 'cluster'},
  {id: 'c-pumps', label: 'Pumps', sub: 'Plant South', group: 'cluster'},
  {id: 'm-shop', label: 'Launch the spare parts shop', sub: 'Plant North', group: 'mission'},
  {id: 'm-returns', label: 'Halve the returns', sub: 'Service', group: 'mission'},
]

function GroupedDemo() {
  const [value, setValue] = useState<string | null>(null)
  return (
    <div className="w-80">
      <FormField label="Move to">
        <Combobox items={TARGETS} groups={TARGET_GROUPS} value={value} onChange={setValue} searchable placeholder="Choose a target" />
      </FormField>
    </div>
  )
}

/** Items in groups, each under its head with its icon; the arrow keys run across the groups. */
export const Grouped: Story = {
  render: () => <GroupedDemo />,
  play: async ({canvasElement}) => {
    await userEvent.click(within(canvasElement).getByRole('combobox'))
  },
}
