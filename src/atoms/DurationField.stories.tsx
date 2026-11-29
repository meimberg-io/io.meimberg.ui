import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState} from 'react'
import {UiI18nProvider} from '../i18n/context'
import {de} from '../i18n/de'
import {DurationField} from './DurationField'

const meta: Meta<typeof DurationField> = {
  title: '04 Atoms/DurationField',
  component: DurationField,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof DurationField>

function Controlled({
  initial = null,
  ...rest
}: {initial?: number | null} & Partial<React.ComponentProps<typeof DurationField>>) {
  const [value, setValue] = useState<number | null>(initial)
  return (
    <div className="flex flex-col gap-2 w-full max-w-xs">
      <DurationField aria-label="Duration" {...rest} value={value} onChange={setValue} />
      <span className="caption text-muted-foreground">value: {JSON.stringify(value)}</span>
    </div>
  )
}

export const Default: Story = {
  render: () => <Controlled />,
}

export const WithValue: Story = {
  render: () => <Controlled initial={90} />,
}

export const Invalid: Story = {
  render: () => <Controlled initial={90} invalid />,
}

export const Disabled: Story = {
  render: () => <Controlled initial={90} disabled />,
}

export const ReadOnly: Story = {
  render: () => <Controlled initial={90} readOnly />,
}

export const GermanNotation: Story = {
  render: () => (
    <UiI18nProvider locale={de.locale} dateLocale={de.dateLocale} messages={de.messages}>
      <Controlled initial={90} />
    </UiI18nProvider>
  ),
}
