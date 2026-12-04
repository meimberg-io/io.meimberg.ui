import {createRef} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {screen} from '@testing-library/react'
import {renderWithUi} from '../testing'
import {FormField} from '../molecules/FormField'
import {Checkbox} from './Checkbox'

describe('Checkbox', () => {
  it('renders a checkbox named by its label and reports the next value', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Checkbox checked={false} onChange={onChange} label="Billable" />)
    const box = screen.getByRole('checkbox', {name: 'Billable'})
    expect(box).not.toBeChecked()
    await user.click(box)
    expect(onChange).toHaveBeenCalledWith(true)
  })

  it('reports false when a checked box is clicked', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Checkbox checked onChange={onChange} label="Billable" />)
    expect(screen.getByRole('checkbox')).toBeChecked()
    await user.click(screen.getByRole('checkbox'))
    expect(onChange).toHaveBeenCalledWith(false)
  })

  it('toggles by a click on the label and by Space', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Checkbox checked={false} onChange={onChange} label="Billable" />)
    await user.click(screen.getByText('Billable'))
    expect(onChange).toHaveBeenCalledTimes(1)
    screen.getByRole('checkbox').focus()
    await user.keyboard(' ')
    expect(onChange).toHaveBeenCalledTimes(2)
    expect(onChange).toHaveBeenLastCalledWith(true)
  })

  it('wires the label with htmlFor and the description with aria-describedby', () => {
    renderWithUi(<Checkbox checked={false} onChange={() => {}} label="Billable" description="Appears on the invoice." />)
    const box = screen.getByRole('checkbox', {name: 'Billable'})
    expect(screen.getByText('Billable')).toHaveAttribute('for', box.id)
    expect(box).toHaveAccessibleDescription('Appears on the invoice.')
  })

  it('keeps an aria-describedby of the caller next to the description', () => {
    renderWithUi(
      <>
        <span id="extra">Extra help.</span>
        <Checkbox checked={false} onChange={() => {}} label="Billable" description="Appears on the invoice." aria-describedby="extra" />
      </>,
    )
    expect(screen.getByRole('checkbox')).toHaveAccessibleDescription('Extra help. Appears on the invoice.')
  })

  it('indeterminate reports mixed, shows the dash and a click reports true', async () => {
    const onChange = vi.fn()
    const {user, container} = renderWithUi(<Checkbox checked={false} indeterminate onChange={onChange} label="All tasks" />)
    const box = screen.getByRole('checkbox', {name: 'All tasks'})
    expect(box).toHaveAttribute('aria-checked', 'mixed')
    expect(box).toHaveAttribute('data-state', 'indeterminate')
    expect(container.querySelector('.lucide-minus')).not.toBeNull()
    await user.click(box)
    expect(onChange).toHaveBeenCalledWith(true)
  })

  it('shows no dash when it is not indeterminate', () => {
    const {container} = renderWithUi(<Checkbox checked onChange={() => {}} label="All tasks" />)
    expect(container.querySelector('.lucide-minus')).toBeNull()
  })

  it('disabled blocks the change and mutes the label', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Checkbox checked={false} onChange={onChange} label="Billable" disabled />)
    expect(screen.getByRole('checkbox')).toBeDisabled()
    await user.click(screen.getByText('Billable'))
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByText('Billable').className).toContain('cursor-not-allowed')
  })

  it('invalid sets aria-invalid', () => {
    const {rerender} = renderWithUi(<Checkbox checked={false} onChange={() => {}} label="Terms" invalid />)
    expect(screen.getByRole('checkbox')).toHaveAttribute('aria-invalid', 'true')
    rerender(<Checkbox checked={false} onChange={() => {}} label="Terms" />)
    expect(screen.getByRole('checkbox')).not.toHaveAttribute('aria-invalid')
  })

  it('without a label renders the control alone and takes aria-label, data attributes and the ref', () => {
    const ref = createRef<HTMLButtonElement>()
    const {container} = renderWithUi(
      <Checkbox ref={ref} checked={false} onChange={() => {}} aria-label="Mark as done" data-testid="done" className="ml-2" />,
    )
    const box = screen.getByRole('checkbox', {name: 'Mark as done'})
    expect(screen.getByTestId('done')).toBe(box)
    expect(ref.current).toBe(box)
    expect(container.querySelector('label')).toBeNull()
    expect(container.querySelector('[data-slot="checkbox-field"]')).toBeNull()
    expect(box.parentElement).toHaveClass('ml-2')
  })

  it('className goes to the outermost element when there is a label', () => {
    const {container} = renderWithUi(<Checkbox checked={false} onChange={() => {}} label="Billable" className="mt-4" />)
    const field = container.querySelector('[data-slot="checkbox-field"]')!
    expect(field).toHaveClass('mt-4')
    expect(screen.getByRole('checkbox').parentElement).not.toHaveClass('mt-4')
  })

  it('an own id wins over the generated one', () => {
    renderWithUi(<Checkbox id="billable" checked={false} onChange={() => {}} label="Billable" />)
    expect(screen.getByRole('checkbox')).toHaveAttribute('id', 'billable')
    expect(screen.getByText('Billable')).toHaveAttribute('for', 'billable')
  })

  it('inside a FormField the label of the field names and toggles it, without a second label', async () => {
    const onChange = vi.fn()
    const {user, container} = renderWithUi(
      <FormField label="Billable">
        <Checkbox checked={false} onChange={onChange} />
      </FormField>,
    )
    expect(container.querySelectorAll('label')).toHaveLength(1)
    const box = screen.getByRole('checkbox', {name: 'Billable'})
    await user.click(screen.getByText('Billable'))
    expect(onChange).toHaveBeenCalledWith(true)
    expect(box).toHaveAttribute('id', screen.getByText('Billable').getAttribute('for'))
  })

  it('is square without a tint by default', () => {
    renderWithUi(<Checkbox checked={false} onChange={() => {}} aria-label="Done" />)
    const box = screen.getByRole('checkbox')
    expect(box).toHaveClass('rounded-[4.5px]', 'border-[1.5px]', 'border-control-line', 'data-[state=checked]:bg-control-checked')
    expect(box).not.toHaveClass('rounded-full')
  })

  it('shape="round" draws a circle and tone colours border and fill', () => {
    renderWithUi(<Checkbox checked onChange={() => {}} aria-label="Done" shape="round" tone="warning" />)
    const box = screen.getByRole('checkbox', {name: 'Done'})
    expect(box).toHaveClass('rounded-full', 'tint-warning', 'border-warning', 'fill-tinted', 'data-[state=checked]:bg-warning')
    expect(box).not.toHaveClass('rounded-[4.5px]', 'border-[1.5px]', 'border-control-line', 'data-[state=checked]:bg-control-checked')
    expect(box.parentElement).toHaveAttribute('data-shape', 'round')
    expect(box.parentElement).toHaveAttribute('data-tone', 'warning')
  })

  it('a neutral tone fills in the muted foreground; the dash follows the tone', () => {
    const {container} = renderWithUi(<Checkbox checked={false} indeterminate onChange={() => {}} aria-label="Some" tone="neutral" />)
    expect(screen.getByRole('checkbox')).toHaveClass('border-muted-foreground', 'data-[state=indeterminate]:bg-muted-foreground')
    expect(container.querySelector('.lucide-minus')).toHaveClass('text-background')
  })

  it('keeps its behaviour in the round form', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Checkbox checked={false} onChange={onChange} label="Call back" shape="round" tone="destructive" />)
    await user.click(screen.getByRole('checkbox', {name: 'Call back'}))
    expect(onChange).toHaveBeenCalledWith(true)
  })
})
