import type {Meta, StoryObj} from '@storybook/react-vite'
import {CONTEXT_TINTS} from '../lib/visual-language'
import {ChevronDown} from './icons'
import {ContextTile} from './ContextTile'

const meta: Meta<typeof ContextTile> = {
  title: '03 Particles/ContextTile',
  component: ContextTile,
  parameters: {
    docs: {
      description: {
        component:
          'The mark of a context: a square in its tint with its initials, or its logo (`imageUrl`) in the same square. One form in four sizes: 16 in running text, chip and ' +
          'property, 22 in a row, a menu and a group head, 28 in a card and a page head, 40 for a page. `flush` fills the height ' +
          'of the control it leads. `decorative` beside the context\'s name.',
      },
    },
  },
  args: {tint: 'teal', label: 'Agentur', initials: 'AG', size: 22},
}

export default meta
type Story = StoryObj<typeof ContextTile>

export const Default: Story = {}

/** The four sizes, each for its place. */
export const Sizes: Story = {
  render: () => (
    <div className="flex items-end gap-4">
      {([16, 22, 28, 40] as const).map(size => (
        <figure key={size} className="m-0 flex flex-col items-center gap-1.5 caption text-muted-foreground">
          <ContextTile tint="teal" label="Agentur" initials="AG" size={size} />
          {size}
        </figure>
      ))}
    </div>
  ),
}

/** The eight tints. None is red, orange or yellow: those mean pressure. */
export const Tints: Story = {
  render: () => (
    <div className="flex flex-wrap gap-3">
      {CONTEXT_TINTS.map(tint => (
        <span key={tint} className="inline-flex items-center gap-2 body-sm">
          <ContextTile tint={tint} label={tint} size={22} decorative />
          {tint}
        </span>
      ))}
    </div>
  ),
}

const LOGO =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#111827"/><circle cx="32" cy="32" r="16" fill="none" stroke="#fbbf24" stroke-width="8"/></svg>',
  )

/** A context with a logo shows it instead of tint and initials, in every size and cropped to the square. */
export const WithLogo: Story = {
  render: () => (
    <div className="flex items-end gap-4">
      {([16, 22, 28, 40] as const).map(size => (
        <ContextTile key={size} tint="teal" label="Agentur" imageUrl={LOGO} size={size} />
      ))}
    </div>
  ),
}

/** At the start of a trigger the tile fills its height, square at the edge the trigger rounds. */
export const Flush: Story = {
  render: () => (
    <button type="button" className="inline-flex h-7 items-stretch overflow-hidden rounded-md border border-border bg-card body-sm text-foreground">
      <ContextTile tint="teal" label="Agentur" initials="AG" size={28} flush decorative />
      <span className="inline-flex items-center gap-1.5 px-2.5">
        Agentur
        <ChevronDown aria-hidden className="size-3 text-muted-foreground" />
      </span>
    </button>
  ),
}

/** In running text the tile stands at 16 before the name. */
export const InText: Story = {
  render: () => (
    <p className="body-sm">
      Aus{' '}
      <span className="inline-flex items-center gap-1 align-[-3px]">
        <ContextTile tint="indigo" label="Beratung" size={16} decorative />
        <b>Beratung</b>
      </span>{' '}
      übernommen.
    </p>
  ),
}
