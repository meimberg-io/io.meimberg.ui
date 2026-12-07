'use client';

// PageHeader — title, description, meta and actions of a page. With
// `titleField` inside a `Form` the title is that field of the form, edited in
// place as the title of a record page is: its error stands under the title,
// its saving state beside it.
//
// The actions are data (E-08): the header gives each its size and variant,
// the first as the primary button, up to two more as outline buttons and the
// rest in a menu. They are the page's commands in the command palette.

import { useId, type HTMLAttributes, type ReactNode } from 'react';
import { useRecordFormContext } from '../hooks/form-context';
import { useLabels } from '../i18n/context';
import { PageHeaderActions } from '../internal/page-header-actions';
import { DEFAULT_RECORD_TITLE_LABELS, RecordTitle, titleErrorOf } from '../internal/record-title';
import { visibleActions, type Action } from '../lib/actions';
import { Card } from '../ui/card';
import { cn } from '../lib/cn';
import type { ActionLinkComponent } from '../atoms/ActionButton';
import { MetaItems, shownMetaItems, type MetaRowProps } from './MetaRow';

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
   * The line under the title, a string or JSX with inline counts and highlights (`text-destructive-text
   * font-medium`); it stands in `body-sm` and muted.
   */
  description?: ReactNode;
  /** Glyph or avatar before the title block. Passive: no controls. */
  leading?: ReactNode;
  /**
   * A line above the title that places the page, e.g. its position in a sequence and the record it belongs to; it
   * stands in `caption` and muted, outside the heading, and spans the title block and the actions, so a quiet state
   * can stand at the header's end; the actions then stand under it, level with the last line of the title block.
   */
  eyebrow?: ReactNode;
  /**
   * A picture of the page at the end of the header, after the actions, over the full height of the title block, e.g.
   * a large icon of the step a page shows. In a framed header without a strip it reaches the card's top, end and
   * bottom edge and a hairline closes it off; its content sets the width and fills the height. Decorative and
   * passive; hidden on narrow screens.
   */
  visual?: ReactNode;
  /**
   * A control on the line of the title, before it, e.g. the circle that ticks a record off: it stands at the height
   * of the title's first line, description and meta start under the title.
   */
  titleLeading?: ReactNode;
  /**
   * The row under the description as entries of a `MetaRow` (E-08), e.g. status, kind, owner and dates, or fields of
   * the surrounding form as chips; one height for every entry. An action goes into `actions`.
   */
  meta?: MetaRowProps['items'];
  /**
   * The actions of the page: the first is the primary button, up to two more are outline buttons, the rest sits in
   * a menu. They run on their `shortcut`, the one with `create` on `C`, and the command palette offers them.
   */
  actions?: Action[];
  /** Renders `href` actions; default the link component of `UiProviders`, else a plain anchor. */
  linkComponent?: ActionLinkComponent;
  /** Frames the header as a panel: a card around title, description, meta and actions. Default false. */
  framed?: boolean;
  /**
   * A band inside the panel under the identity line, separated by a hairline, e.g. key figures. Only a framed header
   * shows it.
   */
  strip?: ReactNode;
}

const LAYOUT = 'flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between';

export function PageHeader({
  title,
  titleField,
  titleLeading,
  description,
  leading,
  eyebrow,
  visual,
  meta,
  actions,
  linkComponent,
  framed = false,
  strip,
  className,
  ...rest
}: PageHeaderProps) {
  const form = useRecordFormContext();
  const titleLabels = useLabels('recordField', DEFAULT_RECORD_TITLE_LABELS);
  const titleErrorId = useId();
  if (titleField !== undefined && form === null) throw new Error('PageHeader with `titleField` needs a surrounding <Form>.');
  const titleError = titleField === undefined || form === null ? undefined : titleErrorOf(form, titleField);
  const hasActions = actions !== undefined && visibleActions(actions).length > 0;
  const metaItems = shownMetaItems(meta);
  const hasEyebrow = eyebrow != null && eyebrow !== false;
  const hasVisual = visual != null && visual !== false;
  const hasStrip = framed && strip != null && strip !== false;
  // In a framed header without a strip the visual reaches the card's edges and is closed off by a hairline.
  const bleed = framed && !hasStrip && hasVisual;
  const titleBlock = (
    <div className={cn('flex min-w-0 items-center gap-3', hasEyebrow && 'flex-1')}>
      {leading != null && <div data-slot="leading" className="shrink-0">{leading}</div>}
      {titleLeading != null && titleLeading !== false && (
        <div data-slot="title-leading" className="flex shrink-0 self-start pt-0.5 empty:hidden">
          {titleLeading}
        </div>
      )}
      <div className={cn('min-w-0', hasEyebrow && 'flex-1')}>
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
        {metaItems.length > 0 && (
          <div data-slot="meta" className="caption mt-2 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-muted-foreground">
            <MetaItems items={metaItems} linkComponent={linkComponent} />
          </div>
        )}
      </div>
    </div>
  );
  const actionsBlock = hasActions && (
    <div data-slot="actions" className={cn('flex flex-wrap items-center gap-2 sm:shrink-0', hasEyebrow && 'sm:self-end')}>
      <PageHeaderActions actions={actions ?? []} linkComponent={linkComponent} />
    </div>
  );
  // The eyebrow spans title block and actions, so a state at its end stands at the header's end; the actions then
  // close with the last line of the title block.
  const heading = hasEyebrow ? (
    <div data-slot="heading" className="min-w-0 flex-1">
      <div data-slot="eyebrow" className="caption mb-1.5 text-muted-foreground">
        {eyebrow}
      </div>
      <div className="flex flex-col gap-4 sm:flex-row sm:justify-between">
        {titleBlock}
        {actionsBlock}
      </div>
    </div>
  ) : (
    <>
      {titleBlock}
      {actionsBlock}
    </>
  );
  const content = (
    <>
      {heading}
      {hasVisual && (
        <div
          data-slot="visual"
          aria-hidden
          className={cn('hidden shrink-0 self-stretch sm:flex', bleed && '-my-4 -mr-4 border-l border-border md:-my-5 md:-mr-4.5')}
        >
          {visual}
        </div>
      )}
    </>
  );
  if (hasStrip) {
    return (
      <Card data-framed="" className={cn('mb-6 flex flex-col gap-4 p-4 md:px-4.5 md:py-5', className)} {...rest}>
        <div className={LAYOUT}>{content}</div>
        <div data-slot="header-strip" className="border-t border-border pt-4">
          {strip}
        </div>
      </Card>
    );
  }
  return framed ? (
    <Card data-framed="" className={cn(LAYOUT, 'mb-6 p-4 md:px-4.5 md:py-5', bleed && 'overflow-hidden', className)} {...rest}>
      {content}
    </Card>
  ) : (
    <div className={cn(LAYOUT, 'mb-8', className)} {...rest}>
      {content}
    </div>
  );
}
