import path from 'node:path'
import {describe, expect, expectTypeOf, it} from 'vitest'
import * as ui from './index'
import type {
  ActionInput,
  ActionInputDialogProps,
  ActionInputFormProps,
  ActionInputHost,
  DetailPanelLabels,
  DetailPanelProps,
  ExplicitSave,
  FieldActionsLabels,
  FieldEntry,
  FieldInputProps,
  FileFieldLabels,
  FormDialogFormProps,
  FormErrorSummaryLabels,
  FormFieldBinding,
  FormLabels,
  FormPageLabels,
  FormPageSection,
  FormSaveResult,
  LeaveGuardHandle,
  ListDetailContextValue,
  ListDetailPageLabels,
  ListDetailPageProps,
  RecordBack,
  RecordFieldLabels,
  RecordFieldScopeProps,
  RecordFieldsProps,
  RecordForm,
  RecordHistoryEntry,
  RecordHistoryLabels,
  RecordPageLabels,
  RecordPaging,
  RecordProperties,
  RecordRowChange,
  RecordRowsLabels,
  RecordSave,
  RecordSection,
  RichTextFieldLabels,
  RichTextFieldProps,
  SaveBarLabels,
  StandardSchema,
  TagInputLabels,
  UseRecordFormOptions,
} from './index'
import type {AlwaysGroups, RowDragEnd, RowDragStart, RowGroupChange} from './index'
import {runtimeModules} from './internal/module-graph'

const SOURCE = path.resolve(process.cwd(), 'src')

