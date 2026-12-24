import { describe, expect, it } from 'vitest';
import {
  assertFormAcceptsResponses,
  getFormClosedState,
  getMaxSubmissions,
  getResponseLimitState,
} from '../src/lib/form-access.js';

describe('form-access', () => {
  it('detects manually closed forms', () => {
    expect(getFormClosedState({
      settings: {
        access: {
          isClosed: true,
          closedMessage: {
            title: 'Closed now',
            description: 'Come back later',
          },
        },
      },
    })).toEqual({
      status: 403,
      code: 'FORM_CLOSED',
      message: 'Closed now',
      title: 'Closed now',
      description: 'Come back later',
    });
  });

  it('detects scheduled close times', () => {
    const result = getFormClosedState({
      settings: {
        access: {
          closeAt: '2020-01-01T00:00:00.000Z',
        },
      },
    }, new Date('2024-01-01T00:00:00.000Z'));

    expect(result?.code).toBe('FORM_CLOSED');
  });

  it('reads a positive response cap and ignores missing caps', () => {
    expect(getMaxSubmissions({ settings: { access: { maxSubmissions: 2 } } })).toBe(2);
    expect(getMaxSubmissions({ settings: { access: { maxSubmissions: 0 } } })).toBeNull();
    expect(getMaxSubmissions({ settings: {} })).toBeNull();
  });

  it('enforces response limits', () => {
    expect(getResponseLimitState({
      settings: {
        access: {
          maxSubmissions: 2,
        },
      },
    }, 2)?.code).toBe('RESPONSE_LIMIT_REACHED');
  });

  it('assertFormAcceptsResponses combines closed and limit checks', async () => {
    const denial = await assertFormAcceptsResponses(
      {
        settings: {
          access: {
            maxSubmissions: 1,
          },
        },
      },
      async () => 1,
    );

    expect(denial?.code).toBe('RESPONSE_LIMIT_REACHED');
  });
});
