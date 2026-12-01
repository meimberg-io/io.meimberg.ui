import {describe, expect, it, vi} from 'vitest'
import {render, screen} from '@testing-library/react'
import {renderZone} from '../internal/collection/test-harness'
import {dependentServiceRequestFields} from '../organisms/collection-story-data'
import {defineFields} from '../lib/fields'
import {KpiTile, type KpiTone} from './KpiTile'
import {Inbox} from '../particles/icons'
import {UiI18nProvider} from '../i18n/context'
import {UiLinkProvider} from '../hooks/link-context'
import type {AnchorHTMLAttributes} from 'react'
import {kpiTile as kpiTileDe} from '../i18n/de/kpiTile'

const delta = (container: HTMLElement) => container.querySelector('[data-slot="delta"]') as HTMLElement

const baseProps = {
  label: 'OPEN',
  value: 42,
  sparklineValues: [3, 5, 4, 8, 6, 9, 12, 10, 11, 8, 7, 9, 11, 14],
  delta: {value: 4, direction: 'up' as const, isPositive: true},
}

describe('KpiTile', () => {
  describe('with href', () => {
    it('is one link through the link component of the providers, named by label and value', () => {
      const AppLink = (props: AnchorHTMLAttributes<HTMLAnchorElement> & {href: string}) => <a data-app-link="" {...props} />
      render(
        <UiLinkProvider linkComponent={AppLink}>
          <KpiTile label="Inbox" value={68} href="/inbox" icon={Inbox} />
        </UiLinkProvider>,
      )
      const link = screen.getByRole('link', {name: /inbox.*68/i})
      expect(link).toHaveAttribute('href', '/inbox')
      expect(link).toHaveAttribute('data-app-link')
      expect(link.className).toContain('hover:line-strong')
      expect(screen.queryByRole('button')).toBeNull()
    })

    it('takes a link component of its own', () => {
      const Own = (props: AnchorHTMLAttributes<HTMLAnchorElement> & {href: string}) => <a data-own="" {...props} />
      render(<KpiTile label="Open" value={3} href="/todo" linkComponent={Own} />)
      expect(screen.getByRole('link')).toHaveAttribute('data-own')
    })
  })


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

  it('renders the icon component at 14 px in the colour of the tone, without a box', () => {
    const {container} = render(<KpiTile label="Projects" value={4} icon={Inbox} />)
    const icon = container.querySelector('svg')
    expect(icon).not.toBeNull()
    expect(icon!.getAttribute('class')).toContain('size-3.5')
    expect(icon!.parentElement!.className).not.toContain('rounded-md')
    expect(icon!.parentElement!.className).toContain('text-')
  })

  it('accent takes precedence over icon in the same place', () => {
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
    expect(tile.className).toContain('ring-halo')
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
      ['neutral', 'mark-neutral'],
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

  it('without a value means all: pressed while its field carries no filter, a click clears the field', async () => {
    const {user, collection} = renderZone(
      <>
        <KpiTile label="All" value={60} filter={{field: 'status'}} />
        <KpiTile label="New" value={12} filter={{field: 'status', value: 'new'}} />
      </>,
      {initialState: {filters: [{field: 'status', operator: 'notIn', values: ['done']}, {field: 'billable', operator: 'is', values: ['true']}]}},
    )
    const all = screen.getByRole('button', {name: /All/})
    expect(all).toHaveAttribute('aria-pressed', 'false')
    await user.click(all)
    // Every condition on the field goes, of any operator; the filters of other fields stay.
    expect(collection().state.filters).toEqual([{field: 'billable', operator: 'is', values: ['true']}])
    expect(all).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByRole('button', {name: /New/}))
    expect(all).toHaveAttribute('aria-pressed', 'false')
    await user.click(all)
    expect(collection().state.filters).toEqual([{field: 'billable', operator: 'is', values: ['true']}])
    // Pressed again, it stays pressed: "all" is no toggle.
    await user.click(all)
    expect(all).toHaveAttribute('aria-pressed', 'true')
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

describe('KpiTile figure', () => {
  describe('with a field definition', () => {
    interface Order {
      hoursSold: number
      hoursBooked: number
      value: number
    }
    const figures = defineFields<Order>([
      {
        id: 'hoursLeft',
        label: 'Hours left',
        type: 'duration',
        value: order => order.hoursSold - order.hoursBooked,
        thresholds: [{to: 0, tone: 'destructive'}],
      },
      {id: 'value', label: 'Order value', type: 'currency', currency: 'EUR', decimals: 0},
      {id: 'utilisation', label: 'Utilisation', type: 'percent', thresholds: [{from: 0.9, tone: 'warning'}]},
      {id: 'hoursBooked', label: 'Hours booked', type: 'number', tone: (value, order) => (order !== undefined && value > order.hoursSold ? 'destructive' : undefined)},
    ])
    const figure = (id: string) => figures.find(field => field.id === id)!
    const order: Order = {hoursSold: 600, hoursBooked: 690, value: 48000}
    const valueOf = (container: HTMLElement) => container.querySelector('[data-slot="value"]') as HTMLElement

    it('takes label, format and tone from the field and the value from the row', () => {
      const {container} = render(<KpiTile field={figure('hoursLeft')} row={order} data-testid="kpi" />)
      expect(screen.getByText('Hours left')).toBeInTheDocument()
      expect(valueOf(container)).toHaveTextContent('-1:30')
      expect(screen.getByTestId('kpi')).toHaveAttribute('data-tone', 'destructive')
      expect(valueOf(container)).toHaveClass('text-destructive-text')
    })

    it('formats currency and percent in the locale of the provider', () => {
      const {container: currency} = render(
        <UiI18nProvider locale="de-DE">
          <KpiTile field={figure('value')} value={48000} />
        </UiI18nProvider>,
      )
      expect(valueOf(currency).textContent).toBe('48.000\u00a0€')
      const {container: percent} = render(
        <UiI18nProvider locale="de-DE">
          <KpiTile field={figure('utilisation')} value={0.95} data-testid="share" />
        </UiI18nProvider>,
      )
      expect(valueOf(percent).textContent).toMatch(/^95\s?%$/)
      expect(screen.getByTestId('share')).toHaveAttribute('data-tone', 'warning')
    })

    it('hands the row to a tone function of the field', () => {
      render(<KpiTile field={figure('hoursBooked')} row={order} data-testid="kpi" />)
      expect(screen.getByTestId('kpi')).toHaveAttribute('data-tone', 'destructive')
    })

    it('lets an explicit label and tone win over the field', () => {
      const {container} = render(<KpiTile field={figure('hoursLeft')} row={order} label="Left" tone="info" data-testid="kpi" />)
      expect(screen.getByText('Left')).toBeInTheDocument()
      expect(screen.getByTestId('kpi')).toHaveAttribute('data-tone', 'info')
      expect(valueOf(container)).toHaveClass('text-info-text')
    })

    it('stays neutral and shows the empty mark without a value', () => {
      const {container} = render(<KpiTile field={figure('value')} value={null} data-testid="kpi" />)
      expect(valueOf(container)).toHaveTextContent('–')
      expect(screen.getByTestId('kpi')).toHaveAttribute('data-tone', 'neutral')
      expect(valueOf(container)).toHaveClass('text-foreground')
    })
  })

  it('colours the value in the readable text colour of its tone', () => {
    const tones: [KpiTone, string][] = [
      ['neutral', 'text-foreground'],
      ['primary', 'text-primary-text'],
      ['success', 'text-success-text'],
      ['warning', 'text-warning-text'],
      ['info', 'text-info-text'],
      ['destructive', 'text-destructive-text'],
    ]
    for (const [tone, token] of tones) {
      const {container, unmount} = render(<KpiTile label="Open" value={3} tone={tone} />)
      expect(container.querySelector('[data-slot="value"]')).toHaveClass(token)
      unmount()
    }
    const {container} = render(<KpiTile label="Open" value={3} tone="warning" variant="muted" />)
    expect(container.querySelector('[data-slot="value"]')).toHaveClass('text-muted-foreground')
  })

  it('wraps a sublabel that does not fit below the value instead of cutting it', () => {
    const {container} = render(<KpiTile label="Planned" value="120:00" sublabel="of 140:00 sold" />)
    const sublabel = container.querySelector('[data-slot="sublabel"]') as HTMLElement
    expect(sublabel).toHaveTextContent('of 140:00 sold')
    expect(sublabel).not.toHaveClass('truncate')
    expect(sublabel).toHaveClass('min-w-0', 'break-words')
    expect(sublabel.parentElement).toHaveClass('flex-wrap')
  })
})

describe('KpiTile of a percent field shown as a bar', () => {
  const figures = defineFields<{share: number; load: number}>([
    {id: 'share', label: 'Done', type: 'percent', display: 'bar', thresholds: [{from: 0.9, tone: 'success'}]},
    {id: 'load', label: 'Load', type: 'percent', basis: 'percent', display: 'bar'},
  ])

  it('shows the bar under the value, filled by the share in the tone of the value', () => {
    const {container} = render(<KpiTile field={figures[0]!} row={{share: 0.95, load: 0}} />)
    expect(container.querySelector('[data-slot="value"]')).toHaveTextContent('95%')
    const bar = container.querySelector<HTMLElement>('[data-slot="bar"]')!
    expect(bar.querySelector<HTMLElement>('[data-slot="percent-bar-fill"]')!.style.width).toBe('95%')
    expect(bar.querySelector('[data-slot="percent-bar-fill"]')).toHaveClass('bg-success')
    expect(bar.querySelector('[data-slot="percent-bar-track"]')).toHaveAttribute('aria-hidden', 'true')
  })

  it('reads a percent of basis percent and stays full above 100 %', () => {
    const {container} = render(<KpiTile field={figures[1]!} value={130} />)
    expect(container.querySelector<HTMLElement>('[data-slot="percent-bar-fill"]')!.style.width).toBe('100%')
  })

  it('shows no bar for a percent field without display bar or without a value', () => {
    const plain = defineFields<{share: number}>([{id: 'share', label: 'Done', type: 'percent'}])[0]!
    const {container, rerender} = render(<KpiTile field={plain} value={0.5} />)
    expect(container.querySelector('[data-slot="bar"]')).toBeNull()
    rerender(<KpiTile field={figures[0]!} value={null} />)
    expect(container.querySelector('[data-slot="bar"]')).toBeNull()
  })
})
