import {describe, expect, it} from 'vitest'
import {render, screen} from '@testing-library/react'
import {Progress} from './progress'

describe('Progress', () => {
  it('tells assistive technology its value', () => {
    render(<Progress value={40} aria-label="Upload" />)
    const bar = screen.getByRole('progressbar', {name: 'Upload'})
    expect(bar).toHaveAttribute('aria-valuenow', '40')
    expect(bar).toHaveAttribute('data-state', 'loading')
  })

  it('is indeterminate without a value', () => {
    render(<Progress aria-label="Upload" />)
    expect(screen.getByRole('progressbar', {name: 'Upload'})).not.toHaveAttribute('aria-valuenow')
  })
})
