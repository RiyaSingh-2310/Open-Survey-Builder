import { describe, expect, it } from 'vitest';
import {
  getRespondentIdentityConfig,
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
    expect(validateRespondentEmail('ada@example.com', true)).toBeNull();
  });

  it('rejects an invalid email with a field-level message', () => {
    expect(validateRespondentEmail('not-an-email', true)).toBe('Please enter a valid email address.');
  });
});
