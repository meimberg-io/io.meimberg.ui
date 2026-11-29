// @meimberg/ui root barrel.
//
// Layers (E-07), named by the role of a building block in Atomic Design:
// tokens/ (CSS only, @meimberg/ui/tokens) · layout/ (arrangement without
// controls) · particles/ (the material of atoms: icons, text, dots, spinner,
// key caps) · atoms/ (the smallest control with a task of its own) ·
// molecules/ (a small group with one task) · organisms/ (a section of an
// interface) · templates/ (frame and page types). Vendor primitives live in
// ui/ (subpath @meimberg/ui/ui/*).
//
// Exports are bundled by area in `./exports/*`; a new component registers in
// the barrel of its area, not here.
//
// Lucide icons are not here but in the separate barrel `@meimberg/ui/icons`
// (name collisions: Pill, Tag, Donut).
// Heavy bundles (markdown-editor and RichTextField load TipTap) are not here,
// only on their subpaths; `index.test.ts` checks the module graph for it.
export * from './exports/core'
export * from './exports/selects'
export * from './exports/badges'
export * from './exports/forms'
export * from './exports/layout'
