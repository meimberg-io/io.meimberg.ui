import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState} from 'react'
import {SelectableTile} from './SelectableTile'
import {Cloud, Handshake, Landmark, Star, Zap} from '../particles/icons'

const meta: Meta = {
  title: '03 Molecules/SelectableTile',
  component: SelectableTile,
  parameters: {layout: 'centered'},
}
export default meta

type Story = StoryObj

function Demo({initial = false}: {initial?: boolean}) {
  const [active, setActive] = useState(initial)
  return (
    <div style={{width: 180}}>
      <SelectableTile
        label="Cloud"
        glyph={<Cloud className="size-5" aria-hidden />}
        glyphBackground="hsl(220 100% 96%)"
        glyphColor="hsl(220 100% 40%)"
        active={active}
        onClick={() => setActive(v => !v)}
      />
    </div>
  )
}

export const Inactive: Story = {
  render: () => <Demo />,
}

export const Active: Story = {
  render: () => <Demo initial />,
}

export const Disabled: Story = {
  render: () => (
    <div style={{width: 180}}>
      <SelectableTile
        label="Coming soon"
        glyph={<Star className="size-5" aria-hidden />}
        active={false}
        onClick={() => {}}
        disabled
        title="Not available yet"
      />
    </div>
  ),
}

export const WithoutBrandColor: Story = {
  render: () => (
    <div style={{width: 180}}>
      <SelectableTile
        label="Automation"
        glyph={<Zap className="size-5" aria-hidden />}
        active={false}
        onClick={() => {}}
      />
    </div>
  ),
}

/** `description` is a second line under the label, muted and cut off with an ellipsis. */
export const WithDescription: Story = {
  name: 'With description',
  render: function Render() {
    const [active, setActive] = useState(true)
    return (
      <div style={{width: 220}}>
        <SelectableTile
          label="Cloud"
          description="3 undertakings · 12 open"
          glyph={<Cloud className="size-5" aria-hidden />}
          active={active}
          onClick={() => setActive(value => !value)}
        />
      </div>
    )
  },
}

/**
 * With `href` each tile is a link through the link component of the providers, e.g. a switcher between areas that
 * are pages of their own; `active` marks the current page with `aria-current="page"`.
 */
export const AsLinks: Story = {
  name: 'As links',
  render: () => (
    <nav aria-label="Areas" className="grid w-[460px] grid-cols-3 gap-2">
      <SelectableTile href="#cloud" label="Cloud" description="3 open" glyph={<Cloud className="size-5" aria-hidden />} active />
      <SelectableTile href="#sales" label="Sales" description="5 open" glyph={<Handshake className="size-5" aria-hidden />} active={false} />
      <SelectableTile href="#office" label="Office" description="None open" glyph={<Landmark className="size-5" aria-hidden />} active={false} disabled />
    </nav>
  ),
}
