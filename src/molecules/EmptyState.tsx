'use client';

// EmptyState — a state without content: icon, title, description and at most
// one way out. The way out is an action as data (E-08): one that creates
// (`create`) stands as the primary button, any other with a frame. An action
// that neither runs, navigates, opens a form nor a menu is a mistake of the
// app, which the console names during development instead of hiding the button.

import { useEffect, type HTMLAttributes } from 'react';
import { actionDoesSomething, type Action } from '../lib/actions';
import { cn } from '../lib/cn';
import type { IconComponent } from '../lib/variants';
import { ActionButton, type ActionLinkComponent } from '../atoms/ActionButton';

export type EmptyStateVariant = 'plain' | 'dashed';

export interface EmptyStateProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  icon?: IconComponent;
  title: string;
  description: string;
  /**
   * The way out of the state, e.g. "Create project" (`create`, `run` or `href`) or "Try again". A `create` action is
   * the primary button, any other an outline button; one with `link` and `href` reads as a text link.
   */
  action?: Action;
  /** Renders an `href` action; default the link component of `UiProviders`, else a plain anchor. */
  linkComponent?: ActionLinkComponent;
  /**
   * Visuelle Form.
   * - `plain` (Default) — große, zentrierte Page-Hero (size-20-Icon, py-20).
   * - `dashed` — Section-Empty mit gestricheltem Border (`p-12`, 32px-Icon,
   *   heading-3). Für gefilterte Listen-/Grid-Leerzustände.
   */
  variant?: EmptyStateVariant;
  /**
   * Element of the title. Default `h3`. `p` where the state is a message
   * inside a zone (a table, a list) and not a section of the page, so it
   * cannot break the order of the headings around it.
   */
  titleAs?: 'h2' | 'h3' | 'h4' | 'p';
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  linkComponent,
  variant = 'plain',
  titleAs: Title = 'h3',
  className,
  ...rest
}: EmptyStateProps) {
  useWarnIdleAction(action);
  const resolvedAction =
    action !== undefined && !action.hidden ? (
      <ActionButton action={action} variant={action.create === true ? 'solid' : 'outline'} linkComponent={linkComponent} />
    ) : null;

  if (variant === 'dashed') {
    return (
      <div
        className={cn(
          'flex flex-col items-center rounded-lg border border-dashed border-border bg-card p-12 text-center',
          className,
        )}
        {...rest}
      >
        {Icon && <Icon className="size-8 text-muted-foreground mb-3" />}
        <Title className="heading-3 text-foreground mb-1">{title}</Title>
        <p className="body-sm text-muted-foreground max-w-sm">{description}</p>
        {resolvedAction && <div className="mt-3">{resolvedAction}</div>}
      </div>
    );
  }

  return (
    <div className={cn('flex flex-col items-center justify-center py-20 text-center', className)} {...rest}>
      {Icon && (
        <div className="relative mb-6">
          <div className="flex size-20 items-center justify-center rounded-2xl bg-surface-2 border border-border">
            <Icon aria-hidden className="size-10 text-muted-foreground/60" />
          </div>
          <div className="absolute -inset-1 rounded-2xl bg-primary/5 blur-xl -z-10" />
        </div>
      )}
      <Title className="heading-2 font-semibold text-foreground mb-2">{title}</Title>
      <p className="body text-muted-foreground max-w-xs mb-6">{description}</p>
      {resolvedAction}
    </div>
  );
}

/** Names an action that does nothing in the console during development; the button would lead nowhere. */
function useWarnIdleAction(action: Action | undefined): void {
  const idle = action !== undefined && !action.hidden && !actionDoesSomething(action);
  const id = action?.id;
  useEffect(() => {
    if (!idle || typeof process === 'undefined' || process.env.NODE_ENV === 'production') return;
    console.warn(`EmptyState: the action "${id}" neither runs, navigates, opens a form nor a menu. Give it \`run\`, \`href\` or \`input\`, or leave it out.`);
  }, [idle, id]);
}
