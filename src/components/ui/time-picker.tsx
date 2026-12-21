import * as React from 'react';
import { Clock, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  FieldMessage,
  pickerBaseTriggerClasses,
  pickerPopoverClasses,
  pickerTriggerClasses,
  type PickerVariant,
} from '@/components/ui/picker-shared';
import {
  formatTimeDisplay,
  formatTimeValue,
  parseTimeInput,
  parseTimeValue,
  validateTimeValue,
} from '@/lib/date-time';
import { cn } from '@/lib/utils';

export interface TimePickerProps {
  /** `HH:mm` 24-hour value (same value a native time input stores). */
  value?: string;
  onChange: (value: string) => void;
  /** Earliest allowed time, `HH:mm`. */
  min?: string;
  /** Latest allowed time, `HH:mm`. */
  max?: string;
  /** Minute step used by the minute column. Typed values may use any minute. */
  minuteStep?: number;
  use12Hours?: boolean;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  clearable?: boolean;
  variant?: PickerVariant;
  id?: string;
  'aria-label'?: string;
  error?: string | null;
  className?: string;
}

const columnButtonClasses = (active: boolean) =>
  cn(
    'flex h-9 w-full items-center justify-center rounded-full text-sm transition-colors',
    'hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring',
    active && 'bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground',
  );

const Column: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="flex min-w-[64px] flex-col">
    <p className="px-2 pb-1 text-center text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
      {label}
    </p>
    <div
      role="listbox"
      aria-label={label}
      className="h-44 space-y-1 overflow-y-auto overscroll-contain px-1 pb-1"
    >
      {children}
    </div>
  </div>
);

