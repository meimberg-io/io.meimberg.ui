import {describe, expect, it} from 'vitest'
import {subActions, visibleActions, type Action} from './actions'

describe('visibleActions', () => {
  it('leaves out hidden actions', () => {
    const actions: Action[] = [{id: 'a', label: 'A'}, {id: 'b', label: 'B', hidden: true}]
    expect(visibleActions(actions).map(action => action.id)).toEqual(['a'])
    expect(visibleActions(undefined)).toEqual([])
  })

  it('leaves out an action whose sub-actions are all hidden or missing', () => {
    const actions: Action[] = [
      {id: 'status', label: 'Set status', children: [{id: 'open', label: 'Open'}, {id: 'done', label: 'Done', hidden: true}]},
      {id: 'assign', label: 'Assign', children: [{id: 'nobody', label: 'Nobody', hidden: true}]},
      {id: 'move', label: 'Move', children: []},
      {id: 'nested', label: 'Nested', children: [{id: 'inner', label: 'Inner', children: [{id: 'leaf', label: 'Leaf', hidden: true}]}]},
    ]
    expect(visibleActions(actions).map(action => action.id)).toEqual(['status'])
  })
})

describe('subActions', () => {
  it('returns the visible sub-actions, or null for an action without `children`', () => {
    expect(subActions({id: 'a', label: 'A'})).toBeNull()
    const parent: Action = {id: 'status', label: 'Set status', children: [{id: 'open', label: 'Open'}, {id: 'done', label: 'Done', hidden: true}]}
    expect(subActions(parent)?.map(action => action.id)).toEqual(['open'])
  })
})
