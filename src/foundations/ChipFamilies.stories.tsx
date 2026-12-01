// 01 Tokens/Chip families — the one chip form and the families built from it (E-12): the filter chip, the choice
// trigger, the value chip and the button. All are 28 px high with a 1 px border, 12 px / 500, 10 px padding, 7 px
// between parts, a 14 px icon and the rounding of a control.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState, type ReactNode} from 'react'
import {Button} from '../atoms/Button'
import {Chip} from '../atoms/Chip'
import {Select} from '../atoms/Select'
import {CHIP_ADD, CHIP_WELL_TILE} from '../internal/chip-form'
import {ChipButton, ChipText} from '../internal/field-chip'
import {ContextTile} from '../particles/ContextTile'
import {Flame, Folder, Inbox, Users} from '../particles/icons'
import {BadgeDot} from '../particles/BadgeDot'
import {PageHeader} from './_Swatch'

const meta = {
  title: '01 Tokens/Chip families',
  parameters: {layout: 'padded'},
} satisfies Meta

export default meta

type Story = StoryObj

function Row({label, children}: {label: string; children: ReactNode}) {
  return (
    <div className="grid grid-cols-[10rem_1fr] items-center gap-4 border-b border-border py-3">
      <span className="caption text-muted-foreground">{label}</span>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  )
}

/** A toggle: off is white with a border, on is tinted in the colour of its meaning. */
export const FilterChips: Story = {
  render: () => (
    <div className="max-w-3xl">
      <PageHeader title="Filter chip" lead="A toggle (aria-pressed). The tint carries the meaning: pressure for priority and due, primary otherwise, neutral for a scope switch." />
      <Row label="Off">
        <Chip>Open</Chip>
        <Chip icon={Flame}>Urgent</Chip>
        <Chip leading={<BadgeDot className="text-pressure-1" />}>High</Chip>
      </Row>
      <Row label="On">
        <Chip active>Open</Chip>
        <Chip active icon={Flame} className="aria-pressed:tint-pressure-1">Urgent</Chip>
        <Chip active tone="neutral">Only current</Chip>
      </Row>
      <Row label="With count">
        <Chip count={12}>Open</Chip>
        <Chip active count={3}>Mine</Chip>
        <Chip active icon={Flame} count={8} className="aria-pressed:tint-pressure-2">High</Chip>
      </Row>
      <Row label="Removable condition">
        <Chip prefix="Status:" onRemove={() => {}}>Open</Chip>
        <Chip tone="neutral" onRemove={() => {}}>Mine</Chip>
      </Row>
    </div>
  ),
}

function Choice({leading, value, label}: {leading?: ReactNode; value: string; label: string}) {
  const [current, setCurrent] = useState<string | null>(value)
  return (
    <Select.Root value={current} onValueChange={setCurrent}>
      <Select.Trigger variant="pill" aria-label={label} leading={leading}>
        {label}
      </Select.Trigger>
      <Select.Content>
        <Select.ClearItem>{label}</Select.ClearItem>
        <Select.Item value={value}>{label}</Select.Item>
      </Select.Content>
    </Select.Root>
  )
}

/** A button that opens a menu: a square well flush at the left, the value, a faint chevron. */
export const ChoiceTriggers: Story = {
  render: () => (
    <div className="max-w-3xl">
      <PageHeader title="Choice trigger" lead="The well is 26 × 26 inside the 28 px control and never shrinks. It holds a context tile or an icon on a sunken surface." />
      <Row label="Without a well">
        <Choice value="status" label="Status" />
      </Row>
      <Row label="With an icon">
        <Choice value="team" label="Team" leading={<Select.TriggerIcon><Users /></Select.TriggerIcon>} />
        <Choice value="folder" label="Folder" leading={<Select.TriggerIcon><Folder /></Select.TriggerIcon>} />
      </Row>
      <Row label="With a tile">
        <Choice value="atelier" label="Atelier" leading={<ContextTile tint="teal" label="Atelier" flush decorative className={CHIP_WELL_TILE} />} />
        <Choice value="office" label="Office" leading={<ContextTile tint="sand" label="Office" flush decorative className={CHIP_WELL_TILE} />} />
      </Row>
    </div>
  ),
}

/** The chip of a record's head: editable, read-only, and the place that adds a value. */
export const ValueChips: Story = {
  render: () => (
    <div className="max-w-3xl">
      <PageHeader title="Value chip" lead="Editable is white with a border and the chevron or check; read-only is sunken without a border; add is dashed." />
      <Row label="Editable">
        <ChipButton leading={<Folder aria-hidden />}>Project</ChipButton>
        <ChipButton empty>Choose …</ChipButton>
        <ChipButton pressed>Done</ChipButton>
        <ChipButton pressed={false}>Done</ChipButton>
      </Row>
      <Row label="Read-only">
        <ChipText leading={<Inbox aria-hidden />}>Inbox</ChipText>
        <ChipText onRemove={() => {}} removeLabel="Remove">Mine</ChipText>
      </Row>
      <Row label="Add">
        <ChipButton className={CHIP_ADD} chevron={false}>Add value</ChipButton>
      </Row>
    </div>
  ),
}

/** The button stays the one near-black action; it shares the radius of a control. */
export const Buttons: Story = {
  render: () => (
    <div className="max-w-3xl">
      <PageHeader title="Button" lead="One primary near-black action per page. Same 6 px rounding as every control; with a border a count stands as a flush compartment." />
      <Row label="xs">
        <Button size="xs">Save</Button>
        <Button size="xs" variant="outline">Cancel</Button>
        <Button size="xs" variant="ghost">More</Button>
      </Row>
    </div>
  ),
}
