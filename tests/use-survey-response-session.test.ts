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

  /**
   * Regression (final audit): after a successful submit a late effect (page-index sync) re-created the
   * draft, so reloading the thank-you page restored an already-submitted response and the next submit
   * failed with "Response has already been submitted".
   */
  it('stops writing drafts once the response has been submitted', () => {
    const source = readFileSync(
      path.resolve(__dirname, '../src/hooks/survey/useSurveyResponseLogic.ts'),
      'utf8',
    );

    expect(source).toContain('const submittedRef = useRef(false)');
    expect(source).toMatch(/const markSubmitted = useCallback\(\(\) => \{\s*submittedRef\.current = true;\s*clearStoredResponseDraft\(effectiveDraftKey\)/);
    // both draft writers (page sync + answer edits) must honour the flag
    expect(source).toMatch(/!sessionToken \|\| submittedRef\.current/);
    expect(source).toMatch(/sessionToken && !submittedRef\.current/);

    // the public page (which submits directly) must call it after a successful submit
    const page = readFileSync(
      path.resolve(__dirname, '../src/features/survey-response/pages/PublicSurvey.tsx'),
      'utf8',
    );
    expect(page).toMatch(/await submitResponse\([\s\S]*?\);\s*\} catch \(error\) \{[\s\S]*?finalSubmitLockRef\.current = false;[\s\S]*?\}\s*\/\/ The response is final[\s\S]*?markSubmitted\(\);/);
  });
});
