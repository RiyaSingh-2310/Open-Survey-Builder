import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const editorPath = path.resolve(__dirname, '../src/features/survey-editor/pages/Editor.tsx');
const headerPath = path.resolve(__dirname, '../src/features/survey-editor/components/SurveyNavigationHeader.tsx');

describe('editor save status wiring', () => {
  it('removes the typing placeholder wiring from the editor header integration', () => {
    const editorSource = readFileSync(editorPath, 'utf8');

    expect(editorSource).not.toContain('Typing...');
    expect(editorSource).not.toContain('const getStatusText = () => {');
    expect(editorSource).not.toContain('statusText={getStatusText()}');
  });

  it('keeps an optional statusText override on the survey navigation header', () => {
    const headerSource = readFileSync(headerPath, 'utf8');

    expect(headerSource).toContain('statusText?: string | null;');
    expect(headerSource).toContain('if (statusText) return statusText;');
  });

  it('wires manual Save from useSurveyState handleSave into the header', () => {
    const editorSource = readFileSync(editorPath, 'utf8');
    const headerSource = readFileSync(headerPath, 'utf8');

    expect(editorSource).toContain('handleSave');
    expect(editorSource).toContain('onSave={handleSave}');
    expect(headerSource).toContain('onSave?: () => void | Promise<void>');
    expect(headerSource).toContain('aria-label="Save survey"');
    expect(headerSource).toContain('disabled={Boolean(isSaving) || !isOnline}');
    expect(headerSource).toContain('<span>Save</span>');
  });
});
