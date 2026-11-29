// Moves the focus to a control that may not take it in the render that
// mounted it: the thumb of a slider stays hidden until Radix has counted it,
// one render later, and a hidden element ignores `focus()`.

/** Focuses `element`; one that cannot take the focus yet takes it in the next frame, if it is still in the document. */
export function focusWhenShown(element: HTMLElement): void {
  element.focus()
  if (element.ownerDocument.activeElement === element) return
  requestAnimationFrame(() => {
    if (element.isConnected) element.focus()
  })
}
