import * as React from 'react';
import { addDays, endOfMonth, startOfMonth, subDays } from 'date-fns';
import { ArrowRight, CalendarRange, X } from 'lucide-react';
import type { DateRange } from 'react-day-picker';

import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  FieldMessage,
  pickerBaseTriggerClasses,
  pickerPopoverClasses,
  pickerTriggerClasses,
  type PickerVariant,
} from '@/components/ui/picker-shared';
import { useIsMobile } from '@/hooks/use-mobile';
import {
  formatDateDisplay,
  formatDateValue,
  parseDateValue,
  validateDateRangeValue,
  type DateRangeValue,
} from '@/lib/date-time';
import { cn } from '@/lib/utils';

export interface DateRangePickerProps {
  /** `{ from, to }` as `yyyy-MM-dd` strings. */
  value?: DateRangeValue;
  onChange: (value: DateRangeValue) => void;
  min?: string;
  max?: string;
  /** Reject ranges longer than this many days (inclusive). */
  maxDays?: number;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  clearable?: boolean;
  /** Show quick presets (Today, Last 7 days, …). */
  presets?: boolean;
  variant?: PickerVariant;
  id?: string;
  'aria-label'?: string;
  error?: string | null;
  className?: string;
}

const toRange = (value?: DateRangeValue): DateRange | undefined => {
  const from = parseDateValue(value?.from);
  const to = parseDateValue(value?.to);
  if (!from && !to) return undefined;
  return { from, to };
};

export const DateRangePicker = React.forwardRef<HTMLButtonElement, DateRangePickerProps>(
  (
    {
      value,
      onChange,
      min,
      max,
      maxDays,
      placeholder = 'Select date range',
      disabled,
      required,
      clearable = true,
      presets = true,
      variant = 'pill',
      id,
      'aria-label': ariaLabel,
      error,
      className,
    },
    ref,
  ) => {
    const isMobile = useIsMobile();
    const [open, setOpen] = React.useState(false);
    const [draft, setDraft] = React.useState<DateRange | undefined>(toRange(value));
    const [draftError, setDraftError] = React.useState<string | null>(null);
    const generatedId = React.useId();
    const messageId = `${id ?? generatedId}-message`;
    const hasValue = Boolean(value?.from || value?.to);
    const externalMessage = error ?? (hasValue ? validateDateRangeValue(value, { min, max, maxDays }) : null);
    const minDate = parseDateValue(min);
    const maxDate = parseDateValue(max);

    React.useEffect(() => {
      if (open) {
        setDraft(toRange(value));
        setDraftError(null);
      }
    }, [open, value]);

    const apply = (range: DateRangeValue, close: boolean) => {
      const problem = validateDateRangeValue(range, { min, max, maxDays });
      if (problem) {
        setDraftError(problem);
        return;
      }
      setDraftError(null);
      onChange(range);
      if (close) setOpen(false);
    };

    const today = new Date();
    const presetItems: Array<{ label: string; range: DateRange }> = [
      { label: 'Today', range: { from: today, to: today } },
      { label: 'Last 7 days', range: { from: subDays(today, 6), to: today } },
      { label: 'Last 30 days', range: { from: subDays(today, 29), to: today } },
      { label: 'This month', range: { from: startOfMonth(today), to: today < endOfMonth(today) ? today : endOfMonth(today) } },
    ];

    const label = (() => {
      if (value?.from && value?.to) {
        return `${formatDateDisplay(value.from)} – ${formatDateDisplay(value.to)}`;
      }
      if (value?.from) return `${formatDateDisplay(value.from)} – …`;
      return placeholder;
    })();

    return (
      <div className={cn('w-full', className)}>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              ref={ref}
              id={id}
              type="button"
              variant="outline"
              disabled={disabled}
              aria-label={ariaLabel}
              aria-invalid={externalMessage ? true : undefined}
              aria-describedby={externalMessage ? messageId : undefined}
              className={cn(
                pickerBaseTriggerClasses,
                pickerTriggerClasses[variant],
                !hasValue && 'text-muted-foreground',
                externalMessage && 'border-destructive/60 focus-visible:ring-destructive/40',
              )}
            >
              <CalendarRange className="h-4 w-4 shrink-0 opacity-70" />
              <span className="truncate">{label}</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent className={pickerPopoverClasses} align="start" collisionPadding={8}>
            {presets ? (
              <div className="flex flex-wrap gap-1.5 border-b border-border/60 px-3 py-3">
                {presetItems.map((preset) => (
                  <Button
                    key={preset.label}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 rounded-full border-border/70 px-3 text-xs"
                    onClick={() => {
                      const range = { from: formatDateValue(preset.range.from!), to: formatDateValue(preset.range.to!) };
                      setDraft(preset.range);
                      apply(range, true);
                    }}
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>
            ) : null}

            <Calendar
              mode="range"
              numberOfMonths={isMobile ? 1 : 2}
              selected={draft}
              defaultMonth={draft?.from ?? (draft?.to ? addDays(draft.to, -30) : undefined)}
              onSelect={(range) => {
                setDraft(range);
                setDraftError(null);
                if (range?.from && range?.to) {
                  apply({ from: formatDateValue(range.from), to: formatDateValue(range.to) }, false);
                }
              }}
              fromDate={minDate}
              toDate={maxDate}
              initialFocus
            />

            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 border-t border-border/60 px-3 py-3 text-sm">
              <div className="rounded-full border border-border/70 bg-muted/[0.08] px-3 py-1.5 text-center">
                <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Start</span>
                <span className={cn(!draft?.from && 'text-muted-foreground')}>
                  {draft?.from ? formatDateDisplay(formatDateValue(draft.from)) : 'Pick a date'}
                </span>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <div className="rounded-full border border-border/70 bg-muted/[0.08] px-3 py-1.5 text-center">
                <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">End</span>
                <span className={cn(!draft?.to && 'text-muted-foreground')}>
                  {draft?.to ? formatDateDisplay(formatDateValue(draft.to)) : 'Pick a date'}
                </span>
              </div>
            </div>

            {draftError ? <div className="px-3 pb-1"><FieldMessage id={messageId}>{draftError}</FieldMessage></div> : null}

            <div className="flex items-center justify-between gap-2 border-t border-border/60 px-3 py-2">
              {clearable && hasValue && !required ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="rounded-full text-muted-foreground"
                  onClick={() => {
                    setDraft(undefined);
                    onChange({});
                    setOpen(false);
                  }}
                >
                  <X className="h-3.5 w-3.5" />
                  Clear
                </Button>
              ) : (
                <span />
              )}
              <Button
                type="button"
                size="sm"
                className="rounded-full"
                onClick={() => {
                  if (draft?.from && !draft.to) {
                    setDraftError('Select both a start and an end date.');
                    return;
                  }
                  setOpen(false);
                }}
              >
                Done
              </Button>
            </div>
          </PopoverContent>
        </Popover>
        {externalMessage ? <FieldMessage id={messageId}>{externalMessage}</FieldMessage> : null}
      </div>
    );
  },
);
DateRangePicker.displayName = 'DateRangePicker';
