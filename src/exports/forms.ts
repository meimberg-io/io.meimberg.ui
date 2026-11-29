// Owned by area forms — add exports of components in this area here.
export * from '../atoms/Avatar'
export * from '../atoms/Checkbox'
export * from '../atoms/ComingSoon'
export * from '../atoms/CurrencyField'
export * from '../atoms/DatePicker'
export * from '../atoms/DateRangePicker'
export * from '../atoms/DateTimePicker'
export * from '../atoms/DurationField'
export * from '../atoms/MonthPicker'
export * from '../atoms/NumberField'
export * from '../atoms/PercentBar'
export * from '../atoms/PercentField'
export * from '../atoms/SliderField'
export * from '../atoms/Switch'
export * from '../atoms/TimeField'
export * from '../molecules/EditableInlineHeading'
export * from '../molecules/EditableSection'
export * from '../atoms/TextField'
export * from '../atoms/WeightDots'
export * from '../molecules/FormActions'
export * from '../molecules/FormField'
export * from '../molecules/FormHelpText'
export * from '../molecules/FormRow'
export * from '../molecules/FormSection'
// IconPicker lädt die komplette Lucide-Registry — nur per Subpath
// `@meimberg/ui/molecules/icon-picker`, nicht im Root-Barrel.
export type { IconPickerLabels } from '../molecules/IconPicker'
export * from '../molecules/SelectableTile'
export * from '../molecules/TileGrid'
export * from '../organisms/FormDialog'
export * from '../organisms/IconUploadCropDialog'

// Record and form (S-04): the form state, its inputs and the form page.
export * from './record-data'
export {useRecordForm} from '../hooks/use-record-form'
export type {
  ExplicitSave,
  ExplicitSaveContext,
  FieldChange,
  FieldOptionsState,
  FieldOptionsStatus,
  FieldSave,
  FieldSaveStatus,
  RecordForm,
  RecordRowChange,
  RecordSave,
  RecordSaveMode,
  UseRecordForm,
  UseRecordFormOptions,
} from '../hooks/use-record-form'
export * from '../hooks/use-leave-guard'
export {requestLeave} from '../lib/leave-guard'
export * from '../molecules/Form'
export * from '../molecules/FormErrorSummary'
export * from '../molecules/SaveBar'
export {FieldActions, FieldInput} from '../molecules/FieldInput'
export type {FieldActionsLabels, FieldActionsProps, FieldInputLabels, FieldInputProps} from '../molecules/FieldInput'
// RichTextField loads TipTap — only per subpath `@meimberg/ui/molecules/rich-text-field`;
// `FieldInput` and `RecordField` load it lazily for a `richText` field.
export type {RichTextFieldLabels, RichTextFieldProps} from '../molecules/RichTextField'
export {FileField} from '../atoms/FileField'
export type {FileFieldLabels, FileFieldProps} from '../atoms/FileField'
export * from '../atoms/TagInput'
export {RecordField, RecordFieldScope} from '../molecules/RecordField'
export type {RecordFieldEdits, RecordFieldLabels, RecordFieldProps, RecordFieldScopeProps} from '../molecules/RecordField'
export * from '../molecules/RecordFields'
export {RecordValue} from '../molecules/RecordValue'
export type {RecordValueProps} from '../molecules/RecordValue'
export {RecordRows} from '../organisms/RecordRows'
export type {RecordRowsLabels, RecordRowsProps} from '../organisms/RecordRows'
export {ActionInputDialog, ActionInputHostProvider} from '../organisms/ActionInputDialog'
export type {ActionInputDialogProps, ActionInputHost} from '../organisms/ActionInputDialog'
export * from '../organisms/ActionInputForm'
export {FormPage} from '../templates/FormPage'
export type {FormPageLabels, FormPageProps, FormPageSection} from '../templates/FormPage'
