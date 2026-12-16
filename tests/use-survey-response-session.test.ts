import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Regression: putting `isStartingSession` in the session-start effect deps caused:
 * setIsStartingSession(true) → effect re-run → cleanup cancels in-flight request
 * → early-return because isStartingSession is true → finally skipped → Preparing… forever.
 */
describe('public survey response session start', () => {
  it('does not re-trigger the session-start effect when isStartingSession flips', () => {
    const source = readFileSync(
      path.resolve(__dirname, '../src/hooks/survey/useSurveyResponseLogic.ts'),
      'utf8',
    );

    const effectBlocks = [...source.matchAll(/useEffect\(\(\) => \{([\s\S]*?)\}, \[([^\]]*)\]\);/g)];
    const sessionEffect = effectBlocks.find((match) =>
      match[1].includes('/response-session'),
    );

    expect(sessionEffect, 'expected a useEffect that starts /response-session').toBeTruthy();
    const deps = sessionEffect![2];

    expect(deps).toContain('surveyId');
    expect(deps).toContain('responseId');
    expect(deps).not.toMatch(/\bisStartingSession\b/);
    expect(sessionEffect![1]).not.toMatch(/if\s*\([^)]*\bisStartingSession\b/);
  });
});
