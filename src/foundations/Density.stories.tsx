// Foundations/Density — the two tiers, comfortable and compact
// (src/particles/tokens/density.css). The same markup renders in both; only
// `data-density` on a parent differs.

import {useState} from 'react'
import type {Meta, StoryObj} from '@storybook/react-vite'
import {DatePicker} from '../atoms/DatePicker'
import {Select} from '../atoms/Select'
import {TextField} from '../atoms/TextField'
import {Table, TableBody, TableCell, TableHead, TableHeader, TableRow} from '../ui/table'
import {PageHeader, Section} from './_Swatch'

const meta = {
  title: '01 Particles/Tokens/Density',
  parameters: {layout: 'padded'},
} satisfies Meta

export default meta

type Story = StoryObj

const ROWS = [
  {id: 'A-1041', title: 'Renew support contract', owner: 'Dana Whitfield', hours: '12.5'},
  {id: 'A-1042', title: 'Migrate the archive', owner: 'Jonas Reiter', hours: '40.0'},
  {id: 'A-1043', title: 'Review access rights', owner: 'Mira Okafor', hours: '6.0'},
]

const STATUS_OPTIONS = [
  {value: 'open', label: 'Open'},
  {value: 'done', label: 'Done'},
]

function Sample() {
  const [status, setStatus] = useState<string | null>(null)
  const [date, setDate] = useState<string | null>(null)
  return (
    <div className="flex flex-col gap-density">
      <div className="flex max-w-sm flex-col gap-density">
        <TextField aria-label="Search" placeholder="Field height follows the tier" />
        <Select
          aria-label="Status"
          value={status}
          onChange={setStatus}
          options={STATUS_OPTIONS}
          placeholder="Pick a status"
        />
        <DatePicker value={date} onChange={setDate} />
      </div>
      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Id</TableHead>
              <TableHead>Title</TableHead>
              <TableHead>Owner</TableHead>
              <TableHead className="text-right">Hours</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ROWS.map(row => (
              <TableRow key={row.id}>
                <TableCell>{row.id}</TableCell>
                <TableCell>{row.title}</TableCell>
                <TableCell>{row.owner}</TableCell>
                <TableCell className="text-right tabular-nums">{row.hours}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

export const Tiers: Story = {
  render: () => (
    <div style={{maxWidth: 900}}>
      <PageHeader
        title="Density"
        lead="Two tiers. Set data-density on any element and everything inside follows. Compact moves a field or a row from 40 to 32 px; it never creates a size between the steps of the control scale."
      />
      <Section title="Comfortable" hint="The default: data-density is not set.">
        <Sample />
      </Section>
      <Section title="Compact" hint='data-density="compact" on the wrapper.'>
        <div data-density="compact">
          <Sample />
        </div>
      </Section>
    </div>
  ),
}
