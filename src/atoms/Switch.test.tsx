import {createRef} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {screen} from '@testing-library/react'
import {renderWithUi} from '../testing'
import {FormField} from '../molecules/FormField'
import {Switch} from './Switch'

describe('Switch', () => {
  it('renders a switch named by its label and reports the next value', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Switch checked={false} onChange={onChange} label="Notifications" />)
    const control = screen.getByRole('switch', {name: 'Notifications'})
    expect(control).toHaveAttribute('aria-checked', 'false')
    await user.click(control)
    expect(onChange).toHaveBeenCalledWith(true)
  })

  it('reports false when it is on', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Switch checked onChange={onChange} label="Notifications" />)
    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true')
    await user.click(screen.getByRole('switch'))
    expect(onChange).toHaveBeenCalledWith(false)
  })

  it('toggles by a click on the label and by Space', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Switch checked={false} onChange={onChange} label="Notifications" />)
    await user.click(screen.getByText('Notifications'))
    expect(onChange).toHaveBeenCalledTimes(1)
    screen.getByRole('switch').focus()
    await user.keyboard(' ')
    expect(onChange).toHaveBeenCalledTimes(2)
  })

  it('wires the label with htmlFor and the description with aria-describedby', () => {
    renderWithUi(<Switch checked={false} onChange={() => {}} label="Summary" description="Every Monday." />)
    const control = screen.getByRole('switch', {name: 'Summary'})
    expect(screen.getByText('Summary')).toHaveAttribute('for', control.id)
    expect(control).toHaveAccessibleDescription('Every Monday.')
  })

  it('disabled blocks the change and mutes the label', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Switch checked={false} onChange={onChange} label="Summary" disabled />)
    expect(screen.getByRole('switch')).toBeDisabled()
    await user.click(screen.getByText('Summary'))
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByText('Summary').className).toContain('cursor-not-allowed')
  })

  it('invalid sets aria-invalid', () => {
    const {rerender} = renderWithUi(<Switch checked={false} onChange={() => {}} label="Terms" invalid />)
    expect(screen.getByRole('switch')).toHaveAttribute('aria-invalid', 'true')
    rerender(<Switch checked={false} onChange={() => {}} label="Terms" />)
    expect(screen.getByRole('switch')).not.toHaveAttribute('aria-invalid')
  })

  it('size sm uses the small track, md the size of the primitive', () => {
    const {rerender} = renderWithUi(<Switch checked={false} onChange={() => {}} label="Dense" size="sm" />)
    expect(screen.getByRole('switch')).toHaveClass('h-4', 'w-7')
    expect(screen.getByRole('switch')).toHaveAttribute('data-size', 'sm')
    rerender(<Switch checked={false} onChange={() => {}} label="Dense" />)
    expect(screen.getByRole('switch')).toHaveClass('h-5', 'w-[34px]')
    expect(screen.getByRole('switch')).toHaveAttribute('data-size', 'md')
  })

  it('without a label renders the control alone and takes aria-label, data attributes, className and the ref', () => {
    const ref = createRef<HTMLButtonElement>()
    const {container} = renderWithUi(
      <Switch ref={ref} checked={false} onChange={() => {}} aria-label="Notifications" data-testid="notify" className="ml-2" />,
    )
    const control = screen.getByRole('switch', {name: 'Notifications'})
    expect(screen.getByTestId('notify')).toBe(control)
    expect(ref.current).toBe(control)
    expect(control).toHaveClass('ml-2')
    expect(container.querySelector('label')).toBeNull()
    expect(container.querySelector('[data-slot="switch-field"]')).toBeNull()
  })

  it('className goes to the outermost element when there is a label', () => {
    const {container} = renderWithUi(<Switch checked={false} onChange={() => {}} label="Summary" className="mt-4" />)
    expect(container.querySelector('[data-slot="switch-field"]')).toHaveClass('mt-4')
    expect(screen.getByRole('switch')).not.toHaveClass('mt-4')
  })

  it('inside a FormField the label of the field names and toggles it, without a second label', async () => {
    const onChange = vi.fn()
    const {user, container} = renderWithUi(
      <FormField label="Waiting for a reply">
        <Switch checked={false} onChange={onChange} />
      </FormField>,
    )
    expect(container.querySelectorAll('label')).toHaveLength(1)
    const control = screen.getByRole('switch', {name: 'Waiting for a reply'})
    await user.click(screen.getByText('Waiting for a reply'))
    expect(onChange).toHaveBeenCalledWith(true)
    expect(control).toHaveAttribute('id', screen.getByText('Waiting for a reply').getAttribute('for'))
  })
})
