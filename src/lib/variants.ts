// Gemeinsames Vokabular der Controls: eine Größen-Skala, semantische Töne,
// Breakpoints für `compactBelow` und der Icon-Komponenten-Typ.
//
// Die Klassen-Strings stehen hier als Literale, damit Tailwind sie beim Scan
// der Package-Quelle findet.

import type {ComponentType} from 'react'
import type {LucideProps} from 'lucide-react'
import type {IconSize} from '../particles/Icon'

/** Control-Skala: sm 26 · md 30 (Standard) · lg 40 px. */
export type ControlSize = 'sm' | 'md' | 'lg'

/**
 * Semantische Farbe. `neutral` mappt auf die Grautöne (`--secondary`, `--surface-2`, `--muted-foreground`); `ai` markiert,
 * was ein Modell für den Nutzer tut, etwa Vorschlagen, Ausformulieren, Zusammenfassen.
 */
export type Tone = 'neutral' | 'primary' | 'success' | 'warning' | 'info' | 'destructive' | 'ai'

/** Tailwind-Breakpoint für `compactBelow`; `none` = nie kompakt. */
export type Breakpoint = 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'none'

/** Icon als Komponenten-Referenz (Lucide oder kompatibel); die Komponente setzt die Größe. */
export type IconComponent = ComponentType<LucideProps>

export interface ControlSizeSpec {
  /** Höhe in px. */
  px: number
  /** Tailwind-Höhenklasse. */
  height: string
  /** Quadrat derselben Höhe (Icon-only-Controls). */
  square: string
  /** Typografie-Rolle. */
  text: string
  /** Icon-Größe auf der `Icon`-Skala. */
  icon: IconSize
  /** Icon-Größe als Klasse für verschachtelte SVGs. */
  iconClass: string
}

export const CONTROL_SIZE: Record<ControlSize, ControlSizeSpec> = {
  sm: {px: 26, height: 'h-6.5', square: 'size-6.5', text: 'caption', icon: 'sm', iconClass: '[&_svg]:size-3.5'},
  md: {px: 30, height: 'h-7.5', square: 'size-7.5', text: 'body-sm', icon: 'sm', iconClass: '[&_svg]:size-3.5'},
  lg: {px: 40, height: 'h-10', square: 'size-10', text: 'body', icon: 'md', iconClass: '[&_svg]:size-4'},
}

/** Sichtbarkeit eines Labels mit `compactBelow`: unterhalb des Breakpoints ausgeblendet. */
export const SHOW_FROM: Record<Breakpoint, string> = {
  sm: 'hidden sm:inline-flex',
  md: 'hidden md:inline-flex',
  lg: 'hidden lg:inline-flex',
  xl: 'hidden xl:inline-flex',
  '2xl': 'hidden 2xl:inline-flex',
  none: 'inline-flex',
}
