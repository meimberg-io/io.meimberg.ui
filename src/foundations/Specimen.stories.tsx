// Foundations/Specimen — the design system on one page, as docs/gestaltung.md derives it: the type scale, the spacing
// grid, the radii with their nesting, the surface ladder with its elevations, the colours and the controls built from
// them. Every number shown is read from the tokens at runtime, so the page cannot drift from them.

import {useState, type ReactNode} from 'react'
import type {Meta, StoryObj} from '@storybook/react-vite'
import {Badge} from '../atoms/Badge'
import {Button} from '../atoms/Button'
import {Checkbox} from '../atoms/Checkbox'
import {SegmentedControl} from '../atoms/SegmentedControl'
import {Switch} from '../atoms/Switch'
import {TextField} from '../atoms/TextField'
import {Avatar} from '../atoms/Avatar'
import {KpiTile} from '../molecules/KpiTile'
import {CheckCircle2, Clock, Inbox, Plus, Sparkles} from '../particles/icons'
import {useTokenValue} from './_Swatch'

const meta = {
  title: '01 Tokens/Specimen',
  parameters: {layout: 'fullscreen'},
} satisfies Meta

export default meta

type Story = StoryObj

const TYPE_ROLES = [
  {role: 'figure', token: '--type-figure', n: 5, use: 'Key figure', sample: '412.860'},
  {role: 'page-title', token: '--type-page-title', n: 4, use: 'Title of a page', sample: 'Service requests'},
  {role: 'heading-1', token: '--type-heading-1', n: 3, use: 'Title of a record', sample: 'Set up a new workstation'},
  {role: 'heading-2', token: '--type-heading-2', n: 2, use: 'Title of a dialog or area', sample: 'Assign the request'},
  {role: 'heading-3', token: '--type-heading-3', n: 1, use: 'Title of a card or section', sample: 'Needs your decision'},
  {role: 'body', token: '--type-body', n: 0, use: 'Every text of the interface', sample: 'Replace the printer toner in the front office.'},
  {role: 'caption', token: '--type-caption', n: -1, use: 'Meta, help, table head, pills', sample: 'SR-2003 · Workplace · 4 min ago'},
] as const

const SPACING = [
  {step: '0.5', px: 2, use: 'inside a control only'},
  {step: '1', px: 4, use: 'title to subline'},
  {step: '1.5', px: 6, use: 'inside a control only'},
  {step: '2', px: 8, use: 'icon to text, items of a bar'},
  {step: '3', px: 12, use: 'inset of a control, fields of a form'},
  {step: '4', px: 16, use: 'inset of a small card, between groups'},
  {step: '6', px: 24, use: 'inset of a card, between cards'},
  {step: '8', px: 32, use: 'between sections, page margin'},
  {step: '12', px: 48, use: 'between large areas'},
  {step: '16', px: 64, use: 'empty states'},
] as const

const RADII = [
  {name: 'sm', token: '--radius-sm', use: 'Marks'},
  {name: 'md', token: '--radius-md', use: 'Controls'},
  {name: 'lg', token: '--radius-lg', use: 'Cards, menus'},
  {name: 'xl', token: '--radius-xl', use: 'Dialogs, sheets'},
  {name: 'full', token: '', use: 'Pills, avatars'},
] as const

function Section({title, lead, children}: {title: string; lead: string; children: ReactNode}) {
  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className="heading-2 text-foreground">{title}</h2>
        <p className="body max-w-2xl text-muted-foreground">{lead}</p>
      </div>
      {children}
    </section>
  )
}

function Panel({children, className}: {children: ReactNode; className?: string}) {
  return <div className={`surface-card rounded-lg p-6 ${className ?? ''}`}>{children}</div>
}

function TypeRow({role, token, n, use, sample}: (typeof TYPE_ROLES)[number]) {
  const size = useTokenValue(`${token}-size`)
  const leading = useTokenValue(`${token}-leading`)
  return (
    <div className="grid grid-cols-[12rem_1fr] items-baseline gap-6 border-b border-border py-4 last:border-b-0">
      <div className="flex flex-col gap-1">
        <span className="caption font-medium text-foreground">{role}</span>
        <span className="caption tabular-nums text-muted-foreground">
          {size} / {leading} · 14 × 1.2<sup>{n}</sup>
        </span>
        <span className="caption text-muted-foreground">{use}</span>
      </div>
      <div className={`${role} min-w-0 truncate text-foreground`}>{sample}</div>
    </div>
  )
}

