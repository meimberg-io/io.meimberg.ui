// Owned by area core (vendor primitives and cross-cutting components) — add keys of components in this area here.

import type {CoreMessages} from '../../areas/core'
import {actionConfirm} from '../actionConfirm'
import {dialog} from '../dialog'
import {dragHandle} from '../dragHandle'
import {markdownEditor} from '../markdownEditor'
import {sheet} from '../sheet'

export const coreMessages: CoreMessages = {
  actionConfirm,
  dialog,
  dragHandle,
  markdownEditor,
  sheet,
}
