import React, { useMemo, useState } from 'react';
import { format, isValid, parseISO } from 'date-fns';
import { Calendar as CalendarIcon, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

interface DateTimePickerProps {
  value?: string;
  onChange: (isoValue: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

const toDate = (value?: string) => {
  if (!value) return undefined;
  const parsed = parseISO(value);
  return isValid(parsed) ? parsed : undefined;
};

const toTimeValue = (date?: Date) => {
  if (!date) return '00:00';
  return format(date, 'HH:mm');
};

export const DateTimePicker: React.FC<DateTimePickerProps> = ({
  value,
  onChange,
  placeholder = 'Pick date and time',
  className,
  disabled,
}) => {
  const selected = useMemo(() => toDate(value), [value]);
  const [open, setOpen] = useState(false);
  const [timeValue, setTimeValue] = useState(toTimeValue(selected));

  React.useEffect(() => {
    setTimeValue(toTimeValue(selected));
  }, [selected]);

  const commit = (nextDate: Date, nextTime = timeValue) => {
    const [hours, minutes] = nextTime.split(':').map((part) => Number(part));
    const draft = new Date(nextDate);
    draft.setHours(Number.isFinite(hours) ? hours : 0, Number.isFinite(minutes) ? minutes : 0, 0, 0);
    onChange(draft.toISOString());
  };

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            disabled={disabled}
            className={cn(
              'h-11 flex-1 justify-start rounded-xl border-border/70 bg-muted/[0.08] px-3 text-left font-normal',
              !selected && 'text-muted-foreground',
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4 shrink-0 opacity-70" />
            <span className="truncate">
              {selected ? format(selected, 'MMM d, yyyy · HH:mm') : placeholder}
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-auto p-0"
          align="start"
          onOpenAutoFocus={(event) => event.preventDefault()}
        >
          <Calendar
            mode="single"
            selected={selected}
            onSelect={(date) => {
              if (!date) return;
              commit(date);
            }}
            initialFocus
          />
          <div className="border-t border-border/60 px-3 py-3">
            <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              Time
            </label>
            <Input
              type="time"
              value={timeValue}
              onChange={(event) => {
                const next = event.target.value || '00:00';
                setTimeValue(next);
                if (selected) commit(selected, next);
              }}
              className="h-10 rounded-xl"
            />
          </div>
        </PopoverContent>
      </Popover>
      {selected ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-11 w-11 shrink-0 rounded-xl"
          aria-label="Clear date"
          disabled={disabled}
          onClick={() => onChange('')}
        >
          <X className="h-4 w-4" />
        </Button>
      ) : null}
    </div>
  );
};
