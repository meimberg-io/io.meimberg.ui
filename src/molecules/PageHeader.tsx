'use client';

// PageHeader — title, description, meta and actions of a page. With
// `titleField` inside a `Form` the title is that field of the form, edited in
// place as the title of a record page is: its error stands under the title,
// its saving state beside it.

import { useId, type HTMLAttributes, type ReactNode } from 'react';
import { Button } from '../atoms/Button';
import { useRecordFormContext } from '../hooks/form-context';
import { useLabels } from '../i18n/context';
import { DEFAULT_RECORD_TITLE_LABELS, RecordTitle, titleErrorOf } from '../internal/record-title';
import { Card } from '../ui/card';
import { cn } from '../lib/cn';
import type { IconComponent } from '../lib/variants';

export interface PageHeaderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'children'> {
  /** The title; with `titleField` what it shows while that field is empty and cannot be edited. */
  title: ReactNode;
  /**
   * The field of the surrounding `Form` the title is, edited in place as `titleField` of `RecordPage`: it reads as
   * the heading and becomes an input on click, Enter or F2, Enter and leaving it save it in a form that saves per
   * field, Escape restores it. Its error stands under the title, its saving state beside it; an empty title reads as
   * the field's `placeholder`, else its label. Whether it is editable follows the definition's `editable`. Throws
   * outside a `Form`.
   */
  titleField?: string;
  /**
   * Untertitel unter dem Titel. String oder JSX-Fragment (für inline-Counts,
   * Highlight-Spans wie `text-destructive-text font-medium`, etc.). Bleibt im
   * `body-sm text-muted-foreground`-Wrapper gerendert — Style-Konsistenz
   * pro PageHeader, Inhalt frei.
   */
  description?: ReactNode;
  /** Glyph/Avatar vor dem Titelblock. */
  leading?: ReactNode;
  /** Zeile unter der Beschreibung (z. B. Badges, Meta-Infos). */
  meta?: ReactNode;
  actionLabel?: string;
  actionIcon?: IconComponent;
  onAction?: () => void;
  /**
   * Zusätzliche Action-Slots rechts neben dem Default-Action-Button (z. B.
   * sekundäre Buttons, Toggles, Counter). Werden vor dem Default-Action-
   * Button gerendert.
   */
  children?: ReactNode;
  /** Frames the header as a panel: a card around title, description, meta and actions. Default false. */
  framed?: boolean;
}

const LAYOUT = 'flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between';

export function PageHeader({
  title,
  titleField,
  description,
  leading,
  meta,
  actionLabel,
  actionIcon,
  onAction,
  children,
  framed = false,
  className,
  ...rest
}: PageHeaderProps) {
  const form = useRecordFormContext();
  const titleLabels = useLabels('recordField', DEFAULT_RECORD_TITLE_LABELS);
  const titleErrorId = useId();
  if (titleField !== undefined && form === null) throw new Error('PageHeader with `titleField` needs a surrounding <Form>.');
  const titleError = titleField === undefined || form === null ? undefined : titleErrorOf(form, titleField);
  const hasActions = children != null || (actionLabel && onAction);
  const content = (
    <>
      <div className="flex min-w-0 items-center gap-3">
        {leading != null && <div data-slot="leading" className="shrink-0">{leading}</div>}
        <div className="min-w-0">
          <h1 className="heading-1 text-foreground tracking-tight">
            {titleField !== undefined && form !== null ? (
              <RecordTitle form={form} name={titleField} fallback={title} errorId={titleError === undefined ? undefined : titleErrorId} labels={titleLabels} />
            ) : (
              title
            )}
          </h1>
          {titleError !== undefined && (
            <p id={titleErrorId} data-slot="title-error" className="body-sm text-destructive-text mt-1.5">
              {titleError}
            </p>
          )}
          {description && (
            <p className="body-sm text-muted-foreground mt-1.5">{description}</p>
          )}
          {meta != null && <div data-slot="meta" className="mt-2 flex flex-wrap items-center gap-2">{meta}</div>}
        </div>
      </div>
      {hasActions && (
        <div data-slot="actions" className="flex flex-wrap items-center gap-2 sm:shrink-0">
          {children}
          {actionLabel && onAction && (
            <Button onClick={onAction} icon={actionIcon}>
              {actionLabel}
            </Button>
          )}
        </div>
      )}
    </>
  );
  return framed ? (
    <Card data-framed="" className={cn(LAYOUT, 'mb-6 p-4 md:p-5', className)} {...rest}>
      {content}
    </Card>
  ) : (
    <div className={cn(LAYOUT, 'mb-8', className)} {...rest}>
      {content}
    </div>
  );
}
