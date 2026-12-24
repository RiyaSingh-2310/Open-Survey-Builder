import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SurveyResultPage } from '../src/features/survey-response/components/SurveyResultPage';
import {
  SUPPORTED_RESULT_LOCALES,
  getResultCopy,
  pickOutcomeText,
  resolveResultLocale,
  type ResultOutcome,
} from '../src/features/survey-response/lib/result-copy';
import {
  clearStoredResult,
  getStoredResult,
  setStoredResult,
} from '../src/features/survey-response/lib/result-storage';
import { normalizeTerminationOutcome } from '../src/features/survey-response/lib/survey-flow';

const OUTCOMES: ResultOutcome[] = ['completed', 'terminated', 'over_quota', 'quality', 'closed'];

describe('result copy', () => {
  it('has a non-empty title and message for every outcome in every language', () => {
    for (const { code } of SUPPORTED_RESULT_LOCALES) {
      const copy = getResultCopy(code);
      for (const outcome of OUTCOMES) {
        expect(copy.outcomes[outcome].title.trim(), `${code}/${outcome} title`).not.toBe('');
        expect(copy.outcomes[outcome].message.trim(), `${code}/${outcome} message`).not.toBe('');
      }
      expect(copy.closeHint).not.toBe('');
    }
  });

  it('keeps the outcomes distinct within a language', () => {
    for (const { code } of SUPPORTED_RESULT_LOCALES) {
      const messages = OUTCOMES.map((outcome) => getResultCopy(code).outcomes[outcome].message);
      expect(new Set(messages).size).toBe(OUTCOMES.length);
    }
  });

  it('actually translates (non-English texts differ from English)', () => {
    const english = getResultCopy('en');
    for (const { code } of SUPPORTED_RESULT_LOCALES.filter((entry) => entry.code !== 'en')) {
      for (const outcome of OUTCOMES) {
        expect(getResultCopy(code).outcomes[outcome].message).not.toBe(english.outcomes[outcome].message);
      }
    }
  });

  it('resolves locales leniently and falls back to English', () => {
    expect(resolveResultLocale('IT_it')).toBe('it');
    expect(resolveResultLocale(' fr-CA ')).toBe('fr');
    expect(resolveResultLocale('xx', 'de')).toBe('de');
    expect(resolveResultLocale(null, undefined, 'zz')).toBe('en');
  });

  it('keeps author text and translates only empty or default English text', () => {
    expect(pickOutcomeText('Custom words', 'Tradotto', ['Thank you'])).toBe('Custom words');
    expect(pickOutcomeText('  ', 'Tradotto', ['Thank you'])).toBe('Tradotto');
    expect(pickOutcomeText(undefined, 'Tradotto', ['Thank you'])).toBe('Tradotto');
    expect(pickOutcomeText('thank YOU', 'Tradotto', ['Thank you'])).toBe('Tradotto');
  });
});

describe('SurveyResultPage', () => {
  it.each(OUTCOMES)('renders the %s state with its own marker, message and language', (outcome) => {
    const copy = getResultCopy('es').outcomes[outcome];
    const html = renderToStaticMarkup(
      <SurveyResultPage outcome={outcome} title={copy.title} message={copy.message} locale="es" referenceId="ABC123" />,
    );
    expect(html).toContain(`data-testid="survey-result-${outcome}"`);
    expect(html).toContain('lang="es"');
    expect(html).toContain('dir="ltr"');
    expect(html).toContain(copy.message);
    expect(html).toContain('<svg');
    expect(html).toContain('role="status"');
  });

  it('renders Arabic result pages right to left', () => {
    const copy = getResultCopy('ar').outcomes.completed;
    const html = renderToStaticMarkup(
      <SurveyResultPage outcome="completed" title={copy.title} message={copy.message} locale="ar" />,
    );
    expect(html).toContain('dir="rtl"');
    expect(html).toContain('lang="ar"');
    expect(html).toContain('لقد اكتمل الاستبيان الخاص بك.');
  });

  it('shows a reference only when given and a safe redirect button only for http(s) URLs', () => {
    const base = { outcome: 'completed' as const, title: 'Done', message: 'Thanks', locale: 'en' as const };
    expect(renderToStaticMarkup(<SurveyResultPage {...base} referenceId="REF42" />)).toContain('REF42');
    expect(renderToStaticMarkup(<SurveyResultPage {...base} />)).not.toContain('REF42');
    expect(
      renderToStaticMarkup(<SurveyResultPage {...base} actionHref="https://example.com/next" actionLabel="Go" />),
    ).toContain('https://example.com/next');
    expect(
      renderToStaticMarkup(<SurveyResultPage {...base} actionHref="javascript:alert(1)" actionLabel="Go" />),
    ).not.toContain('javascript:');
  });
});

describe('result storage', () => {
  let store: Map<string, string>;
  beforeEach(() => {
    store = new Map();
    vi.stubGlobal('window', {
      sessionStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
        removeItem: (k: string) => void store.delete(k),
      },
    });
  });

  it('round-trips a result per survey code and clears it', () => {
    setStoredResult('abc', { outcome: 'quality', title: 'T', referenceId: 'R1' });
    expect(getStoredResult('abc')).toEqual({ outcome: 'quality', title: 'T', referenceId: 'R1' });
    expect(getStoredResult('other')).toBeNull();
    clearStoredResult('abc');
    expect(getStoredResult('abc')).toBeNull();
  });

  it('ignores corrupt or unknown stored values', () => {
    store.set('survey-result:abc', '{not json');
    expect(getStoredResult('abc')).toBeNull();
    store.set('survey-result:abc', JSON.stringify({ outcome: 'hacked' }));
    expect(getStoredResult('abc')).toBeNull();
  });
});

describe('termination outcome', () => {
  it('only accepts the known reasons and defaults to screen-out', () => {
    expect(normalizeTerminationOutcome('over_quota')).toBe('over_quota');
    expect(normalizeTerminationOutcome('quality')).toBe('quality');
    expect(normalizeTerminationOutcome('terminated')).toBe('terminated');
    expect(normalizeTerminationOutcome(undefined)).toBe('terminated');
    expect(normalizeTerminationOutcome('<script>')).toBe('terminated');
  });
});
