import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

/**
 * Regression: the "Next" (type=button) and "Submit" (type=submit) buttons share one slot in the form.
 * Without distinct keys React reuses the same <button>, flips its type to "submit" while the click that
 * advanced to the last page is still being dispatched, and the browser then submits the form: the
 * respondent was submitted on arriving at the last page. Distinct keys force a remount instead.
 * (Verified end-to-end in a real browser; this guards the markup contract.)
 */
describe('public survey Next/Submit buttons', () => {
  const source = fs.readFileSync(
    path.resolve(__dirname, '../src/features/survey-response/pages/PublicSurvey.tsx'),
    'utf8',
  );

  it('gives Next and Submit distinct React keys so one cannot morph into the other mid-click', () => {
    expect(source).toMatch(/<Button key="next-page" type="button" onClick=\{handleNext\}>/);
    expect(source).toMatch(/key="submit-survey"\s+type="submit"/);
  });

  it('locks a second final submit until the first request fails', () => {
    expect(source).toContain('const finalSubmitLockRef = useRef(false)');
    expect(source).toMatch(/if \(finalSubmitLockRef\.current\) \{\s*return;\s*\}/);
    expect(source).toContain('finalSubmitLockRef.current = true');
    expect(source).toContain('finalSubmitLockRef.current = false');
  });
});
