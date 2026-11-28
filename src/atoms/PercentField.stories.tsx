import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState} from 'react'
import {UiI18nProvider} from '../i18n/context'
import {de} from '../i18n/de'
import {PercentField} from './PercentField'

const meta: Meta<typeof PercentField> = {
  title: '02 Atoms/PercentField',
  component: PercentField,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof PercentField>

function Controlled({
  initial = null,
  ...rest
}: {initial?: number | null} & Partial<React.ComponentProps<typeof PercentField>>) {
  const [value, setValue] = useState<number | null>(initial)
  return (
    <div className="flex flex-col gap-2 w-full max-w-xs">
      <PercentField aria-label="Discount" decimals={1} {...rest} value={value} onChange={setValue} />
      <span className="caption text-muted-foreground">value: {JSON.stringify(value)}</span>
    </div>
  )
}

export const Default: Story = {
  render: () => <Controlled />,
}

export const WithValue: Story = {
  render: () => <Controlled initial={0.25} />,
}

export const Invalid: Story = {
  render: () => <Controlled initial={0.25} invalid />,
}

export const Disabled: Story = {
  render: () => <Controlled initial={0.25} disabled />,
}

export const ReadOnly: Story = {
  render: () => <Controlled initial={0.25} readOnly />,
}

export const GermanNotation: Story = {
  render: () => (
    <UiI18nProvider locale={de.locale} dateLocale={de.dateLocale} messages={de.messages}>
      <Controlled initial={0.255} />
    </UiI18nProvider>
  ),
}