export const TimePicker = React.forwardRef<HTMLButtonElement, TimePickerProps>(
  (
    {
      value,
      onChange,
      min,
      max,
      minuteStep = 5,
      use12Hours = true,
      placeholder = 'Select time',
      disabled,
      required,
      clearable = true,
      variant = 'field',
      id,
      'aria-label': ariaLabel,
      error,
      className,
    },
    ref,
  ) => {
    const [open, setOpen] = React.useState(false);
    const [draft, setDraft] = React.useState('');
    const [draftError, setDraftError] = React.useState<string | null>(null);
    const generatedId = React.useId();
    const messageId = `${id ?? generatedId}-message`;
    const parts = parseTimeValue(value);
    const externalMessage = error ?? validateTimeValue(value, { min, max, use12Hours });
    const message = draftError ?? externalMessage;

    React.useEffect(() => {
      if (open) {
        setDraft(value ? formatTimeDisplay(value, use12Hours) : '');
        setDraftError(null);
      }
    }, [open, value, use12Hours]);

    const commit = (next: { hours: number; minutes: number }, close = false): boolean => {
      const nextValue = formatTimeValue(next);
      const problem = validateTimeValue(nextValue, { min, max, use12Hours });
      if (problem) {
        setDraftError(problem);
        return false;
      }
      setDraftError(null);
      setDraft(formatTimeDisplay(nextValue, use12Hours));
      onChange(nextValue);
      if (close) setOpen(false);
      return true;
    };

    const hours = use12Hours
      ? Array.from({ length: 12 }, (_, index) => (index === 0 ? 12 : index))
      : Array.from({ length: 24 }, (_, index) => index);
    const minutes = Array.from({ length: Math.ceil(60 / minuteStep) }, (_, index) => index * minuteStep).filter(
      (minute) => minute < 60,
    );
    const isPm = (parts?.hours ?? 0) >= 12;
    const currentHour = parts ? (use12Hours ? (parts.hours % 12 === 0 ? 12 : parts.hours % 12) : parts.hours) : null;

    const selectHour = (hour: number) => {
      const base = parts ?? { hours: 0, minutes: 0 };
      const hours24 = use12Hours ? (hour % 12) + (isPm ? 12 : 0) : hour;
      commit({ hours: hours24, minutes: base.minutes });
    };
    const selectMinute = (minute: number) => {
      const base = parts ?? { hours: use12Hours && isPm ? 12 : 0, minutes: 0 };
      commit({ hours: base.hours, minutes: minute });
    };
    const selectPeriod = (pm: boolean) => {
      const base = parts ?? { hours: 0, minutes: 0 };
      commit({ hours: (base.hours % 12) + (pm ? 12 : 0), minutes: base.minutes });
    };

    const commitDraft = () => {
      if (!draft.trim()) {
        if (required && !parts) {
          setDraftError('Select a time.');
          return;
        }
        setOpen(false);
        return;
      }
      const parsed = parseTimeInput(draft);
      if (!parsed) {
        setDraftError('Enter a valid time, for example 2:30 PM.');
        return;
      }
      commit(parsed, true);
    };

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
              aria-invalid={message && !open ? true : undefined}
              aria-describedby={message && !open ? messageId : undefined}
              aria-required={required || undefined}
              className={cn(
                pickerBaseTriggerClasses,
                pickerTriggerClasses[variant],
                !parts && 'text-muted-foreground',
                externalMessage && 'border-destructive/60 focus-visible:ring-destructive/40',
              )}
            >
              <Clock className="h-4 w-4 shrink-0 opacity-70" />
              <span className="truncate">{parts ? formatTimeDisplay(value, use12Hours) : placeholder}</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent className={cn(pickerPopoverClasses, 'p-3')} align="start">
            {/* Not a <form>: React portals bubble submit events to any ancestor survey form. */}
            <div className="mb-3">
              <label
                htmlFor={`${id ?? generatedId}-typed`}
                className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground"
              >
                Type a time
              </label>
              <Input
                id={`${id ?? generatedId}-typed`}
                value={draft}
                inputMode="text"
                autoComplete="off"
                placeholder={use12Hours ? 'e.g. 2:30 PM' : 'e.g. 14:30'}
                aria-invalid={draftError ? true : undefined}
                aria-describedby={draftError ? messageId : undefined}
                onChange={(event) => {
                  setDraft(event.target.value);
                  setDraftError(null);
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    event.stopPropagation();
                    commitDraft();
                  }
                }}
                onBlur={() => {
                  if (draft.trim() && parseTimeInput(draft) === null) {
                    setDraftError('Enter a valid time, for example 2:30 PM.');
                  }
                }}
                className={cn(
                  'h-10 rounded-full border-border/70 bg-muted/[0.08] px-4 text-sm shadow-none focus-visible:ring-1 focus-visible:ring-offset-0',
                  draftError && 'border-destructive/60',
                )}
              />
            </div>

            <div className="flex gap-1">
              <Column label={use12Hours ? 'Hour' : 'Hours'}>
                {hours.map((hour) => (
                  <button
                    key={hour}
                    type="button"
                    role="option"
                    aria-selected={currentHour === hour}
                    className={columnButtonClasses(currentHour === hour)}
                    onClick={() => selectHour(hour)}
                  >
                    {String(hour).padStart(2, '0')}
                  </button>
                ))}
              </Column>
              <Column label="Min">
                {minutes.map((minute) => (
                  <button
                    key={minute}
                    type="button"
                    role="option"
                    aria-selected={parts?.minutes === minute}
                    className={columnButtonClasses(parts?.minutes === minute)}
                    onClick={() => selectMinute(minute)}
                  >
                    {String(minute).padStart(2, '0')}
                  </button>
                ))}
              </Column>
              {use12Hours ? (
                <Column label="AM/PM">
                  {(['AM', 'PM'] as const).map((period) => (
                    <button
                      key={period}
                      type="button"
                      role="option"
                      aria-selected={parts ? (period === 'PM') === isPm : false}
                      className={columnButtonClasses(parts ? (period === 'PM') === isPm : false)}
                      onClick={() => selectPeriod(period === 'PM')}
                    >
                      {period}
                    </button>
                  ))}
                </Column>
              ) : null}
            </div>

            {draftError ? <FieldMessage id={messageId}>{draftError}</FieldMessage> : null}

            <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/60 pt-3">
              {clearable && parts && !required ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="rounded-full text-muted-foreground"
                  onClick={() => {
                    onChange('');
                    setDraft('');
                    setDraftError(null);
                    setOpen(false);
                  }}
                >
                  <X className="h-3.5 w-3.5" />
                  Clear
                </Button>
              ) : (
                <span />
              )}
              <Button type="button" size="sm" className="rounded-full" onClick={commitDraft}>
                Done
              </Button>
            </div>
          </PopoverContent>
        </Popover>
        {!open && externalMessage ? <FieldMessage id={messageId}>{externalMessage}</FieldMessage> : null}
      </div>
    );
  },
);
TimePicker.displayName = 'TimePicker';
