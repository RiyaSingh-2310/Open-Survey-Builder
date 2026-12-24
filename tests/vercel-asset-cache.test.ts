import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('production asset cache headers', () => {
  it('does not mark /assets responses immutable, so a deploy-time 404 cannot stick for a year', () => {
    const config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')) as {
      headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
    };
    const assets = config.headers.find((entry) => entry.source === '/assets/(.*)');
    const cache = assets?.headers.find((header) => header.key.toLowerCase() === 'cache-control');
    expect(cache?.value ?? '').not.toMatch(/immutable/i);
    expect(cache?.value ?? '').toMatch(/must-revalidate|no-store|max-age=0/);
  });
});
