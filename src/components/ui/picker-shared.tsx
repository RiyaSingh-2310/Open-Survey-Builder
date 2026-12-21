import * as React from 'react';
import { AlertCircle } from 'lucide-react';

import { cn } from '@/lib/utils';

/**
 * Trigger sizes reuse the radii/heights already used by the app:
 *  - field   → respondent answer inputs (h-14, rounded-[24px], bg-muted/10)
 *  - pill    → filter bars (h-12, rounded-full, bg-muted/[0.14])
 *  - compact → editor settings cards (h-11, rounded-xl, bg-muted/[0.08])
 */
export type PickerVariant = 'field' | 'pill' | 'compact';

export const pickerTriggerClasses: Record<PickerVariant, string> = {
  field: 'h-14 rounded-[24px] border-border/70 bg-muted/10 px-5 text-base',
  pill: 'h-12 rounded-full border-border/70 bg-muted/[0.14] px-4 text-sm',
  compact: 'h-11 rounded-xl border-border/70 bg-muted/[0.08] px-3 text-sm',
};

export const pickerBaseTriggerClasses =
  'w-full justify-start gap-2 font-normal shadow-none focus-visible:ring-1 focus-visible:ring-offset-0';

export const pickerPopoverClasses =
  'w-auto max-w-[calc(100vw-1rem)] max-h-[var(--radix-popover-content-available-height)] overflow-y-auto rounded-[24px] border-border/70 bg-popover p-0 shadow-[0_18px_48px_rgba(15,15,15,0.12)]';

interface FieldMessageProps extends React.HTMLAttributes<HTMLParagraphElement> {
  id?: string;
}

/** Themed validation message used by all picker components. */
export const FieldMessage = React.forwardRef<HTMLParagraphElement, FieldMessageProps>(
  ({ className, children, ...props }, ref) => (
    <p
      ref={ref}
      role="alert"
      className={cn('mt-2 flex items-start gap-1.5 text-xs font-medium text-destructive', className)}
      {...props}
    >
      <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  ),
);
FieldMessage.displayName = 'FieldMessage';
