// Whether a field stands in the tags area at the foot of a section card, where nothing but tags stands. There the place
// that adds a tag takes the form of a tag; beside the chips of a property row it takes the form of a chip.

import {createContext, useContext} from 'react'

export const TagsAreaContext = createContext(false)

export function useInTagsArea(): boolean {
  return useContext(TagsAreaContext)
}