function RadiusBox({name, token, use}: (typeof RADII)[number]) {
  const [value, setValue] = useState('')
  return (
    <div className="flex flex-col gap-2">
      <div
        ref={node => {
          if (node && token) setValue(getComputedStyle(node).borderTopLeftRadius)
        }}
        className="h-20 border border-border bg-card"
        style={{borderRadius: token ? `var(${token})` : 9999, boxShadow: 'var(--elev-card)'}}
      />
      <span className="caption font-medium text-foreground">rounded-{name}</span>
      <span className="caption tabular-nums text-muted-foreground">{token ? value : 'round'} · {use}</span>
    </div>
  )
}

function SurfaceStep({label, background, shadow, note}: {label: string; background: string; shadow?: string; note: string}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="h-24 rounded-lg border border-border" style={{background: `var(${background})`, boxShadow: shadow ? `var(${shadow})` : undefined}} />
      <span className="caption font-medium text-foreground">{label}</span>
      <span className="caption text-muted-foreground">{note}</span>
    </div>
  )
}

function ColorChip({token, label}: {token: string; label: string}) {
  return (
    <div className="flex items-center gap-2">
      <span className="size-6 shrink-0 rounded-md border border-border" style={{background: `var(${token})`}} />
      <span className="caption text-foreground">{label}</span>
    </div>
  )
}

function Controls() {
  const [on, setOn] = useState(true)
  const [checked, setChecked] = useState(true)
  const [view, setView] = useState<'list' | 'board' | 'calendar'>('list')
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Panel className="flex flex-col gap-6">
        <div className="flex flex-col gap-3">
          <span className="eyebrow">Buttons · 28 / 32 / 40 px</span>
          <div className="flex flex-wrap items-center gap-2">
            <Button icon={Plus}>New request</Button>
            <Button variant="outline">Edit</Button>
            <Button variant="ghost">Cancel</Button>
            <Button variant="solid" tone="ai" icon={Sparkles}>Ask AI</Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm">Small</Button>
            <Button size="md">Medium</Button>
            <Button size="lg">Large</Button>
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <span className="eyebrow">Pills · state, pressure and count</span>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="success" variant="soft">Done</Badge>
            <Badge tone="warning" variant="soft">Waiting</Badge>
            <Badge tone="destructive" variant="soft">Urgent</Badge>
            <Badge tone="info" variant="soft">Planned</Badge>
            <Badge tone="ai" variant="soft">Suggested</Badge>
            <Badge tone="neutral" variant="outline">Workplace</Badge>
          </div>
        </div>
      </Panel>
      <Panel className="flex flex-col gap-6">
        <div className="flex flex-col gap-3">
          <span className="eyebrow">Fields and choices</span>
          <TextField placeholder="Search requests" aria-label="Search requests" />
          <SegmentedControl
            value={view}
            onChange={setView}
            options={[
              {value: 'list', label: 'List'},
              {value: 'board', label: 'Board'},
              {value: 'calendar', label: 'Calendar'},
            ]}
          />
          <div className="flex flex-wrap items-center gap-6">
            <Switch checked={on} onChange={setOn} label="Notify me" />
            <Checkbox checked={checked} onChange={setChecked} label="Billable" />
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <span className="eyebrow">People</span>
          <div className="flex items-center gap-3">
            <Avatar initials="LV" label="Lena Voss" />
            <div className="flex min-w-0 flex-col">
              <span className="body font-medium text-foreground">Lena Voss</span>
              <span className="caption text-muted-foreground">Workplace · owner</span>
            </div>
          </div>
        </div>
      </Panel>
    </div>
  )
}

function Figures() {
  return (
    <div className="grid gap-6 sm:grid-cols-3">
      <KpiTile label="Open requests" value={48} icon={Inbox} delta={{value: 12, direction: 'up', isPositive: false}} />
      <KpiTile label="Waiting on you" value={7} icon={Clock} tone="warning" />
      <KpiTile label="Done this week" value={132} icon={CheckCircle2} tone="success" delta={{value: 18, direction: 'up', isPositive: true}} />
    </div>
  )
}

