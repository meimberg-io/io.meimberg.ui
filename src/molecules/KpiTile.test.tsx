import {describe, expect, it, vi} from 'vitest'
import {render, screen} from '@testing-library/react'
import {renderZone} from '../internal/collection/test-harness'
import {dependentServiceRequestFields} from '../organisms/collection-story-data'
import {KpiTile, type KpiTone} from './KpiTile'
import {Inbox} from '../particles/icons'
import {UiI18nProvider} from '../i18n/context'
import {kpiTile as kpiTileDe} from '../i18n/de/kpiTile'

const delta = (container: HTMLElement) => container.querySelector('[data-slot="delta"]') as HTMLElement

const baseProps = {
  label: 'OPEN',
  value: 42,
  sparklineValues: [3, 5, 4, 8, 6, 9, 12, 10, 11, 8, 7, 9, 11, 14],
  delta: {value: 4, direction: 'up' as const, isPositive: true},
}

describe('KpiTile', () => {
  it('renders label and value', () => {
    render(<KpiTile {...baseProps} />)
    expect(screen.getByText('OPEN')).toBeInTheDocument()
    expect(screen.getByText('42')).toBeInTheDocument()
  })

  it('renders sublabel when provided', () => {
    render(<KpiTile {...baseProps} sublabel="Tasks" />)
    expect(screen.getByText('Tasks')).toBeInTheDocument()
  })

  it('renders delta with sign', () => {
    const {container} = render(<KpiTile {...baseProps} />)
    const d = delta(container)
    expect(d.textContent).toContain('+4')
    expect(d.textContent).toContain('vs. previous period')
  })

  it('renders flat-delta as placeholder text', () => {
    const {container} = render(
      <KpiTile
        {...baseProps}
        delta={{value: 0, direction: 'flat', isPositive: false}}
      />,
    )
    expect(delta(container).textContent).toContain('—')
  })

  it('renders all tones via data-attribute', () => {
    const tones: KpiTone[] = ['neutral', 'primary', 'success', 'warning', 'info', 'destructive']
    for (const tone of tones) {
      const {unmount} = render(<KpiTile {...baseProps} tone={tone} data-testid="kpi" />)
      expect(screen.getByTestId('kpi').getAttribute('data-tone')).toBe(tone)
      unmount()
    }
  })

  it('skips sparkline when fewer than 2 values', () => {
    const {container} = render(<KpiTile {...baseProps} sparklineValues={[5]} />)
    expect(container.querySelector('polyline')).toBeNull()
  })

  it('accepts string values', () => {
    render(<KpiTile label="Rate" value="87 %" />)
    expect(screen.getByText('87 %')).toBeInTheDocument()
  })

  it('renders without sparkline and without delta (both optional)', () => {
    const {container} = render(<KpiTile label="Projects" value={4} />)
    expect(container.querySelector('svg')).toBeNull()
    expect(container.querySelector('[data-slot="delta"]')).toBeNull()
  })

  it('renders the icon component at 12 px in the tone chip', () => {
    const {container} = render(<KpiTile label="Projects" value={4} icon={Inbox} />)
    const icon = container.querySelector('svg')
    expect(icon).not.toBeNull()
    expect(icon!.getAttribute('class')).toContain('size-3')
    expect(icon!.parentElement!.className).toContain('rounded-md')
  })

  it('accent takes precedence over icon in the chip slot', () => {
    const {container} = render(
      <KpiTile
        label="Tasks"
        value={4}
        icon={Inbox}
        accent={<span data-testid="kpi-accent" />}
      />,
    )
    expect(container.querySelector('[data-testid="kpi-accent"]')).not.toBeNull()
    expect(container.querySelector('svg')).toBeNull()
  })

  it('variant="emphasis" applies the success ring', () => {
    const {container} = render(
      <KpiTile label="Active" value={3} variant="emphasis" />,
    )
    const tile = container.firstElementChild as HTMLElement
    expect(tile.className).toContain('ring-success/30')
    expect(tile.getAttribute('data-variant')).toBe('emphasis')
  })

  it('variant="muted" greys the value and hides the sparkline', () => {
    const {container} = render(
      <KpiTile
        label="Done"
        value={9}
        variant="muted"
        sparklineValues={[1, 2, 3]}
      />,
    )
    expect(container.querySelector('svg')).toBeNull()
    const valueEl = container.querySelector(
      'span.tabular-nums.font-semibold',
    ) as HTMLElement
    expect(valueEl.textContent).toBe('9')
    expect(valueEl.className).toContain('text-muted-foreground')
  })

  it('delta.isPositive defaults to direction==="up"', () => {
    const {container} = render(
      <KpiTile
        label="OPEN"
        value={1}
        delta={{value: 1, direction: 'up'}}
      />,
    )
    expect(delta(container).className).toContain('text-success-text')
  })

  it('labels prop overrides the comparison text', () => {
    const {container} = render(<KpiTile {...baseProps} labels={{comparison: 'vs. last month'}} />)
    expect(delta(container).textContent).toContain('vs. last month')
  })

  it('reads German labels from UiI18nProvider', () => {
    const {container} = render(
      <UiI18nProvider messages={{kpiTile: kpiTileDe}}>
        <KpiTile {...baseProps} />
      </UiI18nProvider>,
    )
    expect(delta(container).textContent).toContain('vs. letzte Woche')
  })

  it('renders children under value and delta', () => {
    const {container} = render(
      <KpiTile {...baseProps}>
        <span data-testid="kpi-bar" />
      </KpiTile>,
    )
    const content = container.querySelector('[data-slot="content"]') as HTMLElement
    expect(content).toContainElement(screen.getByTestId('kpi-bar'))
    expect(content.previousElementSibling).toBe(delta(container))
    expect(content.parentElement).toBe(container.firstElementChild)
  })

  it('renders no content slot without children', () => {
    const {container} = render(<KpiTile {...baseProps} />)
    expect(container.querySelector('[data-slot="content"]')).toBeNull()
  })

  it('shows no accent bar by default', () => {
    const {container} = render(<KpiTile {...baseProps} tone="warning" />)
    expect(container.querySelector('[data-slot="accent-bar"]')).toBeNull()
    expect((container.firstElementChild as HTMLElement).className).not.toContain('overflow-hidden')
  })

  it('accentBar colours a bar on the leading edge with the tone', () => {
    const cases: Array<[KpiTone, string]> = [
      ['neutral', 'bg-muted-foreground/40'],
      ['primary', 'bg-primary'],
      ['success', 'bg-success'],
      ['warning', 'bg-warning'],
      ['info', 'bg-info'],
      ['destructive', 'bg-destructive'],
    ]
    for (const [tone, className] of cases) {
      const {container, unmount} = render(<KpiTile {...baseProps} tone={tone} accentBar />)
      const bar = container.querySelector('[data-slot="accent-bar"]') as HTMLElement
      expect(bar).toHaveClass(className)
      expect(bar).toHaveAttribute('aria-hidden', 'true')
      unmount()
    }
  })

  it('wires no test ids by default and passes data-testid through to the root', () => {
    const {container, rerender} = render(<KpiTile {...baseProps} />)
    expect(container.querySelector('[data-testid]')).toBeNull()
    rerender(<KpiTile {...baseProps} data-testid="revenue-kpi" />)
    expect(screen.getByTestId('revenue-kpi')).toBe(container.firstElementChild)
  })
})

