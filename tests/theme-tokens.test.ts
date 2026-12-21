import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import tailwindConfig from '../tailwind.config';

const css = readFileSync(path.resolve(__dirname, '../src/index.css'), 'utf8');
const legacy = ['abyss', 'magma', 'carbon', 'flame', 'spark', 'ice', 'pebble', 'snow'] as const;

describe('central theme tokens', () => {
  const colors = (tailwindConfig.theme?.extend?.colors ?? {}) as Record<string, unknown>;

  it.each(legacy)('legacy palette colour "%s" resolves through a CSS variable, not a hard-coded hex', (name) => {
    expect(colors[name]).toBe(`hsl(var(--${name}) / <alpha-value>)`);
    expect(css).toMatch(new RegExp(`--${name}:\\s*[0-9.]+ [0-9.]+% [0-9.]+%;`));
  });

  it('public welcome / thank-you pages take their colours from the survey appearance variables', () => {
    for (const file of ['WelcomePage.tsx', 'ThankYouPage.tsx']) {
      const source = readFileSync(path.resolve(__dirname, '../src/features/survey-editor/components', file), 'utf8');
      expect(source).toContain('--survey-primary');
      expect(source).toContain('--survey-border');
      expect(source).not.toMatch(/\babyss\b/);
    }
  });
});
