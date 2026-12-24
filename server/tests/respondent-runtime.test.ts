import { describe, expect, it } from 'vitest';
import {
  getSubmissionRestriction,
  hashDeviceToken,
  validateRespondentIdentity,
  validateSurveyRuntimeSettings,
} from '../src/lib/respondent-runtime';
import { validateSurveyLogicForPublish } from '../src/lib/logic-publish-validation';
import { walkSurvey } from '../src/lib/survey-flow';

describe('respondent runtime helpers', () => {
  it('defaults submission restriction to multiple', () => {
    expect(getSubmissionRestriction({})).toBe('multiple');
    expect(getSubmissionRestriction({ settings: { access: { submissionRestriction: 'email' } } })).toBe('email');
  });

  it('hashes device tokens without storing the raw token', () => {
    const hash = hashDeviceToken('survey-1', 'device-token-value-123');
    expect(hash).toHaveLength(64);
    expect(hash).not.toContain('device-token-value-123');
  });

  it('rejects unsafe termination redirects', () => {
    expect(validateSurveyRuntimeSettings({
      completion: { terminationRedirectUrl: 'javascript:alert(1)' },
    })).toMatch(/http/);
  });

  it('requires identity when collection is enabled', () => {
    expect(validateRespondentIdentity({
      settings: { respondentIdentity: { enabled: true } },
    }, null, null)).toMatch(/name/);
    expect(validateRespondentIdentity({
      settings: { respondentIdentity: { enabled: true } },
    }, 'Ada Lovelace', 'ada@example.com')).toBeNull();
    expect(validateRespondentIdentity({
      settings: { respondentIdentity: { enabled: true } },
    }, 'Testing 01', 'testing01@example.com')).toBeNull();
    expect(validateRespondentIdentity({}, null, null)).toBeNull();
  });

  it('blocks publishing surveys with broken jumps', () => {
    const issues = validateSurveyLogicForPublish([
      { id: 'q1', options: [{ id: 'a', text: 'A', jumpToQuestionId: 'missing' }] },
    ]);
    expect(issues.length).toBeGreaterThan(0);
  });

  it('walks only the selected language branch', () => {
    const walk = walkSurvey({
      questions: [
        {
          id: 'lang',
          type: 'multipleChoice',
          options: [
            { id: 'python', text: 'Python', jumpToQuestionId: 'py' },
            { id: 'java', text: 'Java', jumpToQuestionId: 'ja' },
          ],
        },
        { id: 'py', type: 'text' },
        { id: 'ja', type: 'text' },
        { id: 'done', type: 'text' },
      ],
    }, [{ questionId: 'lang', value: 'python' }]);
    expect([...walk.activeQuestionIds]).toEqual(['lang', 'py', 'done']);
  });

  it('reconverges after multi-question exclusive branches', () => {
    const questions = [
      {
        id: 'lang',
        type: 'multipleChoice',
        options: [
          { id: 'python', text: 'Python', jumpToQuestionId: 'py1' },
          { id: 'react', text: 'React', jumpToQuestionId: 're1' },
          { id: 'java', text: 'Java', jumpToQuestionId: 'ja1' },
        ],
      },
      { id: 'py1', type: 'text' },
      { id: 'py2', type: 'text' },
      { id: 're1', type: 'text' },
      { id: 're2', type: 'text' },
      { id: 'ja1', type: 'text' },
      { id: 'ja2', type: 'text' },
      { id: 'done', type: 'text' },
    ];
    expect([...walkSurvey({ questions }, [{ questionId: 'lang', value: 'python' }]).activeQuestionIds])
      .toEqual(['lang', 'py1', 'py2', 'done']);
    expect([...walkSurvey({ questions }, [{ questionId: 'lang', value: 'react' }]).activeQuestionIds])
      .toEqual(['lang', 're1', 're2', 'done']);
    expect([...walkSurvey({ questions }, [{ questionId: 'lang', value: 'java' }]).activeQuestionIds])
      .toEqual(['lang', 'ja1', 'ja2', 'done']);
  });
});