describe('KpiTile as a filter (R-06)', () => {
  const tiles = (
    <>
      <KpiTile label="New" value={12} filter={{field: 'status', value: 'new'}} />
      <KpiTile label="Waiting" value={12} filter={{field: 'status', value: 'waiting'}} />
      <KpiTile label="Billable" value={40} filter={{field: 'billable', value: 'true'}} />
      <KpiTile label="All" value={60} />
    </>
  )

  it('is a plain tile outside of a collection', () => {
    const {container} = render(<KpiTile label="New" value={12} filter={{field: 'status', value: 'new'}} />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(container.firstElementChild).not.toHaveAttribute('aria-pressed')
    expect(container.firstElementChild).not.toHaveAttribute('tabindex')
  })

  it('is a toggle for its filter value inside a collection', async () => {
    const {user, collection} = renderZone(tiles)
    expect(screen.getAllByRole('button')).toHaveLength(3)
    const fresh = screen.getByRole('button', {name: /New/})
    expect(fresh).toHaveAttribute('aria-pressed', 'false')

    await user.click(fresh)
    expect(collection().state.filters).toEqual([{field: 'status', operator: 'in', values: ['new']}])
    expect(fresh).toHaveAttribute('aria-pressed', 'true')

    await user.click(screen.getByRole('button', {name: /Waiting/}))
    expect(collection().state.filters).toEqual([{field: 'status', operator: 'in', values: ['new', 'waiting']}])

    await user.click(fresh)
    expect(collection().state.filters).toEqual([{field: 'status', operator: 'in', values: ['waiting']}])
    expect(fresh).toHaveAttribute('aria-pressed', 'false')
  })

  it('shows the state of the collection and keeps none of its own', () => {
    const {collection} = renderZone(tiles, {initialView: 'open'})
    expect(screen.getByRole('button', {name: /New/})).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', {name: /Waiting/})).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', {name: /Billable/})).toHaveAttribute('aria-pressed', 'false')
    expect(collection().dirty).toBe(false)
  })

  it('toggles with Enter and Space', async () => {
    const {user, collection} = renderZone(tiles)
    const fresh = screen.getByRole('button', {name: /New/})
    expect(fresh).toHaveAttribute('tabindex', '0')
    fresh.focus()
    await user.keyboard('{Enter}')
    expect(collection().state.filters).toHaveLength(1)
    await user.keyboard(' ')
    expect(collection().state.filters).toEqual([])
  })

  it('sets a single value for a boolean field', async () => {
    const {user, collection} = renderZone(tiles)
    const billable = screen.getByRole('button', {name: /Billable/})
    await user.click(billable)
    expect(collection().state.filters).toEqual([{field: 'billable', operator: 'is', values: ['true']}])
    expect(billable).toHaveAttribute('aria-pressed', 'true')
    await user.click(billable)
    expect(collection().state.filters).toEqual([])
  })

  it('removes the filter that depends on its field', async () => {
    const {user, collection} = renderZone(<KpiTile label="Workplace" value={9} filter={{field: 'team', value: 'workplace'}} />, {
      fields: dependentServiceRequestFields,
      initialState: {filters: [{field: 'team', operator: 'in', values: ['infrastructure']}, {field: 'owner', operator: 'in', values: ['p-03']}]},
    })
    await user.click(screen.getByRole('button', {name: /Workplace/}))
    expect(collection().state.filters).toEqual([{field: 'team', operator: 'in', values: ['infrastructure', 'workplace']}])
  })

  it('is a plain tile for a field the collection does not have', () => {
    renderZone(<KpiTile label="Gone" value={1} filter={{field: 'gone', value: 'x'}} />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('keeps the filter binding with children and an accent bar', async () => {
    const {user, collection} = renderZone(
      <KpiTile label="New" value={12} tone="info" accentBar filter={{field: 'status', value: 'new'}}>
        <span>12 of 60</span>
      </KpiTile>,
    )
    const tile = screen.getByRole('button', {name: /New/})
    await user.click(screen.getByText('12 of 60'))
    expect(collection().state.filters).toEqual([{field: 'status', operator: 'in', values: ['new']}])
    expect(tile).toHaveAttribute('aria-pressed', 'true')
  })

  it('calls the handlers of the caller, which can hold the toggle back', async () => {
    const onClick = vi.fn((event: {preventDefault: () => void}) => event.preventDefault())
    const {user, collection} = renderZone(<KpiTile label="New" value={12} filter={{field: 'status', value: 'new'}} onClick={onClick} />)
    await user.click(screen.getByRole('button', {name: /New/}))
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(collection().state.filters).toEqual([])
  })

  it('lets its label wrap into a second line before it cuts it, and its sparkline yield width first', () => {
    const {container} = render(<KpiTile label="Überfällige Aufträge" value={2} sparklineValues={[1, 3, 2, 4]} />)
    const label = screen.getByTitle('Überfällige Aufträge')
    expect(label).toHaveClass('line-clamp-2', 'break-words')
    expect(label).not.toHaveClass('truncate')
    const sparkline = container.querySelector<HTMLElement>('[data-slot="sparkline"]')!
    // Between 40 and 70 px, taking what the label leaves; dropped in a tile whose content is narrower than 8rem.
    expect(sparkline).toHaveClass('min-w-10', 'max-w-[70px]', 'flex-1', 'basis-0', '@max-[8rem]/kpi:hidden')
    expect(sparkline.querySelector('svg')).toHaveClass('w-full')
    expect(container.firstElementChild).toHaveClass('@container/kpi')
  })
})

