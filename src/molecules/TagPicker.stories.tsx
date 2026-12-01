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

function Picker({create = false}: {create?: boolean}) {
  const [options, setOptions] = useState(TAGS)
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

/** With `onCreate`: type a name no tag has, pick its group and add it. */
export const WithCreate: Story = {render: () => <Picker create />}
