'use client';

import * as React from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";

import { cn } from "../lib/cn";

// Optionaler `tone` für Range/Thumb-Farbe — z. B. "success" für einen
// abgeschlossenen Fortschritt (grüner Balken).
type SliderTone = 'primary' | 'success'

// The thumb carries the role `slider`: its name, description, id and validity
// stand there, not on the root, or assistive technology finds a slider without
// a name.
interface SliderProps
  extends Omit<
    React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root>,
    'aria-label' | 'aria-labelledby' | 'aria-describedby' | 'aria-invalid' | 'id'
  > {
  tone?: SliderTone
  id?: string
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean
  /** The value as words, announced instead of the bare number, e.g. `25 %`. */
  getValueText?: (value: number) => string
}

const Slider = React.forwardRef<
  React.ElementRef<typeof SliderPrimitive.Root>,
  SliderProps
>(({ className, tone = 'primary', id, 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledBy, 'aria-describedby': ariaDescribedBy, 'aria-invalid': ariaInvalid, getValueText, ...props }, ref) => {
  const rangeColor = tone === 'success' ? 'bg-success' : 'bg-primary'
  const thumbBorder = tone === 'success' ? 'border-success' : 'border-primary'
  const values = props.value ?? props.defaultValue ?? []
  return (
    <SliderPrimitive.Root
      ref={ref}
      className={cn("relative flex w-full touch-none select-none items-center", className)}
      {...props}
    >
      <SliderPrimitive.Track className="relative h-2 w-full grow overflow-hidden rounded-full bg-secondary cursor-pointer">
        <SliderPrimitive.Range className={cn("absolute h-full transition-colors", rangeColor)} />
      </SliderPrimitive.Track>
      {(values.length === 0 ? [undefined] : values).map((value, index) => (
        <SliderPrimitive.Thumb
          key={index}
          id={index === 0 ? id : undefined}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={ariaDescribedBy}
          aria-invalid={ariaInvalid}
          aria-valuetext={value === undefined || getValueText === undefined ? undefined : getValueText(value)}
          className={cn("block size-5 rounded-full border-2 bg-background ring-offset-background transition-colors cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive", thumbBorder)}
        />
      ))}
    </SliderPrimitive.Root>
  )
});
Slider.displayName = SliderPrimitive.Root.displayName;

export { Slider };
