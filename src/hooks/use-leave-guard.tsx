'use client'

// `useLeaveGuard`: asks before the user leaves unsaved changes (R-17). Each
// guard registers in the page's store (`lib/leave-guard.ts`); one listener per
// document asks the store on `beforeunload` and on clicks on links that leave
// the page, so two forms on a page ask once per navigation, the latest first.
//
// A guard whose question was answered with "leave" stays quiet until `when`
// turns false: the navigation it let through, or the page unloading after it,
// does not ask a second time.

import {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react'
import {useLabels} from '../i18n/context'
import {isLeavingClick, registerLeaveGuard, hasActiveLeaveGuard, requestLeave} from '../lib/leave-guard'
import type {LeaveGuardHandle, UseLeaveGuardOptions} from '../lib/record-components'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../ui/alert-dialog'
import {DEFAULT_FORM_LABELS} from './form-context'

export type {LeaveGuardHandle, UseLeaveGuard, UseLeaveGuardOptions} from '../lib/record-components'

let listeners = 0
/** Set while a link the user agreed to follow is clicked again, so the click passes. */
let passing = false

function onBeforeUnload(event: BeforeUnloadEvent) {
  if (!hasActiveLeaveGuard()) return
  event.preventDefault()
  event.returnValue = ''
}

function onDocumentClick(event: MouseEvent) {
  if (passing || !(event.target instanceof Element)) return
  const anchor = event.target.closest('a[href]')
  if (!(anchor instanceof HTMLAnchorElement) || !hasActiveLeaveGuard()) return
  const link = {href: anchor.href, target: anchor.target, hasDownload: anchor.hasAttribute('download')}
  if (!isLeavingClick(event, link, window.location.href)) return
  // Capture on the document runs before the app's router sees the click.
  event.preventDefault()
  event.stopPropagation()
  void requestLeave().then(leave => {
    if (!leave) return
    passing = true
    try {
      anchor.click()
    } finally {
      passing = false
    }
  })
}

function listenOnDocument(): () => void {
  if (listeners === 0) {
    window.addEventListener('beforeunload', onBeforeUnload)
    document.addEventListener('click', onDocumentClick, true)
  }
  listeners += 1
  return () => {
    listeners -= 1
    if (listeners === 0) {
      window.removeEventListener('beforeunload', onBeforeUnload)
      document.removeEventListener('click', onDocumentClick, true)
    }
  }
}

interface Question {
  promise: Promise<boolean>
  resolve: (leave: boolean) => void
}

export function useLeaveGuard({when, labels}: UseLeaveGuardOptions): LeaveGuardHandle {
  const l = useLabels('form', DEFAULT_FORM_LABELS, labels)
  const [open, setOpen] = useState(false)
  const whenRef = useRef(when)
  const released = useRef(false)
  const question = useRef<Question | null>(null)

  useLayoutEffect(() => {
    whenRef.current = when
    if (!when) released.current = false
  }, [when])

  const active = useCallback(() => whenRef.current && !released.current, [])

  const ask = useCallback((): Promise<boolean> => {
    if (question.current !== null) return question.current.promise
    let resolve: (leave: boolean) => void = () => {}
    const promise = new Promise<boolean>(settle => {
      resolve = settle
    })
    question.current = {promise, resolve}
    setOpen(true)
    return promise
  }, [])

  const answer = useCallback((leave: boolean) => {
    const pending = question.current
    question.current = null
    setOpen(false)
    if (pending === null) return
    if (leave) released.current = true
    pending.resolve(leave)
  }, [])

  const confirm = useCallback(async () => (active() ? ask() : true), [active, ask])

  useEffect(() => registerLeaveGuard({active, confirm: ask}), [active, ask])
  useEffect(() => listenOnDocument(), [])
  useEffect(
    () => () => {
      question.current?.resolve(false)
      question.current = null
    },
    [],
  )

  const dialog = (
    <AlertDialog
      open={open}
      onOpenChange={next => {
        if (!next) answer(false)
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{l.leaveTitle}</AlertDialogTitle>
          <AlertDialogDescription>{l.leaveDescription}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => answer(false)}>{l.leaveCancel}</AlertDialogCancel>
          <AlertDialogAction tone="destructive" onClick={() => answer(true)}>
            {l.leaveConfirm}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )

  return {confirm, dialog}
}
