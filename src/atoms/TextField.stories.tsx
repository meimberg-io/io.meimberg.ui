import type {Meta, StoryObj} from '@storybook/react-vite'
import {within} from 'storybook/test'
import {FormField} from '../molecules/FormField'
import {RichTextField} from '../organisms/RichTextField'
import {Search, Loader2} from '../particles/icons'
import {Combobox} from './Combobox'
import {CurrencyField} from './CurrencyField'
import {DatePicker} from './DatePicker'
import {DateRangePicker} from './DateRangePicker'
import {DurationField} from './DurationField'
import {FileField} from '../molecules/FileField'
import {MonthPicker} from './MonthPicker'
import {MultiSelect} from '../molecules/MultiSelect'
import {NumberField} from './NumberField'
import {PercentField} from './PercentField'
import {Select} from './Select'
import {TagInput} from '../molecules/TagInput'
import {TextField} from './TextField'
import {TimeField} from './TimeField'

const meta: Meta<typeof TextField> = {
  title: '04 Atoms/TextField',
  component: TextField,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof TextField>

export const Default: Story = {
  args: {placeholder: 'Project name'},
}

export const Filled: Story = {
  args: {defaultValue: 'Product roadmap', 'aria-label': 'Project name'},
}

export const Disabled: Story = {
  args: {defaultValue: 'Read-only', disabled: true, 'aria-label': 'Project name'},
}

export const WithLeading: Story = {
  args: {
    placeholder: 'Search…',
    leading: <Search width={14} height={14} />,
  },
}

export const WithTrailing: Story = {
  args: {
    defaultValue: 'Checking',
    'aria-label': 'Workspace address',
    trailing: <Loader2 width={14} height={14} className="animate-spin" />,
  },
}

export const WithLeadingAndTrailing: Story = {
  args: {
    placeholder: 'Checking…',
    leading: <Search width={14} height={14} />,
    trailing: <Loader2 width={14} height={14} className="animate-spin" />,
  },
}

export const Textarea: Story = {
  args: {
    as: 'textarea',
    rows: 3,
    placeholder: 'Description…',
  },
}

export const TextareaFilled: Story = {
  args: {
    as: 'textarea',
    rows: 4,
    'aria-label': 'Description',
    defaultValue:
      'A shared workspace for the team to collect tasks, documents and ideas from all the tools we use every day.',
  },
}

export const Invalid: Story = {
  args: {defaultValue: 'PRN 3', 'aria-invalid': true, 'aria-label': 'Code'},
}

/** The focused field with an error: border and ring in the destructive colour, the ring as a second line. */
export const InvalidFocused: Story = {
  args: {defaultValue: 'PRN 3', 'aria-invalid': true, 'aria-label': 'Code'},
  play: async ({canvasElement}) => {
    within(canvasElement).getByRole('textbox', {name: 'Code'}).focus()
  },
}

const GALLERY_OPTIONS = [
  {value: 'open', label: 'Open'},
  {value: 'done', label: 'Done'},
]
const GALLERY_ITEMS = [
  {id: 'ada', label: 'Ada Lovelace'},
  {id: 'alan', label: 'Alan Turing'},
]
const noop = () => {}

/** Every input of the library in its error state, each with the message its `FormField` shows below. */
function InvalidGallery() {
  const message = 'Check this value'
  return (
    <div className="grid max-w-3xl grid-cols-1 gap-4 md:grid-cols-2">
      <FormField label="TextField" error={message}>
        <TextField defaultValue="PRN 3" aria-invalid />
      </FormField>
      <FormField label="TextField as textarea" error={message}>
        <TextField as="textarea" rows={2} defaultValue="Too short" aria-invalid />
      </FormField>
      <FormField label="NumberField" error={message}>
        <NumberField value={-2} onChange={noop} unit="pcs" invalid />
      </FormField>
      <FormField label="CurrencyField" error={message}>
        <CurrencyField value={1200} currency="EUR" onChange={noop} invalid />
      </FormField>
      <FormField label="PercentField" error={message}>
        <PercentField value={1.4} onChange={noop} invalid />
      </FormField>
      <FormField label="DurationField" error={message}>
        <DurationField value={600} onChange={noop} invalid />
      </FormField>
      <FormField label="TimeField" error={message}>
        <TimeField value="25:00" onChange={noop} invalid />
      </FormField>
      <FormField label="Select" error={message}>
        <Select value={null} options={GALLERY_OPTIONS} placeholder="Choose a status" onChange={noop} aria-invalid />
      </FormField>
      <FormField label="Combobox" error={message}>
        <Combobox items={GALLERY_ITEMS} value={null} placeholder="Choose a person" onChange={noop} aria-invalid />
      </FormField>
      <FormField label="MultiSelect" error={message}>
        <MultiSelect items={GALLERY_ITEMS} value={['ada']} onChange={noop} aria-invalid />
      </FormField>
      <FormField label="DatePicker" error={message}>
        <DatePicker value="2026-05-12" onChange={noop} aria-invalid />
      </FormField>
      <FormField label="MonthPicker" error={message}>
        <MonthPicker value="2026-05" onChange={noop} aria-invalid />
      </FormField>
      <FormField label="DateRangePicker" error={message}>
        <DateRangePicker value={{from: '2026-05-04', to: '2026-05-01'}} onChange={noop} aria-invalid />
      </FormField>
      <FormField label="TagInput" error={message}>
        <TagInput value={['open']} options={GALLERY_OPTIONS} onChange={noop} invalid />
      </FormField>
      <FormField label="FileField" error={message}>
        <FileField value={[]} onChange={noop} upload={async files => files.map(file => ({id: file.name, name: file.name, size: file.size}))} invalid />
      </FormField>
      <FormField label="RichTextField" error={message}>
        <RichTextField value="Too short" onChange={noop} minRows={2} invalid />
      </FormField>
    </div>
  )
}

export const ErrorStateOfEveryInput: Story = {
  render: () => <InvalidGallery />,
}
