import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState} from 'react'
import {userEvent, within} from 'storybook/test'
import {MultiSelect} from './MultiSelect'
import type {ComboboxItem} from '../atoms/Combobox'
import {FormField} from './FormField'

const meta: Meta<typeof MultiSelect> = {
  title: '05 Molecules/MultiSelect',
  parameters: {
    docs: {
      description: {
        component:
          'Several values from a list. The trigger shows the selected labels as removable chips, then "+N" beyond `maxVisible`. ' +
          'The popover stays open while toggling and lists the selected items first. Keyboard: ↑/↓ move, Space/Enter toggle, ' +
          'Backspace in an empty search removes the last value, Escape closes. `loadItems` searches against the server.',
      },
    },
  },
}

export default meta
type Story = StoryObj<typeof MultiSelect>

const TEAMS: ComboboxItem[] = [
  {id: 'design', label: 'Design', sub: 'Product'},
  {id: 'engineering', label: 'Engineering', sub: 'Product'},
  {id: 'finance', label: 'Finance', sub: 'Operations'},
  {id: 'legal', label: 'Legal', sub: 'Operations'},
  {id: 'marketing', label: 'Marketing', sub: 'Growth'},
  {id: 'research', label: 'Research', sub: 'Product'},
  {id: 'sales', label: 'Sales', sub: 'Growth'},
]

function Demo({
  initial = [],
  items = TEAMS,
  maxVisible,
  disabled,
}: {
  initial?: string[]
  items?: ComboboxItem[]
  maxVisible?: number
  disabled?: boolean
}) {
  const [value, setValue] = useState<string[]>(initial)
  return (
    <div className="h-80 w-96">
      <FormField label="Teams">
        <MultiSelect
          items={items}
          value={value}
          onChange={setValue}
          maxVisible={maxVisible}
          disabled={disabled}
          placeholder="Pick teams"
          aria-label="Teams"
        />
      </FormField>
    </div>
  )
}

export const Default: Story = {
  render: () => <Demo />,
}

export const WithValues: Story = {
  render: () => <Demo initial={['design', 'research']} />,
}

export const ManyValues: Story = {
  name: 'Many values (overflow +N)',
  render: () => <Demo initial={['design', 'engineering', 'finance', 'legal', 'sales']} />,
}

export const DisabledItems: Story = {
  render: () => (
    <Demo
      initial={['design']}
      items={TEAMS.map(item => (item.id === 'legal' || item.id === 'finance' ? {...item, disabled: true} : item))}
    />
  ),
}

async function openList({canvasElement}: {canvasElement: HTMLElement}) {
  await userEvent.click(within(canvasElement).getByRole('combobox'))
}

// The popover opens on mount of the story, so the accessibility check sees the list.
export const Open: Story = {
  play: openList,
  render: () => <Demo initial={['design']} />,
}

function InFormFieldDemo() {
  const [value, setValue] = useState<string[]>(['design'])
  return (
    <div className="h-80 w-96">
      <FormField label="Teams" description="The label names the field and focuses it on click.">
        <MultiSelect items={TEAMS} value={value} onChange={setValue} placeholder="Pick teams" />
      </FormField>
    </div>
  )
}

export const InFormField: Story = {
  play: openList,
  render: () => <InFormFieldDemo />,
}

export const Disabled: Story = {
  render: () => <Demo initial={['design', 'research']} disabled />,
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

function AsyncDemo({delay}: {delay: number}) {
  const [value, setValue] = useState<string[]>(['geneva'])
  const [loader] = useState(() => createFakeLoader(delay))
  return (
    <div className="h-80 w-96">
      <MultiSelect
        items={[]}
        value={value}
        onChange={setValue}
        loadItems={loader}
        selectedItems={[CITIES[6]]}
        placeholder="Search cities"
        aria-label="Cities"
      />
    </div>
  )
}

export const Async: StoryObj<{delay: number}> = {
  args: {delay: 300},
  argTypes: {delay: {control: {type: 'number'}, description: 'Response time of the fake server in ms.'}},
  render: ({delay}) => <AsyncDemo delay={delay} />,
}
