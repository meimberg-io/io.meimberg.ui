import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState} from 'react'
import {UiI18nProvider} from '../i18n/context'
import {de} from '../i18n/de'
import {TimeField} from './TimeField'

const meta: Meta<typeof TimeField> = {
  title: '04 Atoms/TimeField',
  component: TimeField,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof TimeField>

function Controlled({
  initial = null,
  ...rest
}: {initial?: string | null} & Partial<React.ComponentProps<typeof TimeField>>) {
  const [value, setValue] = useState<string | null>(initial)
  return (
    <div className="flex flex-col gap-2 w-full max-w-xs">
      <TimeField aria-label="Start time" {...rest} value={value} onChange={setValue} />
      <span className="caption text-muted-foreground">value: {JSON.stringify(value)}</span>
    </div>
  )
}

export const Default: Story = {
  render: () => <Controlled />,
}

export const WithValue: Story = {
  render: () => <Controlled initial={'09:30'} />,
}

export const Invalid: Story = {
  render: () => <Controlled initial={'09:30'} invalid />,
}

export const Disabled: Story = {
  render: () => <Controlled initial={'09:30'} disabled />,
}

export const ReadOnly: Story = {
  render: () => <Controlled initial={'09:30'} readOnly />,
}

export const GermanNotation: Story = {
  render: () => (
    <UiI18nProvider locale={de.locale} dateLocale={de.dateLocale} messages={de.messages}>
      <Controlled initial={'09:30'} />
    </UiI18nProvider>
  ),
}
