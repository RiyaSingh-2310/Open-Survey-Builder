import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { PublicSurveyProgressBar } from '@/features/survey-response/components/PublicSurveyProgressBar';
import { SurveyAppearanceCard } from '@/features/survey-editor/components/SurveyAppearanceCard';
import { getProgressState } from '@/features/survey-response/lib/public-survey-theme';

describe('public survey progress', () => {
  it('renders a real progress bar with page progress when enabled', () => {
    const progressState = getProgressState(
      { progressBar: { enabled: true, position: 'top' } },
      { currentPage: 2, totalPages: 4 },
    );

    expect(progressState).not.toBeNull();

    const html = renderToStaticMarkup(
      <PublicSurveyProgressBar progressState={progressState!} />,
    );

    expect(html).toContain('aria-label="Form progress"');
    expect(html).toContain('Page 2 of 4');
    expect(html).toContain('50% complete');
    expect(html).toContain('data-progress-position="top"');
  });

  it('does not build progress state when the feature is disabled', () => {
    const progressState = getProgressState(
      { progressBar: { enabled: false, position: 'bottom' } },
      { currentPage: 1, totalPages: 4 },
    );

    expect(progressState).toBeNull();
  });

  it('disables Progress Position while Progress Bar is off', () => {
    const html = renderToStaticMarkup(
      <SurveyAppearanceCard
        appearance={{ progressBar: { enabled: false, position: 'top' } }}
        onAppearanceChange={() => {}}
      />,
    );

    const selectMatch = html.match(/<select id="survey-progress-position"[^>]*>/);
    expect(selectMatch?.[0]).toBeTruthy();
    expect(selectMatch?.[0]).toContain('aria-disabled="true"');
    expect(selectMatch?.[0]).toMatch(/(?:^|\s)disabled(?:=""|="true")?(?=[\s>])/);
    expect(html).not.toContain('data-progress-position=');
  });

  it('places preview progress above Continue when position is top', () => {
    const html = renderToStaticMarkup(
      <SurveyAppearanceCard
        appearance={{ progressBar: { enabled: true, position: 'top' } }}
        onAppearanceChange={() => {}}
      />,
    );

    const progressIdx = html.indexOf('data-progress-position="top"');
    const continueIdx = html.indexOf('>Continue<');
    expect(progressIdx).toBeGreaterThan(-1);
    expect(continueIdx).toBeGreaterThan(-1);
    expect(progressIdx).toBeLessThan(continueIdx);
    const selectMatch = html.match(/<select id="survey-progress-position"[^>]*>/);
    expect(selectMatch?.[0]).toContain('aria-disabled="false"');
    expect(selectMatch?.[0]).not.toMatch(/(?:^|\s)disabled(?:=""|="true")?(?=[\s>])/);
  });

  it('places preview progress below Continue when position is bottom', () => {
    const html = renderToStaticMarkup(
      <SurveyAppearanceCard
        appearance={{ progressBar: { enabled: true, position: 'bottom' } }}
        onAppearanceChange={() => {}}
      />,
    );

    const progressIdx = html.indexOf('data-progress-position="bottom"');
    const continueIdx = html.indexOf('>Continue<');
    expect(progressIdx).toBeGreaterThan(-1);
    expect(continueIdx).toBeGreaterThan(-1);
    expect(progressIdx).toBeGreaterThan(continueIdx);
  });
});
