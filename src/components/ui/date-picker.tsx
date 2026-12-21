import * as React from 'react';
import { Calendar as CalendarIcon, X } from 'lucide-react';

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
import {
  formatDateDisplay,
  formatDateValue,
  parseDateValue,
  validateDateValue,
} from '@/lib/date-time';
import { cn } from '@/lib/utils';

export interface DatePickerProps {
  /** `yyyy-MM-dd` (same value a native date input stores). */
  value?: string;
  onChange: (value: string) => void;
  /** Earliest selectable date, `yyyy-MM-dd`. */
  min?: string;
  /** Latest selectable date, `yyyy-MM-dd`. */
  max?: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  clearable?: boolean;
  variant?: PickerVariant;
  id?: string;
  'aria-label'?: string;
  /** Explicit error text; otherwise the value is validated against min/max. */
  error?: string | null;
  className?: string;
}

export const DatePicker = React.forwardRef<HTMLButtonElement, DatePickerProps>(
  (
    {
      value,
      onChange,
      min,
      max,
      placeholder = 'Select date',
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
    const generatedId = React.useId();
    const messageId = `${id ?? generatedId}-message`;
    const selected = parseDateValue(value);
    const minDate = parseDateValue(min);
    const maxDate = parseDateValue(max);
    const message = error ?? validateDateValue(value, { required: false, min, max });
    const startYear = (minDate ?? new Date(new Date().getFullYear() - 100, 0, 1)).getFullYear();
    const endYear = (maxDate ?? new Date(new Date().getFullYear() + 20, 11, 31)).getFullYear();

    return (
      <div className={cn('w-full', className)}>
        <div className="flex items-center gap-2">
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <Button
                ref={ref}
                id={id}
                type="button"
                variant="outline"
                disabled={disabled}
                aria-label={ariaLabel}
                aria-invalid={message ? true : undefined}
                aria-describedby={message ? messageId : undefined}
                aria-required={required || undefined}
                data-state-empty={selected ? undefined : 'true'}
                className={cn(
                  pickerBaseTriggerClasses,
                  pickerTriggerClasses[variant],
                  !selected && 'text-muted-foreground',
                  message && 'border-destructive/60 focus-visible:ring-destructive/40',
                )}
              >
                <CalendarIcon className="h-4 w-4 shrink-0 opacity-70" />
                <span className="truncate">{selected ? formatDateDisplay(value) : placeholder}</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent className={pickerPopoverClasses} align="start">
              <Calendar
                mode="single"
                selected={selected}
                defaultMonth={selected ?? maxDate ?? undefined}
                onSelect={(date) => {
                  if (!date) return;
                  onChange(formatDateValue(date));
                  setOpen(false);
                }}
                captionLayout="dropdown-buttons"
                fromYear={startYear}
                toYear={endYear}
                fromDate={minDate}
                toDate={maxDate}
                initialFocus
              />
              <div className="flex items-center justify-between gap-2 border-t border-border/60 px-3 py-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="rounded-full"
                  onClick={() => {
                    const today = new Date();
                    const todayValue = formatDateValue(today);
                    if (validateDateValue(todayValue, { min, max })) return;
                    onChange(todayValue);
                    setOpen(false);
                  }}
                  disabled={Boolean(validateDateValue(formatDateValue(new Date()), { min, max }))}
                >
                  Today
                </Button>
                {clearable && selected && !required ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="rounded-full text-muted-foreground"
                    onClick={() => {
                      onChange('');
                      setOpen(false);
                    }}
                  >
                    <X className="h-3.5 w-3.5" />
                    Clear
                  </Button>
                ) : null}
              </div>
            </PopoverContent>
          </Popover>
        </div>
        {message ? <FieldMessage id={messageId}>{message}</FieldMessage> : null}
      </div>
    );
  },
);
DatePicker.displayName = 'DatePicker';
