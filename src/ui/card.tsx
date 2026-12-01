'use client';

import * as React from "react";

import { cn } from "../lib/cn";

// Vendor-Änderung (Phase 3): `interactive` ergänzt den Hover-Akzent
// (`hover-card`: Border-Shift + Shadow) und den Pointer-Cursor für klickbare
// Karten. Seit E-12 ist die Karte die Rolle `surface-card` und kennt den
// Sekundärbereich `CardSecondary`.
interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Klickbare Karte: Hover-Akzent (`hover-card`) + `cursor-pointer`. */
  interactive?: boolean;
}

const Card = React.forwardRef<HTMLDivElement, CardProps>(({ className, interactive = false, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("surface-card has-[>[data-slot=card-secondary]]:overflow-hidden", interactive && "hover-card cursor-pointer", className)}
    {...props}
  />
));
Card.displayName = "Card";

const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("flex flex-col space-y-1.5 p-6", className)} {...props} />
  ),
);
CardHeader.displayName = "CardHeader";

const CardTitle = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <h3 ref={ref} className={cn("heading-2 tracking-tight", className)} {...props} />
  ),
);
CardTitle.displayName = "CardTitle";

const CardDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className, ...props }, ref) => (
    <p ref={ref} className={cn("body-sm text-muted-foreground", className)} {...props} />
  ),
);
CardDescription.displayName = "CardDescription";

const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => <div ref={ref} className={cn("p-6 pt-0", className)} {...props} />,
);
CardContent.displayName = "CardContent";

const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("flex items-center p-6 pt-0", className)} {...props} />
  ),
);
CardFooter.displayName = "CardFooter";

interface CardSecondaryProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** The values the card adds, at the left; they wrap. */
  children?: React.ReactNode;
  /** An input, right-aligned at the card's edge. */
  end?: React.ReactNode;
  /** Opens or closes the area. Default: open as soon as it has `children` or `end`. */
  open?: boolean;
}

function hasContent(node: React.ReactNode): boolean {
  return node !== null && node !== undefined && node !== false && node !== "";
}

/**
 * The secondary area of a card: at its bottom, full width, a hairline above and a ground one step below the card.
 * Without content, or with `open={false}`, it is closed: no height, not focusable, hidden from assistive technology.
 * It opens and closes by animating its rows between `0fr` and `1fr`. The card clips it (`overflow: hidden`) while it
 * holds one.
 */
const CardSecondary = React.forwardRef<HTMLDivElement, CardSecondaryProps>(
  ({ className, children, end, open, ...props }, ref) => {
    const shown = (open ?? true) && (hasContent(children) || hasContent(end));
    return (
      <div
        ref={ref}
        data-slot="card-secondary"
        data-state={shown ? "open" : "closed"}
        inert={!shown}
        className={cn(
          "grid grid-rows-[0fr] transition-[grid-template-rows] motion-layout data-[state=open]:grid-rows-[1fr]",
          className,
        )}
        {...props}
      >
        <div className="min-h-0 overflow-hidden">
          <div data-slot="card-secondary-body" className="surface-secondary flex items-start gap-x-3 px-card-x py-card-y">
            <div data-slot="card-secondary-values" className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
              {children}
            </div>
            {hasContent(end) && (
              <div data-slot="card-secondary-end" className="ml-auto flex shrink-0 items-center">
                {end}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  },
);
CardSecondary.displayName = "CardSecondary";

export type { CardProps, CardSecondaryProps };
export { Card, CardSecondary, CardHeader, CardFooter, CardTitle, CardDescription, CardContent };
