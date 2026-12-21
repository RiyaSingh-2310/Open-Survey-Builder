import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { DatePicker } from '@/components/ui/date-picker';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { TimePicker } from '@/components/ui/time-picker';
import { validateTextAnswer } from '@/lib/answer-values';
import {
  formatDateValue,
  formatTimeDisplay,
  isDateWithinRange,
  parseDateValue,
  parseTimeInput,
  parseTimeValue,
  validateDateRangeValue,
  validateDateValue,
  validateTimeValue,
} from '@/lib/date-time';
import type { Question } from '@/types/survey';

describe('date helpers', () => {
  it('round-trips yyyy-MM-dd and rejects impossible dates', () => {
    const parsed = parseDateValue('2026-12-21');
    expect(parsed).toBeDefined();
    expect(formatDateValue(parsed!)).toBe('2026-12-21');
    expect(parseDateValue('2026-02-30')).toBeUndefined();
    expect(parseDateValue('not-a-date')).toBeUndefined();
  });

  it('validates required, min and max', () => {
    expect(validateDateValue('', { required: true })).toBe('Select a date.');
    expect(validateDateValue('', {})).toBeNull();
    expect(validateDateValue('2026-13-01')).toBe('Enter a valid date.');
    expect(validateDateValue('2026-01-01', { min: '2026-06-01' })).toMatch(/on or after Jun 1, 2026/);
    expect(validateDateValue('2026-12-01', { max: '2026-06-01' })).toMatch(/on or before Jun 1, 2026/);
    expect(validateDateValue('2026-06-01', { min: '2026-06-01', max: '2026-06-01' })).toBeNull();
  });
});

describe('time helpers', () => {
  it('parses stored and typed values', () => {
    expect(parseTimeValue('14:30')).toEqual({ hours: 14, minutes: 30 });
    expect(parseTimeValue('24:00')).toBeNull();
    expect(parseTimeInput('2:30 pm')).toEqual({ hours: 14, minutes: 30 });
    expect(parseTimeInput('230PM')).toEqual({ hours: 14, minutes: 30 });
    expect(parseTimeInput('12am')).toEqual({ hours: 0, minutes: 0 });
    expect(parseTimeInput('12:15pm')).toEqual({ hours: 12, minutes: 15 });
    expect(parseTimeInput('9')).toEqual({ hours: 9, minutes: 0 });
    expect(parseTimeInput('13pm')).toBeNull();
    expect(parseTimeInput('25:00')).toBeNull();
    expect(parseTimeInput('10:75')).toBeNull();
    expect(parseTimeInput('abc')).toBeNull();
  });

  it('formats 12 and 24 hour labels', () => {
    expect(formatTimeDisplay('00:05')).toBe('12:05 AM');
    expect(formatTimeDisplay('14:30')).toBe('2:30 PM');
    expect(formatTimeDisplay('14:30', false)).toBe('14:30');
  });

  it('validates min and max', () => {
    expect(validateTimeValue('08:00', { min: '09:00' })).toMatch(/9:00 AM or later/);
    expect(validateTimeValue('18:00', { max: '17:00' })).toMatch(/5:00 PM or earlier/);
    expect(validateTimeValue('12:00', { min: '09:00', max: '17:00' })).toBeNull();
    expect(validateTimeValue('', { required: true })).toBe('Select a time.');
  });
});

describe('date range helpers', () => {
  it('requires both ends and ordering', () => {
    expect(validateDateRangeValue({}, { required: true })).toBe('Select a start and end date.');
    expect(validateDateRangeValue({ from: '2026-01-01' })).toBe('Select both a start and an end date.');
    expect(validateDateRangeValue({ from: '2026-02-01', to: '2026-01-01' })).toBe(
      'End date must be on or after the start date.',
    );
    expect(validateDateRangeValue({ from: '2026-01-01', to: '2026-01-01' })).toBeNull();
  });

  it('enforces max span and bounds', () => {
    expect(validateDateRangeValue({ from: '2026-01-01', to: '2026-02-15' }, { maxDays: 30 })).toBe(
      'Choose a range of 30 days or fewer.',
    );
    expect(validateDateRangeValue({ from: '2026-01-01', to: '2026-01-30' }, { maxDays: 30 })).toBeNull();
    expect(validateDateRangeValue({ from: '2025-01-01', to: '2026-01-30' }, { min: '2026-01-01' })).toMatch(
      /^Start date:/,
    );
  });

  it('filters timestamps by local day, inclusive', () => {
    const range = { from: '2026-12-01', to: '2026-12-31' };
    expect(isDateWithinRange(new Date(2026, 11, 1, 0, 1), range)).toBe(true);
    expect(isDateWithinRange(new Date(2026, 11, 31, 23, 59), range)).toBe(true);
    expect(isDateWithinRange(new Date(2026, 10, 30, 23, 59), range)).toBe(false);
    expect(isDateWithinRange(new Date(2027, 0, 1, 0, 1), range)).toBe(false);
    expect(isDateWithinRange(new Date(2026, 5, 1), {})).toBe(true);
  });
});

describe('picker components', () => {
  it('DatePicker shows placeholder, formatted value and validation', () => {
    const empty = renderToStaticMarkup(<DatePicker value="" onChange={() => {}} placeholder="Select a date" />);
    expect(empty).toContain('Select a date');
    expect(empty).not.toContain('role="alert"');

    const filled = renderToStaticMarkup(<DatePicker value="2026-12-21" onChange={() => {}} />);
    expect(filled).toContain('Dec 21, 2026');

    const invalid = renderToStaticMarkup(
      <DatePicker value="2026-01-01" min="2026-06-01" onChange={() => {}} />,
    );
    expect(invalid).toContain('role="alert"');
    expect(invalid).toContain('aria-invalid="true"');
  });

  it('TimePicker shows 12-hour label and out-of-range message', () => {
    const filled = renderToStaticMarkup(<TimePicker value="14:30" onChange={() => {}} />);
    expect(filled).toContain('2:30 PM');

    const invalid = renderToStaticMarkup(<TimePicker value="08:00" min="09:00" onChange={() => {}} />);
    expect(invalid).toContain('role="alert"');
    expect(invalid).toContain('9:00 AM or later');
  });

  it('DateRangePicker summarises the range and flags invalid ranges', () => {
    const empty = renderToStaticMarkup(
      <DateRangePicker value={{}} onChange={() => {}} placeholder="Submitted between" />,
    );
    expect(empty).toContain('Submitted between');

    const filled = renderToStaticMarkup(
      <DateRangePicker value={{ from: '2026-12-01', to: '2026-12-21' }} onChange={() => {}} />,
    );
    expect(filled).toContain('Dec 1, 2026 – Dec 21, 2026');

    const invalid = renderToStaticMarkup(
      <DateRangePicker value={{ from: '2026-12-21', to: '2026-12-01' }} onChange={() => {}} />,
    );
    expect(invalid).toContain('End date must be on or after the start date.');
  });
});

describe('date and time answer validation', () => {
  const build = (inputType: 'date' | 'time'): Question => ({
    id: 'q',
    type: 'text',
    inputType,
    text: 'When',
    isRequired: false,
    options: [],
  });

  it('rejects malformed stored answers', () => {
    expect(validateTextAnswer(build('date'), '2026-02-30')).toBe('Enter a valid date.');
    expect(validateTextAnswer(build('date'), '1995-06-15')).toBeNull();
    expect(validateTextAnswer(build('time'), '99:99')).toMatch(/valid time/);
    expect(validateTextAnswer(build('time'), '14:30')).toBeNull();
    expect(validateTextAnswer(build('date'), '')).toBeNull();
  });
});
