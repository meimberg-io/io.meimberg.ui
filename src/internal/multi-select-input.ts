import type {FieldDefinition} from '../lib/fields'

/** How a `multiSelect` field is edited: `input` of the definition, else tags with `create` and a list without. */
export function multiSelectInputOf<Row>(field: FieldDefinition<Row>): 'list' | 'tags' {
  if (field.type !== 'multiSelect') return 'list'
  return field.input === 'tags' || (field.input !== 'list' && field.create) ? 'tags' : 'list'
}
