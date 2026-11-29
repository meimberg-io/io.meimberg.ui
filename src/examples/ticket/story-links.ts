// How the ticket stories lead to each other in Storybook, as a link of the
// application would: "Vollständig öffnen" in the list opens the record page
// story with the ticket, the title of a row links to it for a new tab, and
// "Tickets" on the record page goes back to the list.

import {addons} from 'storybook/preview-api'

export const TICKET_STORY = '06-beispiele-ticket--ticket'
export const TICKET_LIST_STORY = '06-beispiele-ticketliste--with-preview'

/**
 * The address of a story with `args` in the Storybook around the preview, relative to the frame of the preview, so
 * it holds wherever the Storybook is served. Opened in a new tab it shows the story with its controls.
 */
export function storyHref(storyId: string, args: Record<string, string> = {}): string {
  const encoded = Object.entries(args)
    .map(([key, value]) => `${key}:${value}`)
    .join(';')
  return `./?path=/story/${storyId}${encoded === '' ? '' : `&args=${encodeURIComponent(encoded)}`}`
}

/** Opens a story in the Storybook around the preview and, once it has rendered, sets `args` on it. */
export function openStory(storyId: string, args: Record<string, string> = {}): void {
  const channel = addons.getChannel()
  if (Object.keys(args).length > 0) {
    const onRendered = (renderedId: string) => {
      if (renderedId !== storyId) return
      channel.off('storyRendered', onRendered)
      channel.emit('updateStoryArgs', {storyId, updatedArgs: args})
    }
    channel.on('storyRendered', onRendered)
  }
  channel.emit('selectStory', {storyId})
}
