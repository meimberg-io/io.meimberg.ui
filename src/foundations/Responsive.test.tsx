import {describe, expect, it} from 'vitest'
import {render} from '@testing-library/react'
import {composeStories} from '@storybook/react-vite'
import {axeFindings} from '../internal/axe'
import * as stories from './Responsive.stories'

const {All} = composeStories(stories)

describe('Responsive story', () => {
  it('keeps the outline of its headings without a skipped level', async () => {
    const {container} = render(<All />)
    expect((await axeFindings(container)).map(finding => finding.id)).toEqual([])
  })
})
