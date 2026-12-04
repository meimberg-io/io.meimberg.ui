import {describe, expect, it, vi} from 'vitest'
import {render, screen} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {de} from 'date-fns/locale'
import {DatePicker} from './DatePicker'
import {UiI18nProvider} from '../i18n/context'
import {datePicker as datePickerDe} from '../i18n/de/datePicker'

describe('DatePicker', () => {
  it('has the surface of a field (Select, TextField) as a field and of a pill as a chip', () => {
    const {rerender} = render(<DatePicker value={null} onChange={() => {}} />)
    const trigger = screen.getByRole('button', {name: /Pick a date/})
    expect(trigger).toHaveClass('bg-field', 'border-input', 'hover:border-input-hover')
    expect(trigger).not.toHaveClass('bg-background')
    rerender(<DatePicker value={null} onChange={() => {}} size="md" />)
    expect(screen.getByRole('button', {name: /Pick a date/})).toHaveClass('bg-background')
  })

  it('renders the English default placeholder when value is null', () => {
    render(<DatePicker value={null} onChange={() => {}} />)
    expect(screen.getByText('Pick a date…')).toBeInTheDocument()
  })

  it('prefers the placeholder prop over labels', () => {
    render(
      <DatePicker value={null} onChange={() => {}} placeholder="Due date" labels={{placeholder: 'Ignored'}} />,
    )
    expect(screen.getByText('Due date')).toBeInTheDocument()
  })

  it('renders the formatted value when value is set (YYYY-MM-DD)', () => {
    render(<DatePicker value="2026-05-19" onChange={() => {}} />)
    // formatAbsoluteDate(..., 'list', 'en-US') → "May 19, 2026"
    expect(screen.getByRole('button', {name: /May 19, 2026/})).toBeInTheDocument()
  })

  it('overrides labels via the labels prop', async () => {
    const user = userEvent.setup()
    render(<DatePicker value={null} onChange={() => {}} labels={{today: 'Right now'}} />)
    await user.click(screen.getByRole('button'))
    expect(await screen.findByText('Right now')).toBeInTheDocument()
    expect(screen.getByText('Tomorrow')).toBeInTheDocument()
  })

  it('renders German labels and date format inside a German UiI18nProvider', async () => {
    const user = userEvent.setup()
    render(
      <UiI18nProvider locale="de-DE" dateLocale={de} messages={{datePicker: datePickerDe}}>
        <DatePicker value="2026-05-19" onChange={() => {}} />
      </UiI18nProvider>,
    )
    const trigger = screen.getByRole('button', {name: /19\. Mai 2026/})
    await user.click(trigger)
    expect(await screen.findByText('Heute')).toBeInTheDocument()
    expect(screen.getByText('Nächste Woche')).toBeInTheDocument()
    // Kalender-Caption in date-fns-de: "Mai 2026"
    expect(screen.getByText(/^Mai 2026$/)).toBeInTheDocument()
    // The selected day button is named in German too.
    expect(screen.getByRole('button', {name: /Dienstag, 19 Mai 2026, ausgewählt$/})).toBeInTheDocument()
    expect(screen.queryByRole('button', {name: /, selected$/})).not.toBeInTheDocument()
  })

  it('referenceDate gives the month of an empty picker, the today marker and the shortcuts', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<DatePicker value={null} onChange={onChange} referenceDate={new Date(2026, 4, 12, 15, 30)} />)
    await user.click(screen.getByRole('button'))
    expect(await screen.findByText(/^May 2026$/)).toBeInTheDocument()
    expect(screen.getByRole('button', {name: 'Today, Tuesday, 12 May 2026'})).toBeInTheDocument()
    await user.click(screen.getByText('Tomorrow'))
    expect(onChange).toHaveBeenCalledWith('2026-05-13')
  })

  it('referenceDate marks today in the month of the value', async () => {
    const user = userEvent.setup()
    render(<DatePicker value="2026-05-19" onChange={() => {}} referenceDate={new Date(2026, 4, 12)} />)
    await user.click(screen.getByRole('button'))
    expect(await screen.findByRole('button', {name: 'Today, Tuesday, 12 May 2026'})).toBeInTheDocument()
    expect(screen.getByRole('button', {name: 'Tuesday, 19 May 2026, selected'})).toBeInTheDocument()
  })

  it('names the popover', async () => {
    const user = userEvent.setup()
    render(<DatePicker value={null} onChange={() => {}} />)
    await user.click(screen.getByRole('button'))
    expect(await screen.findByRole('dialog', {name: 'Date'})).toBeInTheDocument()
  })

  it('opens the calendar popover on trigger click', async () => {
    const user = userEvent.setup()
    render(<DatePicker value="2026-05-19" onChange={() => {}} />)
    await user.click(screen.getByRole('button'))
    // react-day-picker rendert <table role="grid">
    expect(await screen.findByRole('grid')).toBeInTheDocument()
  })

  it('calls onChange with YYYY-MM-DD when a day is picked', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<DatePicker value="2026-05-19" onChange={onChange} />)
    await user.click(screen.getByRole('button'))
    // react-day-picker v9 rendert pro Tag einen Button; wir treffen den 20.
    // über den exakten Text.
    const grid = await screen.findByRole('grid')
    const dayButtons = grid.querySelectorAll('button')
    const day20 = Array.from(dayButtons).find(b => {
      const text = b.textContent?.trim()
      return text === '20'
    })
    expect(day20).toBeDefined()
    await user.click(day20!)
    expect(onChange).toHaveBeenCalled()
    const arg = onChange.mock.calls[0][0]
    expect(arg).toMatch(/^\d{4}-\d{2}-20$/)
  })

  it('shows a clear button when allowClear and value is set; fires onChange(null) on click', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<DatePicker value="2026-05-19" onChange={onChange} allowClear />)
    const clearButton = screen.getByRole('button', {name: 'Clear date'})
    await user.click(clearButton)
    expect(onChange).toHaveBeenCalledWith(null)
  })

  it('renders the clear button as a sibling of the trigger and clears by click and keyboard', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<DatePicker value="2026-05-19" onChange={onChange} allowClear />)
    const trigger = screen.getByRole('button', {name: /May 19, 2026/})
    const clearButton = screen.getByRole('button', {name: 'Clear date'})
    expect(trigger.contains(clearButton)).toBe(false)
    expect(trigger.querySelector('[role="button"], button')).toBeNull()

    await user.click(clearButton)
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenLastCalledWith(null)
    expect(screen.queryByRole('grid')).not.toBeInTheDocument()

    await user.tab({shift: true})
    expect(trigger).toHaveFocus()
    await user.tab()
    expect(clearButton).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(onChange).toHaveBeenCalledTimes(2)
    await user.keyboard(' ')
    expect(onChange).toHaveBeenCalledTimes(3)
  })

  it('does not render the clear button when allowClear is false', () => {
    render(<DatePicker value="2026-05-19" onChange={() => {}} />)
    expect(screen.queryByRole('button', {name: 'Clear date'})).not.toBeInTheDocument()
  })

  it('does not render the clear button when value is null', () => {
    render(<DatePicker value={null} onChange={() => {}} allowClear />)
    expect(screen.queryByRole('button', {name: 'Clear date'})).not.toBeInTheDocument()
  })

  it('is disabled when disabled prop is true', () => {
    render(<DatePicker value="2026-05-19" onChange={() => {}} disabled />)
    expect(screen.getByRole('button')).toBeDisabled()
  })

  // Regression: die Calendar-Nav-Chevrons sind `absolute top-0` positioniert.
  // In react-day-picker v9 sitzt die Nav als Sibling des Month (nicht mehr in
  // der Caption wie v8), also muss der `.rdp-root` selbst `position: relative`
  // tragen, sonst hängen sich die Buttons an den nächsten positionierten
  // Vorfahren (Radix PopoverContent) und überlappen die Shortcut-Liste oben.
  it('renders the calendar root as a positioning context for the nav buttons', async () => {
    const user = userEvent.setup()
    render(<DatePicker value="2026-05-19" onChange={() => {}} />)
    await user.click(screen.getByRole('button'))
    const grid = await screen.findByRole('grid')
    const root = grid.closest('.rdp-root')
    expect(root).not.toBeNull()
    expect(root).toHaveClass('relative')
  })

  it('takes the field height without a size, fixes 40 px for lg and 30 px for md', () => {
    const {rerender} = render(<DatePicker value={null} onChange={() => {}} />)
    expect(screen.getByRole('button')).toHaveClass('h-field', 'w-full')
    expect(screen.getByRole('button')).not.toHaveClass('h-10')
    rerender(<DatePicker value={null} onChange={() => {}} size="lg" />)
    expect(screen.getByRole('button')).toHaveClass('h-10', 'w-full')
    rerender(<DatePicker value={null} onChange={() => {}} size="md" />)
    expect(screen.getByRole('button')).toHaveClass('h-7.5', 'w-auto')
  })

  it('passes data-* and aria-* attributes through to the trigger', () => {
    render(<DatePicker value={null} onChange={() => {}} data-testid="due" aria-describedby="hint" />)
    const trigger = screen.getByTestId('due')
    expect(trigger).toHaveAttribute('aria-describedby', 'hint')
  })

  it('prefers an explicit id over the FormField context id', () => {
    render(<DatePicker value={null} onChange={() => {}} id="due-date" />)
    expect(screen.getByRole('button')).toHaveAttribute('id', 'due-date')
  })

  it('names the trigger by its aria-label and then the text it shows, so the name holds what is shown', () => {
    const {rerender} = render(<DatePicker value="2026-05-19" onChange={() => {}} aria-label="Due" />)
    expect(screen.getByRole('button', {name: 'Due May 19, 2026'})).toHaveTextContent('May 19, 2026')
    rerender(<DatePicker value={null} onChange={() => {}} aria-label="Due" />)
    expect(screen.getByRole('button', {name: 'Due Pick a date…'})).toBeInTheDocument()
  })

  it('names the trigger once when its aria-label is the placeholder it shows', () => {
    render(<DatePicker value={null} onChange={() => {}} aria-label="Due" placeholder="Due" />)
    expect(screen.getByRole('button', {name: 'Due'})).toHaveTextContent('Due')
  })

  it('leaves an aria-labelledby as it is', () => {
    render(
      <>
        <span id="due-name">Due date</span>
        <DatePicker value="2026-05-19" onChange={() => {}} aria-labelledby="due-name" />
      </>,
    )
    expect(screen.getByRole('button', {name: 'Due date'})).toHaveAttribute('aria-labelledby', 'due-name')
  })

  it('reads in the text step of the other field triggers at every height (field-shell: body-sm)', () => {
    const {rerender} = render(<DatePicker value={null} onChange={() => {}} aria-label="Due" />)
    const trigger = () => screen.getByRole('button', {name: /^Due/})
    expect(trigger()).toHaveClass('body-sm')
    expect(trigger()).not.toHaveClass('body')
    rerender(<DatePicker value={null} onChange={() => {}} aria-label="Due" size="lg" />)
    expect(trigger()).toHaveClass('body-sm', 'h-10')
    expect(trigger()).not.toHaveClass('body')
    rerender(<DatePicker value={null} onChange={() => {}} aria-label="Due" size="md" />)
    expect(trigger()).toHaveClass('body-sm', 'h-7.5')
  })

  it('takes the form of a chip at `sm`: 26 px, the type of the chips, a chevron while it has nothing to clear', () => {
    const {rerender} = render(<DatePicker value="2026-05-12" onChange={() => {}} aria-label="Due" size="sm" />)
    const trigger = screen.getByRole('button', {name: /^Due/})
    expect(trigger).toHaveClass('h-6.5', 'rounded-control', 'caption')
    expect(trigger.querySelectorAll('svg')).toHaveLength(2)
    rerender(<DatePicker value="2026-05-12" onChange={() => {}} aria-label="Due" size="sm" allowClear />)
    expect(screen.getByRole('button', {name: /^Due/}).querySelectorAll('svg')).toHaveLength(1)
    expect(screen.getByRole('button', {name: 'Clear date'})).toBeInTheDocument()
  })
})
