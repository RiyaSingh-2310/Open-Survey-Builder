import { describe, expect, it } from 'vitest';
import {
  getRespondentIdentityConfig,
  resolveRestoredFlowState,
  validateRespondentEmail,
  validateRespondentName,
} from '../src/features/survey-response/lib/respondent-identity';

describe('respondent identity validation', () => {
  it('requires name and email by default', () => {
    expect(getRespondentIdentityConfig(undefined)).toEqual({
      enabled: true,
      nameRequired: true,
      emailRequired: true,
    });
    expect(validateRespondentName('', true)).toBe('Please enter your name.');
    expect(validateRespondentEmail('', true)).toBe('Please enter your email address.');
  });

  it('accepts a valid name and email', () => {
    expect(validateRespondentName('Ada Lovelace', true)).toBeNull();
    expect(validateRespondentName('Testing 01', true)).toBeNull();
    expect(validateRespondentEmail('ada@example.com', true)).toBeNull();
  });

  it('rejects an invalid email with a field-level message', () => {
    expect(validateRespondentEmail('not-an-email', true)).toBe('Please enter a valid email address.');
  });

  it('restores the email step after a refresh even when the first question id was saved', () => {
    expect(resolveRestoredFlowState({
      identityConfig: getRespondentIdentityConfig(undefined),
      flowState: 'identityEmail',
      respondentName: 'Ada Lovelace',
      respondentEmail: 'not-an-email',
      currentQuestionId: 'q1',
      pageIndex: 0,
      answers: {},
    })).toBe('identityEmail');
  });

  it('returns to identity when a refresh would otherwise skip required details', () => {
    expect(resolveRestoredFlowState({
      identityConfig: getRespondentIdentityConfig(undefined),
      flowState: 'questions',
      respondentName: 'Ada Lovelace',
      respondentEmail: '',
      currentQuestionId: 'q1',
      answers: {},
    })).toBe('identityEmail');
  });
});
