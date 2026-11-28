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

const tsx = (name, code) => ({name, code, filename: 'view.tsx'})
const part = component => ({messageId: 'part', data: {component}})

tester.run('toolbar-only-in-list', plugin.rules['toolbar-only-in-list'], {
  valid: [
    tsx(
      'list page and collection section bring the toolbar',
      `import {CollectionSection, CollectionTable, ListPage, Page} from '@meimberg/ui'
export const List = () => <ListPage title="Orders" collection={collection} content={{table: <CollectionTable />}} toolbarActions={actions} />
export const Record = () => (
  <Page title="Order">
    <CollectionSection title="Positions" collection={positions} toolbar><CollectionTable /></CollectionSection>
  </Page>
)`,
    ),
    tsx(
      'select as a form field',
      `import {FormField, Select} from '@meimberg/ui'
export default () => <FormField label="Status"><Select value={status} onChange={setStatus} options={options} /></FormField>`,
    ),
    tsx(
      'property pill in a dialog',
      `import {FormDialog, FormField, Select} from '@meimberg/ui'
export function TaskDialog({draft, onChange}: Props) {
  return (
    <FormDialog title="Task" open onOpenChange={close}>
      <FormField label="Priority">
        <Select<string> variant="pill" size="sm" value={draft.priority} options={priorities} onChange={priority => onChange({priority})} />
      </FormField>
    </FormDialog>
  )
}`,
    ),
    tsx(
      'property pill in a record header',
      `import {Select} from '@meimberg/ui'
export const Hero = ({record}) => (
  <div className="flex items-center gap-2">
    <Select variant='pill' value={record.status} onChange={saveStatus} options={statuses} />
  </div>
)`,
    ),
    tsx(
      'pill selects in a hand-built filter row of a page',
      `import {Page, Select} from '@meimberg/ui'
export function BucketsView() {
  return (
    <Page title="Buckets" contained={false}>
      <div className="flex gap-2">
        <Select variant="pill" value={kind} onChange={setKind} options={kinds} clearLabel="All kinds" />
      </div>
      <BucketRows rows={rows} />
    </Page>
  )
}`,
    ),
    tsx(
      'pill selects in a filter slot helper, one shown only after the other is set',
      `import {SearchInput, Select} from '@meimberg/ui'
export function gardenFilterSlots({stage, status, onFilterChange}: Props) {
  const filters = (
    <>
      <Select variant="pill" value={stage} onChange={v => onFilterChange({stage: v})} options={stages} clearLabel="All stages" />
      {stage !== 'all' && (
        <Select variant="pill" value={status} onChange={v => onFilterChange({status: v})} options={statuses} clearLabel="All status" />
      )}
    </>
  )
  return {filters, search: <SearchInput value={search} onChange={onSearchChange} />}
}`,
    ),
    tsx(
      'sorting as a pill select with a type argument',
      `import {Select} from '@meimberg/ui'
export default () => <Select<MemberSort> variant={'pill'} value={state.sort} onChange={sort => onStateChange({sort})} options={sorts} />`,
    ),
    tsx(
      'hand-built filter row of field selects in a wrapper of the app',
      `import {Page, Select} from '@meimberg/ui'
export function MailsView() {
  return (
    <Page title="Mails">
      <div className="flex gap-3">
        <FilterSelect label="Context" value={contextId} options={contexts} onChange={v => updateQuery('context', v)} />
        <FilterSelect label="Account" value={accountId} options={accounts} onChange={v => updateQuery('account', v)} />
      </div>
      <MailRows items={items} />
    </Page>
  )
}
function FilterSelect({label, value, options, onChange}: FilterSelectProps) {
  return <Select<string> value={value ?? 'all'} onChange={onChange} options={options} placeholder={label} />
}`,
    ),
    tsx(
      'filter chip of the app built from a plain button',
      `export function PrioFilterChip({prio, on, count, onClick}: Props) {
  return <button type="button" onClick={onClick} aria-pressed={on} className="prio-filter-chip">{count}</button>
}`,
    ),
    tsx(
      'components of the same name from elsewhere',
      `import {Toolbar, ViewTabs} from '@/components/editor'
import {FilterRow} from './FilterRow'
export default () => <><ViewTabs /><Toolbar /><FilterRow /></>`,
    ),
    tsx(
      'type import of a toolbar part',
      `import type {ToolbarProps} from '@meimberg/ui'
export const toolbar: ToolbarProps = {searchPlaceholder: 'Search'}`,
    ),
  ],
  invalid: [
    {
      ...tsx(
        'every zone of the list templates',
        `import {DisplayMenu, FilterControl, FilterMenu, FilterRow, Toolbar, ViewTabs} from '@meimberg/ui'
export default () => (
  <div>
    <ViewTabs />
    <Toolbar actions={actions} />
    <FilterMenu />
    <FilterControl field="status" />
    <DisplayMenu />
    <FilterRow />
  </div>
)`,
      ),
      errors: [part('ViewTabs'), part('Toolbar'), part('FilterMenu'), part('FilterControl'), part('DisplayMenu'), part('FilterRow')],
    },
    {
      ...tsx(
        'renamed toolbar placed by hand inside a collection section',
        `import {CollectionSection, CollectionTable, Page, Toolbar as Bar} from '@meimberg/ui'
export default () => (
  <Page title="Order">
    <CollectionSection title="Positions" collection={positions}>
      <Bar />
      <CollectionTable />
    </CollectionSection>
  </Page>
)`,
      ),
      errors: [part('Bar')],
    },
    {
      ...tsx(
        'toolbar part placed by hand inside a list page',
        `import {FilterMenu, ListPage} from '@meimberg/ui'
export default () => <ListPage title="Orders" collection={collection} content={content} intro={<FilterMenu />} />`,
      ),
      errors: [part('FilterMenu')],
    },
    {
      ...tsx(
        'toolbar part through a namespace import',
        `import * as UI from '@meimberg/ui'
export default () => <UI.FilterRow />`,
      ),
      errors: [part('UI.FilterRow')],
    },
    {
      ...tsx(
        'toolbar part from a module named in sources',
        `import {ViewTabs} from '../../index'
export default () => <ViewTabs />`,
      ),
      options: [{sources: ['^@meimberg/ui$', '^\\.{1,2}/']}],
      errors: [part('ViewTabs')],
    },
  ],
})