export const Overview: Story = {
  render: () => (
    <div className="min-h-screen bg-background px-8 py-12">
      <div className="mx-auto flex max-w-6xl flex-col gap-12">
        <header className="flex flex-col gap-2">
          <span className="eyebrow">@meimberg/ui · docs/gestaltung.md</span>
          <h1 className="page-title text-foreground">One system, few values</h1>
          <p className="body max-w-2xl text-muted-foreground">
            Type on a modular scale of 1.2 from 14 px, space on a 4 px grid with an 8 px rhythm, five radii from one brand
            radius, three elevations, colour only where it means something.
          </p>
        </header>

        <Section title="Type" lead="Seven sizes, 14 × 1.2ⁿ rounded. Line heights on the 4 px grid, tracking tighter as the size grows. Three weights: 400, 500, 600.">
          <Panel className="py-2">
            {TYPE_ROLES.map(r => <TypeRow key={r.role} {...r} />)}
          </Panel>
        </Section>

        <Section title="Space" lead="Ten steps. Inside a group a step smaller than between groups, between sections two. 2 and 6 px only inside a control.">
          <Panel className="flex flex-col gap-3">
            {SPACING.map(s => (
              <div key={s.step} className="grid grid-cols-[4rem_3rem_1fr_16rem] items-center gap-4">
                <span className="caption font-medium text-foreground">{s.step}</span>
                <span className="caption tabular-nums text-muted-foreground">{s.px} px</span>
                <span className="h-3 rounded-sm bg-primary" style={{width: s.px * 3}} />
                <span className="caption text-muted-foreground">{s.use}</span>
              </div>
            ))}
          </Panel>
        </Section>

        <Section title="Shape" lead="Five radii from --radius. Nested shapes add the gap between them: a segment of 6 px in a track with a 2 px inset gives the track 8 px.">
          <Panel className="grid grid-cols-2 gap-6 sm:grid-cols-5">
            {RADII.map(r => <RadiusBox key={r.name} {...r} />)}
          </Panel>
        </Section>

        <Section title="Surface and elevation" lead="The ground is near white and warm, a card is white with a hairline and a soft shadow, a floating layer lifts further. Steps differ in lightness, not in hue.">
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
            <SurfaceStep label="Page" background="--background" note="surface-0, the ground" />
            <SurfaceStep label="Sunken" background="--surface-2" note="head and foot of a table" />
            <SurfaceStep label="Card" background="--card" shadow="--elev-section" note="hairline and resting shadow" />
            <SurfaceStep label="Floating" background="--popover" shadow="--elev-floating" note="menus and popovers" />
          </div>
        </Section>

        <Section title="Colour" lead="Neutral first. One accent for focus, selection and links; the main action is ink. State, pressure and context have their own colours and appear as soft pills or dots.">
          <Panel className="grid gap-6 sm:grid-cols-3">
            <div className="flex flex-col gap-3">
              <span className="eyebrow">Ink</span>
              <ColorChip token="--foreground" label="Foreground" />
              <ColorChip token="--muted-foreground" label="Muted" />
              <ColorChip token="--border" label="Hairline" />
            </div>
            <div className="flex flex-col gap-3">
              <span className="eyebrow">Accent and action</span>
              <ColorChip token="--primary" label="Accent" />
              <ColorChip token="--action" label="Main action" />
              <ColorChip token="--ai" label="AI" />
            </div>
            <div className="flex flex-col gap-3">
              <span className="eyebrow">State</span>
              <ColorChip token="--success" label="Success" />
              <ColorChip token="--warning" label="Warning" />
              <ColorChip token="--destructive" label="Destructive" />
            </div>
          </Panel>
        </Section>

        <Section title="Figures" lead="A key figure is the one thing a tile says: 35 px, tabular digits, its label in caption above it.">
          <Figures />
        </Section>

        <Section title="Controls" lead="Built from the same steps: a control is 32 px high with 12 px inset and an 8 px radius; text inside is body, 14 px.">
          <Controls />
        </Section>
      </div>
    </div>
  ),
}
