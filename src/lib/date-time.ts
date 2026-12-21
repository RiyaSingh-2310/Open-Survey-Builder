import { format, isValid, parse } from 'date-fns';

/** Storage formats — identical to what native <input type="date|time"> produced. */
export const DATE_VALUE_FORMAT = 'yyyy-MM-dd';

export interface DateRangeValue {
  from?: string;
  to?: string;
}

export interface TimeParts {
  hours: number;
  minutes: number;
}

export const parseDateValue = (value?: string | null): Date | undefined => {
  if (!value) return undefined;
  const parsed = parse(value, DATE_VALUE_FORMAT, new Date());
  if (!isValid(parsed) || format(parsed, DATE_VALUE_FORMAT) !== value) return undefined;
  return parsed;
};

export const formatDateValue = (date: Date): string => format(date, DATE_VALUE_FORMAT);

export const formatDateDisplay = (value?: string | null): string => {
  const parsed = parseDateValue(value);
  return parsed ? format(parsed, 'MMM d, yyyy') : '';
};

export const parseTimeValue = (value?: string | null): TimeParts | null => {
  if (!value) return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return { hours, minutes };
};

export const formatTimeValue = ({ hours, minutes }: TimeParts): string =>
  `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;

export const formatTimeDisplay = (value?: string | null, use12Hours = true): string => {
  const parts = parseTimeValue(value);
  if (!parts) return '';
  if (!use12Hours) return formatTimeValue(parts);
  const suffix = parts.hours >= 12 ? 'PM' : 'AM';
  const hour12 = parts.hours % 12 === 0 ? 12 : parts.hours % 12;
  return `${hour12}:${String(parts.minutes).padStart(2, '0')} ${suffix}`;
};

/**
 * Parses typed times such as "14:30", "2:30 pm", "230pm", "9", "9am".
 * Returns null when the text is not a real time of day.
 */
export const parseTimeInput = (raw: string): TimeParts | null => {
  const text = raw.trim().toLowerCase().replace(/\s+/g, '');
  if (!text) return null;
  const match = /^(\d{1,2})(?::?(\d{2}))?(am|pm|a|p)?$/.exec(text);
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = match[2] === undefined ? 0 : Number(match[2]);
  const meridiem = match[3];
  if (minutes > 59) return null;
  if (meridiem) {
    if (hours < 1 || hours > 12) return null;
    const isPm = meridiem.startsWith('p');
    hours = (hours % 12) + (isPm ? 12 : 0);
  } else if (hours > 23) {
    return null;
  }
  return { hours, minutes };
};

const compareTime = (a: string, b: string): number => {
  const left = parseTimeValue(a);
  const right = parseTimeValue(b);
  if (!left || !right) return 0;
  return left.hours * 60 + left.minutes - (right.hours * 60 + right.minutes);
};

export interface DateValidationOptions {
  required?: boolean;
  min?: string;
  max?: string;
}

export const validateDateValue = (
  value: string | undefined | null,
  { required, min, max }: DateValidationOptions = {},
): string | null => {
  if (!value) return required ? 'Select a date.' : null;
  if (!parseDateValue(value)) return 'Enter a valid date.';
  if (min && value < min) return `Date must be on or after ${formatDateDisplay(min)}.`;
  if (max && value > max) return `Date must be on or before ${formatDateDisplay(max)}.`;
  return null;
};

export interface TimeValidationOptions {
  required?: boolean;
  min?: string;
  max?: string;
  use12Hours?: boolean;
}

export const validateTimeValue = (
  value: string | undefined | null,
  { required, min, max, use12Hours = true }: TimeValidationOptions = {},
): string | null => {
  if (!value) return required ? 'Select a time.' : null;
  if (!parseTimeValue(value)) return 'Enter a valid time, for example 2:30 PM.';
  if (min && compareTime(value, min) < 0) return `Time must be ${formatTimeDisplay(min, use12Hours)} or later.`;
  if (max && compareTime(value, max) > 0) return `Time must be ${formatTimeDisplay(max, use12Hours)} or earlier.`;
  return null;
};

export interface DateRangeValidationOptions extends DateValidationOptions {
  maxDays?: number;
}

export const validateDateRangeValue = (
  value: DateRangeValue | undefined | null,
  { required, min, max, maxDays }: DateRangeValidationOptions = {},
): string | null => {
  const from = value?.from;
  const to = value?.to;
  if (!from && !to) return required ? 'Select a start and end date.' : null;
  if (!from || !to) return 'Select both a start and an end date.';
  const fromError = validateDateValue(from, { min, max });
  if (fromError) return `Start date: ${fromError}`;
  const toError = validateDateValue(to, { min, max });
  if (toError) return `End date: ${toError}`;
  if (to < from) return 'End date must be on or after the start date.';
  if (maxDays) {
    const start = parseDateValue(from)!;
    const end = parseDateValue(to)!;
    const days = Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
    if (days > maxDays) return `Choose a range of ${maxDays} days or fewer.`;
  }
  return null;
};

export const isDateWithinRange = (iso: string | Date, range?: DateRangeValue): boolean => {
  if (!range?.from && !range?.to) return true;
  const date = iso instanceof Date ? iso : new Date(iso);
  if (Number.isNaN(date.getTime())) return false;
  const day = formatDateValue(date);
  if (range.from && day < range.from) return false;
  if (range.to && day > range.to) return false;
  return true;
};
