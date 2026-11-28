import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState} from 'react'
import {Checkbox, type CheckboxProps} from './Checkbox'
import {FormField} from '../molecules/FormField'

const meta: Meta<typeof Checkbox> = {
  title: '02 Atoms/Checkbox',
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
