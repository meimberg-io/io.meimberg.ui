import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState} from 'react'
import {userEvent, within} from 'storybook/test'
import type {FieldOption} from '../lib/fields'
import {FormField} from '../molecules/FormField'
import {TagInput} from './TagInput'

const meta: Meta<typeof TagInput> = {
  title: '02 Atoms/TagInput',
  parameters: {
    docs: {
      description: {
        component:
          'Free tags with suggestions (gap 39), the input of a `multiSelect` field with `create` or `input: "tags"`. Each value is a removable chip; ' +
          'the list suggests the options that match the text and, with `onCreate`, offers to create a new one. Keyboard: ↑/↓ move, Enter adds or ' +
          'creates, Backspace in an empty input removes the last tag, Escape closes the list.',
      },
    },
  },
}

export default meta
type Story = StoryObj<typeof TagInput>

const TAGS: FieldOption[] = [
  {value: 'urgent', label: 'Urgent'},
  {value: 'billing', label: 'Billing'},
  {value: 'bug', label: 'Bug'},
  {value: 'customer', label: 'Customer request'},
  {value: 'design', label: 'Design'},
  {value: 'docs', label: 'Documentation'},
]

function Demo({initial = [], creatable = true, disabled, invalid}: {initial?: string[]; creatable?: boolean; disabled?: boolean; invalid?: boolean}) {
  const [value, setValue] = useState<string[]>(initial)
  const [options, setOptions] = useState(TAGS)
  return (
    <div className="h-80 w-96">
      <FormField label="Tags" description={creatable ? 'Type a new word and press Enter to create it.' : undefined}>
        <TagInput
          value={value}
          onChange={setValue}
          options={options}
          disabled={disabled}
          invalid={invalid}
          onCreate={
            creatable
              ? async label => {
                  const option = {value: label.toLowerCase().replace(/\s+/g, '-'), label}
                  setOptions(previous => [...previous, option])
                  return option
                }
              : undefined
          }
        />
      </FormField>
    </div>
  )
}

export const Default: Story = {
  render: () => <Demo />,
}

export const WithValues: Story = {
  render: () => <Demo initial={['urgent', 'billing', 'customer']} />,
}

// The list opens on mount of the story, so the accessibility check sees it.
export const Suggestions: Story = {
  play: async ({canvasElement}) => {
    await userEvent.type(within(canvasElement).getByRole('combobox'), 'u')
  },
  render: () => <Demo initial={['billing']} />,
}

export const CreateNew: Story = {
  play: async ({canvasElement}) => {
    await userEvent.type(within(canvasElement).getByRole('combobox'), 'Release')
  },
  render: () => <Demo />,
}

/** The app refuses words with a space: Enter on "Big launch" shows the message until the next keystroke. */
function FailingCreateDemo() {
  const [value, setValue] = useState<string[]>(['urgent'])
  return (
    <div className="h-80 w-96">
      <FormField label="Tags" description="Tags are single words.">
        <TagInput value={value} onChange={setValue} options={TAGS} onCreate={async label => (label.includes(' ') ? null : {value: label.toLowerCase(), label})} />
      </FormField>
    </div>
  )
}

export const CreateFails: Story = {
  play: async ({canvasElement}) => {
    await userEvent.type(within(canvasElement).getByRole('combobox'), 'Big launch{Enter}')
  },
  render: () => <FailingCreateDemo />,
}

export const WithoutCreate: Story = {
  render: () => <Demo creatable={false} initial={['design']} />,
}

export const Invalid: Story = {
  render: () => <Demo initial={['urgent']} invalid />,
}

export const Disabled: Story = {
  render: () => <Demo initial={['urgent', 'docs']} disabled />,
}
