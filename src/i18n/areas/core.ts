// Owned by area core (vendor primitives and cross-cutting components) — add keys of components in this area here.

import type {ActionConfirmLabels} from '../../internal/action-confirm/ActionConfirmHostProvider'
import type {DialogLabels} from '../../ui/dialog'
import type {DragHandleLabels} from '../../atoms/DragHandle'
import type {MarkdownEditorLabels} from '../../organisms/markdown-editor'
import type {SheetLabels} from '../../ui/sheet'

export interface CoreMessages {
  actionConfirm: ActionConfirmLabels
  dialog: DialogLabels
  dragHandle: DragHandleLabels
  markdownEditor: MarkdownEditorLabels
  sheet: SheetLabels
}
