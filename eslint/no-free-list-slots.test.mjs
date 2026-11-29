import {RuleTester} from 'eslint'
import tseslint from 'typescript-eslint'
import {describe, it} from 'vitest'
import {plugin} from './index.mjs'

RuleTester.describe = describe
RuleTester.it = it

const tester = new RuleTester({
  languageOptions: {
    parser: tseslint.parser,
    ecmaVersion: 2022,
    sourceType: 'module',
    parserOptions: {ecmaFeatures: {jsx: true}},
  },
})

const tsx = code => ({code, filename: 'view.tsx'})
const prop = (name, component = 'ListPage') => ({messageId: 'removedProp', data: {prop: name, component}})
const spread = (props, component = 'ListPage') => ({messageId: 'removedSpread', data: {props, component}})
const type = (props, name = 'ListPageProps') => ({messageId: 'removedType', data: {props, type: name}})
const component = {messageId: 'removedComponent'}

tester.run('no-free-list-slots', plugin.rules['no-free-list-slots'], {
  valid: [
    // The list with detail takes the same props as the list page.
    tsx(`import {ListDetailPage, CollectionTable} from '@meimberg/ui'
export default () => <ListDetailPage title="Orders" collection={collection} content={{table: <CollectionTable />}} detail={order => <OrderDetail order={order} />} />`),
    // The v4 list page: a collection and content per view type.
    tsx(`import {ListPage, CollectionTable} from '@meimberg/ui'
export default () => <ListPage title="Orders" collection={collection} content={{table: <CollectionTable />}} intro={tiles} actions={actions} />`),
    // A component of the same name from elsewhere.
    tsx(`import {ListPage} from '@/components/ListPage'
export default () => <ListPage filters={<Filters />} search={<Search />} />`),
    tsx(`import {FilterBar} from './FilterBar'
export default () => <FilterBar filters={<Filters />} actions={<Add />} />`),
    // Props of the same name on other components.
    tsx(`import {ListPage, Page} from '@meimberg/ui'
export default () => <Page title="x"><Board view={view} search={search} filters={filters} /></Page>`),
    // Pulse, todo and garden pages: the slots come from a helper of another file; the file shows no keys.
    tsx(`import {ListPage} from '@meimberg/ui'
import {slots} from './slots'
export default () => <ListPage title="x" {...slots({search})} {...props} />`),
    // A spread with other keys.
    tsx(`import {ListPage} from '@meimberg/ui'
const header = {title: 'Orders', description: 'All orders'}
export default () => <ListPage {...header} collection={collection} content={content} />`),
    tsx(`import {ListPage, type ListPageProps} from '@meimberg/ui'
function header(): Pick<ListPageProps<Order>, 'title' | 'intro'> { return {title: 'x', intro: null} }
export default () => <ListPage {...header()} collection={collection} content={content} />`),
    // Type references to props that exist.
    tsx(`import type {ListPageProps} from '@meimberg/ui'
type Intro = ListPageProps<Order>['intro']
type Head = Pick<ListPageProps<Order>, 'title' | 'actions'>`),
    // A type of the same name from elsewhere.
    tsx(`import type {ListPageProps} from './types'
type Slots = Pick<ListPageProps, 'filters' | 'search'>
type Filters = ListPageProps['filters']`),
    // `actions` is a removed slot of FilterBar only.
    tsx(`import {ListPage} from '@meimberg/ui'
export default () => <ListPage title="x" actions={actions} collection={collection} content={content} />`),
  ],
  invalid: [
    {
      ...tsx(`import {ListPage} from '@meimberg/ui'
export default () => (
  <ListPage title="Tags" filters={<SortSelect />} view={<DisplayToggle />} search={<SearchInput />} filterActions={<Button />} filterBelow={chips} filterTint={tint}>
    <TagCloud />
  </ListPage>
)`),
      errors: [prop('filters'), prop('view'), prop('search'), prop('filterActions'), prop('filterBelow'), prop('filterTint')],
    },
    // Follows a renamed import and a namespace import.
    {
      ...tsx(`import {ListPage as List} from '@meimberg/ui'
export default () => <List title="x" search={<SearchInput />} />`),
      errors: [prop('search', 'List')],
    },
    {
      ...tsx(`import * as UI from '@meimberg/ui'
export default () => <UI.ListPage title="x" filters={filters} />`),
      errors: [prop('filters', 'UI.ListPage')],
    },
    // Pulse, cluster members: a FilterBar with sorting in the filter slot.
    {
      ...tsx(`import {Button, FilterBar, SearchInput, SegmentedControl, Select} from '@meimberg/ui'
export function MembersToolbar({state, onStateChange}) {
  return (
    <FilterBar
      filters={<Select value={state.sort} onChange={sort => onStateChange({sort})} options={sorts} />}
      view={<SegmentedControl value={state.view} onChange={view => onStateChange({view})} options={views} />}
      search={<SearchInput value={state.search} onChange={search => onStateChange({search})} />}
      actions={<Button>Add</Button>}
      below={chips}
      tint={tint}
    />
  )
}`),
      errors: [
        component,
        prop('filters', 'FilterBar'),
        prop('view', 'FilterBar'),
        prop('search', 'FilterBar'),
        prop('actions', 'FilterBar'),
        prop('below', 'FilterBar'),
        prop('tint', 'FilterBar'),
      ],
    },
    // The import alone is reported, also as a re-export and through a namespace.
    {...tsx(`import {FilterBar} from '@meimberg/ui'`), errors: [component]},
    {...tsx(`import {FilterBar as Bar} from '@meimberg/ui'\nexport default () => <Bar />`), errors: [component]},
    {...tsx(`export {FilterBar} from '@meimberg/ui'`), errors: [component]},
    {...tsx(`import * as UI from '@meimberg/ui'\nexport default () => <UI.FilterBar />`), errors: [component]},
    // Pulse, todo and garden: a helper returns the slots, typed through ListPageProps.
    {
      ...tsx(`import {SearchInput, type ListPageProps} from '@meimberg/ui'
export function todoFilterSlots({search, onSearchChange}: Props): Pick<ListPageProps, 'filters' | 'search' | 'filterTint' | 'filterBelow'> {
  return {filterTint: null, filterBelow: null, filters: <></>, search: <SearchInput value={search} onChange={onSearchChange} />}
}`),
      errors: [type('`filters`, `search`, `filterTint`, `filterBelow`')],
    },
    {
      ...tsx(`import type {ListPageProps as Props} from '@meimberg/ui'
type Slots = Pick<Props<Order>, 'title' | 'filterActions'>
type Filters = Props['filters']
type Both = Props['view' | 'search' | 'intro']`),
      errors: [type('`filterActions`'), type('`filters`'), type('`view`, `search`')],
    },
    {
      ...tsx(`import type * as UI from '@meimberg/ui'
type Filters = UI.ListPageProps['filters']`),
      errors: [type('`filters`')],
    },
    // A spread of an object the file declares.
    {
      ...tsx(`import {ListPage} from '@meimberg/ui'
export default () => <ListPage title="x" {...{filters: <Filters />, search: <Search />}} />`),
      errors: [spread('`filters`, `search`')],
    },
    {
      ...tsx(`import {ListPage} from '@meimberg/ui'
export function View() {
  const slots = {filters: <Filters />, 'view': <Toggle />}
  return <ListPage title="x" {...slots} />
}`),
      errors: [spread('`filters`, `view`')],
    },
    {
      ...tsx(`import {ListPage} from '@meimberg/ui'
export function View() {
  const slots = useMemo(() => ({search: <Search />}), [])
  return <ListPage title="x" {...(ready ? slots : {filterBelow: null})} />
}`),
      errors: [spread('`search`, `filterBelow`')],
    },
    // The helper in the same file: the spread and its return type are both reported.
    {
      ...tsx(`import {ListPage, type ListPageProps} from '@meimberg/ui'
function slots(search: string): Pick<ListPageProps, 'filters' | 'search'> {
  return {filters: null, search: null}
}
export default () => <ListPage title="x" {...slots(search)} />`),
      errors: [type('`filters`, `search`'), spread('`filters`, `search`')],
    },
    {
      ...tsx(`import {ListPage} from '@meimberg/ui'
const slots = ({search}) => {
  if (!search) return {filters: null}
  return {filters: null, search: <Search value={search} />}
}
export default () => <ListPage title="x" {...slots({search})} />`),
      errors: [spread('`filters`, `search`')],
    },
    // A spread of a value typed with those keys.
    {
      ...tsx(`import {ListPage} from '@meimberg/ui'
interface Slots { filters: ReactNode; search?: ReactNode; title: string }
export function View(slots: Slots) {
  return <ListPage {...slots} />
}`),
      errors: [spread('`filters`, `search`')],
    },
    {
      ...tsx(`import {FilterBar} from '@meimberg/ui'
type Slots = Partial<{below: ReactNode}> & {tint: string | null}
export function Bar({slots}) {
  const typed: Slots = slots
  return <FilterBar {...typed} />
}`),
      errors: [component, spread('`below`, `tint`', 'FilterBar')],
    },
    // The option `sources` names further modules that count as the library.
    {
      ...tsx(`import {ListPage} from '../templates/ListPage'
export default () => <ListPage title="x" filters={filters} />`),
      options: [{sources: ['^@meimberg/ui$', '^\\.{1,2}/']}],
      errors: [prop('filters')],
    },
    // The list with detail carries every zone of the list page and none of the removed slots.
    {
      ...tsx(`import {ListDetailPage} from '@meimberg/ui'
export default () => <ListDetailPage title="x" filters={filters} search={search} detail={detail} />`),
      errors: [prop('filters', 'ListDetailPage'), prop('search', 'ListDetailPage')],
    },
    {
      ...tsx(`import type {ListDetailPageProps} from '@meimberg/ui'
type Slots = Pick<ListDetailPageProps<Order>, 'title' | 'view'>`),
      errors: [type('`view`', 'ListDetailPageProps')],
    },
  ],
})
