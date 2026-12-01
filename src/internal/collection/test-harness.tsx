// Test harness of the list zones: renders a zone below a real `useCollection`
// over the story data and hands the collection to the test, so a test asserts
// the state a zone wrote and not a mock of the hook.

import {render} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type {ReactElement} from 'react'
import {vi} from 'vitest'
import type {Collection} from '../../hooks/use-collection'
import {UiI18nProvider} from '../../i18n/context'
import {de} from '../../i18n/de'
import {StoryCollection, type ServiceRequest, type StoryCollectionOptions} from '../../organisms/collection-story-data'

export interface ZoneOptions extends StoryCollectionOptions {
  /** Renders with the German language package. */
  german?: boolean
}

export function renderZone(zone: ReactElement, {german = false, ...options}: ZoneOptions = {}) {
  let current: Collection<ServiceRequest> | undefined
  const tree = (
    <StoryCollection {...options} onCollection={collection => (current = collection)}>
      {zone}
    </StoryCollection>
  )
  const user = userEvent.setup()
  const view = render(german ? <UiI18nProvider {...de}>{tree}</UiI18nProvider> : tree)
  return {
    ...view,
    user,
    /** The collection as of the last render. */
    collection: () => {
      if (current === undefined) throw new Error('The collection was not rendered')
      return current
    },
  }
}

/**
 * Gives jsdom a layout for the overflow measurement: every item is `itemWidth`
 * wide, the "more" control `moreWidth`, and every other element `containerWidth`.
 * Returns the function that takes the layout away again.
 */
export function mockLayout({containerWidth, itemWidth, moreWidth = 60}: {containerWidth: number; itemWidth: number; moreWidth?: number}): () => void {
  const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    // A part that grows into free room stands at its least width, so the group around it needs no room of its own.
    const least = this.dataset.leastWidth
    const width = this.hasAttribute('data-overflow-item') ? itemWidth : this.hasAttribute('data-overflow-more') ? moreWidth : least !== undefined ? Number(least) : 0
    return {width, height: 0, top: 0, left: 0, right: width, bottom: 0, x: 0, y: 0, toJSON: () => ({})}
  })
  const client = vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(containerWidth)
  return () => {
    rect.mockRestore()
    client.mockRestore()
  }
}
