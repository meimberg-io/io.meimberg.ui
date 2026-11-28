import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState} from 'react'
import {SearchInput, type SearchInputSize} from './SearchInput'
import {Button} from './Button'
import {IconButton} from './IconButton'
import {MoreVertical, SlidersHorizontal} from '../particles/icons'

const meta: Meta<typeof SearchInput> = {
  title: '02 Atoms/SearchInput',
  component: SearchInput,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof SearchInput>

function Controlled({
  initial = '',
  placeholder,
  debounceMs,
  size,
}: {initial?: string; placeholder?: string; debounceMs?: number; size?: SearchInputSize}) {
  const [value, setValue] = useState(initial)
  return (
    <div className="flex flex-col gap-2 w-full max-w-sm">
      <SearchInput value={value} onChange={setValue} placeholder={placeholder} debounceMs={debounceMs} size={size} />
      <span className="caption text-muted-foreground">value: {JSON.stringify(value)}</span>
    </div>
  )
}

export const Empty: Story = {
  render: () => <Controlled placeholder="Search…" />,
}

export const Filled: Story = {
  render: () => <Controlled initial="Quarterly report" placeholder="Search…" />,
}

export const CustomPlaceholder: Story = {
  render: () => <Controlled placeholder="Search documents…" />,
}

export const Debounced: Story = {
  render: () => <Controlled placeholder="Search (300ms debounce)…" debounceMs={300} />,
}

/** `xs`: borderless 26 px toolbar look — sits in the row of pills of a `Toolbar`. */
export const SizeXs: Story = {
  name: 'Size xs (toolbar)',
  render: () => <Controlled size="xs" placeholder="Search" />,
}

export const SizeXsFilled: Story = {
  name: 'Size xs, filled',
  render: () => <Controlled size="xs" initial="report" placeholder="Search" />,
}

function ToolbarRow() {
  const [value, setValue] = useState('')
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">
      <Button size="xs" variant="outline" icon={SlidersHorizontal}>
        Filter
      </Button>
      <div className="ml-auto flex shrink-0 items-center gap-3">
        <SearchInput size="xs" value={value} onChange={setValue} placeholder="Search tasks" />
        <IconButton size="xs" aria-label="More actions">
          <MoreVertical />
        </IconButton>
      </div>
    </div>
  )
}

/**
 * `xs` in a toolbar-like flex row, inside a group that is as wide as its
 * content. From `md` up it is 200 px wide; below it keeps a content width of
 * 9rem instead of shrinking to its padding. Switch the Storybook viewport to
 * see it.
 */
export const SizeXsInToolbarRow: Story = {
  name: 'Size xs in a toolbar row',
  render: () => <ToolbarRow />,
}
