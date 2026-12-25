import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState} from 'react'
import type {FieldOption} from '../lib/fields'
import {TagPicker} from './TagPicker'

const GROUPS = [
  {id: 'topic', label: 'Topic'},
  {id: 'marker', label: 'Marker'},
  {id: 'external', label: 'External'},
]

const TAGS: FieldOption[] = [
  {value: 'research', label: 'Research', tint: 'olive', group: 'topic'},
  {value: 'shopping', label: 'Shopping', tint: 'olive', group: 'topic'},
  {value: 'webdesign', label: 'Webdesign', tint: 'olive', group: 'topic'},
  {value: 'critical', label: 'Mission Critical', tint: 'plum', group: 'marker'},
  {value: 'bug', label: 'bug', tint: 'sand', group: 'external'},
  {value: 'design', label: 'design', tint: 'sand', group: 'external'},
  {value: 'infrastructure', label: 'infrastructure', tint: 'sand', group: 'external'},
]

const meta: Meta<typeof TagPicker> = {
  title: '04 Molecules/TagPicker',
  component: TagPicker,
  parameters: {
    docs: {
      description: {
        component:
          'The one way to choose tags, in a form and in a filter: a search, then the tags of each group under its head, side by side ' +
          'in their tints; a chosen one carries a check. While the search finds no tag of that name, the foot adds one to a group of `createIn`.',
      },
    },
  },
}

export default meta
type Story = StoryObj<typeof TagPicker>

const COLOURED: FieldOption[] = [
  {value: 'critical', label: 'Critical', color: '#e31a1c'},
  {value: 'paid', label: 'Paid', color: '#33a02c'},
  {value: 'unpaid', label: 'Unpaid', color: '#ff7f00'},
  {value: 'plain', label: 'Without a colour'},
]

function Picker({create = false, tags = TAGS}: {create?: boolean; tags?: FieldOption[]}) {
  const [options, setOptions] = useState(tags)
  const [value, setValue] = useState<string[]>(['critical'])
  return (
    <div className="w-72 rounded-card border border-border bg-popover p-2">
      <TagPicker
        options={options}
        groups={GROUPS}
        value={value}
        onToggle={entry => setValue(current => (current.includes(entry) ? current.filter(item => item !== entry) : [...current, entry]))}
        createIn={['topic', 'marker']}
        onCreate={
          create
            ? (label, group) => {
                const option: FieldOption = {value: label.toLowerCase(), label, group, tint: group === 'marker' ? 'plum' : 'olive'}
                setOptions(current => [...current, option])
                return option
              }
            : undefined
        }
      />
    </div>
  )
}

export const Default: Story = {render: () => <Picker />}

/** Tags that bring a `color` from the system they come from show it as a dot. */
export const WithColours: Story = {render: () => <Picker tags={COLOURED} />}

/** With `onCreate`: type a name no tag has, pick its group and add it. */
export const WithCreate: Story = {render: () => <Picker create />}
