import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState} from 'react'
import {UiI18nProvider} from '../i18n/context'
import {de} from '../i18n/de'
import {CurrencyField} from './CurrencyField'

const meta: Meta<typeof CurrencyField> = {
  title: '02 Atoms/CurrencyField',
  component: CurrencyField,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof CurrencyField>

function Controlled({
  initial = null,
  ...rest
}: {initial?: number | null} & Partial<React.ComponentProps<typeof CurrencyField>>) {
  const [value, setValue] = useState<number | null>(initial)
  return (
    <div className="flex flex-col gap-2 w-full max-w-xs">
      <CurrencyField aria-label="Amount" currency="EUR" {...rest} value={value} onChange={setValue} />
      <span className="caption text-muted-foreground">value: {JSON.stringify(value)}</span>
    </div>
  )
}

export const Default: Story = {
  render: () => <Controlled />,
}

export const WithValue: Story = {
  render: () => <Controlled initial={1234.5} />,
}

export const Invalid: Story = {
  render: () => <Controlled initial={1234.5} invalid />,
}

export const Disabled: Story = {
  render: () => <Controlled initial={1234.5} disabled />,
}

export const ReadOnly: Story = {
  render: () => <Controlled initial={1234.5} readOnly />,
}

export const GermanNotation: Story = {
  render: () => (
    <UiI18nProvider locale={de.locale} dateLocale={de.dateLocale} messages={de.messages}>
      <Controlled initial={1234.5} />
    </UiI18nProvider>
  ),
}
