import React from 'react';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

describe('LoadingSpinner positioning', () => {
  it('fullScreen centres in the dynamic viewport on both axes', () => {
    const html = renderToStaticMarkup(<LoadingSpinner fullScreen />);
    expect(html).toContain('min-h-dvh');
    expect(html).toContain('items-center');
    expect(html).toContain('justify-center');
    expect(html).not.toContain('min-h-screen');
  });

  it('fill centres in the parent pane', () => {
    const html = renderToStaticMarkup(<LoadingSpinner fill />);
    expect(html).toContain('h-full');
    expect(html).toContain('w-full');
    expect(html).toContain('justify-center');
  });

  it('overlay centres in the nearest positioned ancestor and can drop the label', () => {
    const html = renderToStaticMarkup(<LoadingSpinner overlay text="" />);
    expect(html).toContain('absolute inset-0');
    expect(html).not.toMatch(/<p[ >]/);
  });

  it('viewport pins to the viewport without blocking clicks', () => {
    const html = renderToStaticMarkup(<LoadingSpinner viewport />);
    expect(html).toContain('fixed inset-0');
    expect(html).toContain('pointer-events-none');
  });

  it('keeps the same spinner design in every variant', () => {
    for (const props of [{}, { fullScreen: true }, { fill: true }, { overlay: true }, { viewport: true }]) {
      expect(renderToStaticMarkup(<LoadingSpinner {...props} />)).toContain('h-8 w-8 animate-spin text-primary');
    }
  });
});
