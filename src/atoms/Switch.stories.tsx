import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState} from 'react'
import {Switch, type SwitchProps} from './Switch'
import {FormField} from '../molecules/FormField'

const meta: Meta<typeof Switch> = {
  title: '02 Atoms/Switch',
  component: Switch,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof Switch>

function Controlled({initial = false, ...props}: Omit<SwitchProps, 'checked' | 'onChange'> & {initial?: boolean}) {
  const [checked, setChecked] = useState(initial)
  return <Switch checked={checked} onChange={setChecked} {...props} />
}

export const Default: Story = {
  render: () => <Controlled label="Waiting for a reply" />,
}

export const Checked: Story = {
  render: () => <Controlled initial label="Waiting for a reply" />,
}

export const WithDescription: Story = {
  render: () => (
    <Controlled initial label="Weekly summary" description="A mail with the open tasks every Monday at 08:00." />
  ),
}

export const Sizes: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      <Controlled initial size="md" label="Size md (default)" />
      <Controlled initial size="sm" label="Size sm" />
      <Controlled size="sm" label="Size sm, off" description="For dense rows." />
    </div>
  ),
}

export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      <Controlled label="Off" />
      <Controlled initial label="On" />
      <Controlled disabled label="Disabled" />
      <Controlled disabled initial label="Disabled, on" />
      <Controlled invalid label="Invalid" description="Turn this on to continue." />
    </div>
  ),
}

/** Without `label` the control stands alone and takes its name from `aria-label`. */
export const WithoutLabel: Story = {
  name: 'Without label',
  render: () => <Controlled initial aria-label="Notifications" />,
}

/** Inside a `FormField` the label of the field names and toggles the control; no `label` of its own. */
export const InFormField: Story = {
  name: 'Inside FormField',
  render: () => (
    <div className="w-[280px]">
      <FormField label="Waiting for a reply">
        <Controlled initial />
      </FormField>
    </div>
  ),
}
