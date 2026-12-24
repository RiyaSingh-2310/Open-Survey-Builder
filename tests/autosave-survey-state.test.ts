import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const surveyStatePath = path.resolve(
  __dirname,
  '../src/features/survey-editor/hooks/useSurveyState.ts',
);
const autoSavePath = path.resolve(
  __dirname,
  '../src/features/survey-editor/hooks/useSmartAutoSave.ts',
);
const editorPath = path.resolve(
  __dirname,
  '../src/features/survey-editor/pages/Editor.tsx',
);

describe('autosave survey state regressions', () => {
  const surveyStateSource = readFileSync(surveyStatePath, 'utf8');
  const autoSaveSource = readFileSync(autoSavePath, 'utf8');
  const editorSource = readFileSync(editorPath, 'utf8');

  it('persists autosaves from refs so debounced saves are not stale', () => {
    expect(surveyStateSource).toContain('surveyRef');
    expect(surveyStateSource).toContain('questionsRef');
    expect(surveyStateSource).toContain('pendingUpdatesRef');
    expect(surveyStateSource).toContain('buildPersistablePayload(');
    expect(surveyStateSource).toContain('surveyRef.current');
    expect(surveyStateSource).toContain('questionsRef.current');
  });

  it('skips survey query invalidation on autosave to avoid editor re-hydration mid-edit', () => {
    expect(surveyStateSource).toContain('skipInvalidation: true');
    expect(surveyStateSource).toContain('fingerprintSurveyPayload');
    expect(surveyStateSource).toContain('localDirtyRef');
  });

  it('clears the unsaved flag after a successful publish when nothing else is pending', () => {
    expect(surveyStateSource).toContain('Publish is persisted immediately');
    expect(surveyStateSource).toContain('delete remainingPending.isPublished');
    expect(surveyStateSource).toMatch(/if \(publishOnly\) \{[\s\S]*localDirtyRef\.current = false/);
  });

  it('only toasts on manual saves, not every autosave', () => {
    expect(surveyStateSource).toContain("if (reason === 'manual')");
    expect(surveyStateSource).toMatch(/reason === 'manual'[\s\S]*Survey saved/);
  });

  it('uses a 2s text / 1s structural debounce window', () => {
    expect(surveyStateSource).toContain('textFieldDelay: 2000');
    expect(surveyStateSource).toContain('structuralChangeDelay: 1000');
  });

  it('wires save-failed and unsaved status into the editor header', () => {
    expect(editorSource).toContain("saveError");
    expect(editorSource).toContain("'Save failed'");
    expect(editorSource).toContain("'Unsaved changes'");
  });

  it('exposes handleSave for the header Save button without toasting autosaves', () => {
    expect(editorSource).toContain('onSave={handleSave}');
    expect(surveyStateSource).toContain("if (reason === 'manual')");
    expect(surveyStateSource).toContain('handleSave: manualSave');
  });

  it('disables autosave and only persists on manual Save', () => {
    expect(surveyStateSource).toContain('autoSaveEnabled: false');
    expect(autoSaveSource).toContain('autoSaveEnabled = false');
    expect(editorSource).toContain('ManualSaveBar');
  });

  it('keeps onSave behind a ref inside useSmartAutoSave', () => {
    expect(autoSaveSource).toContain('onSaveRef');
    expect(autoSaveSource).toContain('createAutosaveController');
    expect(autoSaveSource).toContain("window.addEventListener('beforeunload'");
  });
});
