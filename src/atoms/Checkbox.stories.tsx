import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState} from 'react'
import {Checkbox, type CheckboxProps} from './Checkbox'
import {FormField} from '../molecules/FormField'
import type {Tone} from '../lib/variants'

const meta: Meta<typeof Checkbox> = {
  title: '04 Atoms/Checkbox',
  component: Checkbox,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof Checkbox>

function Controlled({initial = false, ...props}: Omit<CheckboxProps, 'checked' | 'onChange'> & {initial?: boolean}) {
  const [checked, setChecked] = useState(initial)
  return <Checkbox checked={checked} onChange={setChecked} {...props} />
}

export const Default: Story = {
  render: () => <Controlled label="Send a copy to the project lead" />,
}

export const Checked: Story = {
  render: () => <Controlled initial label="Send a copy to the project lead" />,
}

export const WithDescription: Story = {
  render: () => (
    <Controlled initial label="Billable" description="Entries of this task appear on the next invoice." />
  ),
}

/** `indeterminate` shows a dash: some entries of a group are selected. */
export const Indeterminate: Story = {
  render: () => <Controlled indeterminate label="Select all tasks" description="3 of 8 selected" />,
}

export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      <Controlled label="Unchecked" />
      <Controlled initial label="Checked" />
      <Controlled indeterminate label="Indeterminate" />
      <Controlled disabled label="Disabled" />
      <Controlled disabled initial label="Disabled, checked" />
      <Controlled invalid label="Invalid" description="Accept the terms to continue." />
    </div>
  ),
}

/** Without `label` the control stands alone and takes its name from `aria-label`. */
export const WithoutLabel: Story = {
  name: 'Without label',
  render: () => <Controlled initial aria-label="Mark task as done" />,
}

/** Inside a `FormField` the label of the field names and toggles the control; no `label` of its own. */
export const InFormField: Story = {
  name: 'Inside FormField',
  render: () => (
    <div className="w-[280px]">
      <FormField label="Billable">
        <Controlled initial />
      </FormField>
    </div>
  ),
}

const PRIORITY_TONES: Array<[string, Tone]> = [
  ['Urgent', 'destructive'],
  ['High', 'warning'],
  ['Normal', 'info'],
  ['Low', 'neutral'],
]

/** `shape="round"` with a `tone`: the done toggle of a task in the colour of its priority. */
export const RoundWithTone: Story = {
  name: 'Round with tone',
  render: () => (
    <div className="flex flex-col gap-3">
      {PRIORITY_TONES.map(([label, tone], index) => (
        <Controlled key={tone} initial={index === 1} shape="round" tone={tone} label={`${label} priority`} />
      ))}
      <Controlled shape="round" tone="success" indeterminate label="Indeterminate" />
      <Controlled shape="round" tone="info" disabled label="Disabled" />
    </div>
  ),
}

/** `tone` on the square form. */
export const SquareWithTone: Story = {
  name: 'Square with tone',
  render: () => (
    <div className="flex flex-col gap-3">
      {PRIORITY_TONES.map(([label, tone], index) => (
        <Controlled key={tone} initial={index % 2 === 0} tone={tone} label={label} />
      ))}
    </div>
  ),
}
