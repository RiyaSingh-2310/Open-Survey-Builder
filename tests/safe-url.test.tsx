import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import React from 'react';

import { getSafeHttpUrl } from '@/lib/safe-url';
import { ThankYouPage } from '@/features/survey-editor/components/ThankYouPage';

describe('getSafeHttpUrl', () => {
  it('allows http and https absolute URLs', () => {
    expect(getSafeHttpUrl('https://example.com/path')).toBe('https://example.com/path');
    expect(getSafeHttpUrl('http://example.com')).toBe('http://example.com/');
  });

  it('rejects javascript and other non-http schemes', () => {
    expect(getSafeHttpUrl('javascript:alert(1)')).toBeNull();
    expect(getSafeHttpUrl('data:text/html,hi')).toBeNull();
    expect(getSafeHttpUrl('/relative/path')).toBeNull();
    expect(getSafeHttpUrl('')).toBeNull();
  });
});

describe('ThankYouPage redirect hardening', () => {
  it('does not render a javascript: redirect href', () => {
    const html = renderToStaticMarkup(
      <ThankYouPage
        thankYouTitle="Thanks"
        thankYouMessage="Done"
        thankYouButtonText="Continue"
        redirectUrl="javascript:alert(1)"
      />,
    );

    expect(html).not.toContain('javascript:');
    expect(html).toContain('You can now close this tab');
  });
});