describe('@meimberg/ui', () => {
  it('exports the hooks and components of record and form', () => {
    for (const name of [
      'useRecordForm',
      'Form',
      'FormField',
      'FormErrorSummary',
      'SaveBar',
      'useLeaveGuard',
      'requestLeave',
      'FieldInput',
      'FieldActions',
      'FileField',
      'TagInput',
      'RecordField',
      'RecordFields',
      'RecordFieldScope',
      'RecordRows',
      'ActionInputDialog',
      'ActionInputForm',
      'ActionInputHostProvider',
      'RecordHistory',
      'RecordPage',
      'FormPage',
      'FormDialog',
      'ListDetailPage',
      'DetailPanel',
      'useListDetail',
      'ListDetailProvider',
    ]) {
      expect(ui, name).toHaveProperty(name)
    }
  })

  it('exports the pure functions of forms and record pages, as `@meimberg/ui/collection` does', async () => {
    const collection = await import('./collection')
    for (const name of ['actionInput', 'validateSchema', 'formErrorsFromIssues', 'normalizeSaveResult', 'saveFailure', 'formValuesOf', 'recordPaging', 'idAfter', 'historyDays']) {
      expect(typeof (ui as Record<string, unknown>)[name], name).toBe('function')
      expect((ui as Record<string, unknown>)[name], name).toBe((collection as Record<string, unknown>)[name])
    }
  })

  it('keeps the internals of the form state, the pages and the action host inside', () => {
    for (const name of [
      'RichTextField',
      'RecordFormProvider',
      'useRecordFormContext',
      'useResolvedRecordForm',
      'useRecordFormSections',
      'registerFormLabel',
      'recordFormShared',
      'DEFAULT_FORM_LABELS',
      'ListPageDetailProvider',
      'useListPageDetail',
      'useActionInputHost',
      'ActionInputHostContext',
      'openActionInput',
      'useActionInputForm',
      'actionInputEntries',
      'registerLeaveGuard',
      'isLeavingClick',
      'SubmitOutcome',
      'multiSelectInputOf',
      'sameFieldValue',
      'FIELD_SAVED_DURATION',
      'issueName',
      'isWithin',
    ]) {
      expect(ui, name).not.toHaveProperty(name)
    }
  })

  it('exports the types of the record and form contract', () => {
    expectTypeOf<RecordSave<{title: string}, {title: string}>['mode']>().toEqualTypeOf<'field' | 'explicit'>()
    expectTypeOf<Extract<RecordSave<{title: string}, {title: string}>, {mode: 'explicit'}>>().toEqualTypeOf<ExplicitSave<{title: string}, {title: string}>>()
    expectTypeOf<RecordForm<unknown>['saveMode']>().toEqualTypeOf<'field' | 'explicit'>()
    expectTypeOf<FormSaveResult>().toMatchTypeOf<void | {ok: boolean}>()
    expectTypeOf<UseRecordFormOptions<unknown, {title: string}>['schema']>().toEqualTypeOf<StandardSchema<{title: string}, {title: string}> | undefined>()
    type Contract = [
      ActionInput,
      ActionInputDialogProps,
      ActionInputFormProps,
      ActionInputHost,
      DetailPanelLabels,
      DetailPanelProps<unknown, {title: string}, {title: string}>,
      FieldActionsLabels,
      FieldEntry,
      FieldInputProps<unknown>,
      FileFieldLabels,
      FormDialogFormProps<unknown, {title: string}, {title: string}>,
      FormErrorSummaryLabels,
      FormFieldBinding,
      FormLabels,
      FormPageLabels,
      FormPageSection,
      LeaveGuardHandle,
      ListDetailContextValue,
      ListDetailPageLabels,
      ListDetailPageProps<unknown>,
      RecordBack,
      RecordFieldLabels,
      RecordFieldScopeProps,
      RecordFieldsProps,
      RecordHistoryEntry,
      RecordHistoryLabels,
      RecordPageLabels,
      RecordPaging,
      RecordProperties,
      RecordRowChange,
      RecordRowsLabels,
      RecordSection,
      RichTextFieldLabels,
      RichTextFieldProps,
      SaveBarLabels,
      TagInputLabels,
    ]
    expectTypeOf<Contract['length']>().toEqualTypeOf<36>()
  })

  it('loads neither the editor nor the icon registry nor Next', () => {
    const {files, packages} = runtimeModules(path.join(SOURCE, 'index.ts'))
    const relative = files.map(file => path.relative(SOURCE, file))
    expect(relative).toContain('molecules/FieldInput.tsx')
    for (const heavy of ['organisms/RichTextField.tsx', 'organisms/markdown-editor.tsx', 'organisms/IconPicker.tsx']) {
      expect(relative, heavy).not.toContain(heavy)
    }
    expect(packages.filter(name => name.startsWith('@tiptap/') || name.startsWith('tiptap-') || name === 'next' || name.startsWith('next/'))).toEqual([])
  })

  it('exports the types of moving and dragging the entries of a list (gaps 132, 133)', () => {
    expectTypeOf<RowGroupChange<{id: string}>['row']>().toEqualTypeOf<{id: string}>()
    expectTypeOf<RowGroupChange<{id: string}>['value']>().toEqualTypeOf<unknown>()
    expectTypeOf<RowDragStart<{id: string}>['dataTransfer']>().toEqualTypeOf<DataTransfer>()
    expectTypeOf<RowDragEnd<{id: string}>['dropped']>().toEqualTypeOf<boolean>()
    expectTypeOf<AlwaysGroups>().toMatchTypeOf<true | readonly string[] | Readonly<Record<string, true | readonly string[]>>>()
    expect(ui.ROW_DRAG_TYPE).toBe('application/x-row-id')
  })

  it('exports the building blocks, types and functions of the visual language', () => {
    for (const name of ['ContextTile', 'EventMarker', 'PriorityCheck', 'DueLabel', 'fieldRoleOf', 'dueStatusOf', 'dueDaysOf', 'PRESSURES', 'CONTEXT_TINTS']) {
      expect(ui, name).toHaveProperty(name)
    }
    expectTypeOf<ui.Pressure>().toEqualTypeOf<1 | 2 | 3 | 4 | 5>()
    expectTypeOf<ui.ContextTint>().toEqualTypeOf<'teal' | 'sky' | 'indigo' | 'violet' | 'plum' | 'green' | 'slate' | 'olive' | 'sand'>()
    expectTypeOf<ui.FieldRole>().toEqualTypeOf<'priority' | 'due' | 'context' | 'done'>()
    expectTypeOf<NonNullable<ui.CollectionDefaults['quickFilterGroups']>[number]>().toEqualTypeOf<ui.QuickFilterGroup>()
  })
})
