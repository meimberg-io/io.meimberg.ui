// @meimberg/ui — Root-Barrel.
//
// Layers: particles/ (tokens-level building blocks: text, layout, icons) ·
// atoms/ (one element: controls and display) · molecules/ (compositions of
// 2+ elements) · organisms/ (app shell and large compositions, modals, heavy
// parts) · templates/ (page-level layouts). Vendor primitives live in ui/
// (subpath @meimberg/ui/ui/*).
//
// Die Exporte sind nach Bereichen in `./exports/*` gebündelt; neue
// Komponenten tragen sich im Barrel ihres Bereichs ein, nicht hier.
//
// Lucide-Icons sind bewusst NICHT hier, sondern im separaten Barrel
// `@meimberg/ui/icons` (Namens-Kollisionen: Pill/Tag/Donut).
// Schwere Bundles (markdown-editor = TipTap) sind NICHT hier, nur via Subpath.
export * from './exports/core'
export * from './exports/selects'
export * from './exports/badges'
export * from './exports/forms'
export * from './exports/layout'
