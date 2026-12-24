type JsonRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is JsonRecord => (
  typeof value === 'object' && value !== null && !Array.isArray(value)
);

const asString = (value: unknown): string => (typeof value === 'string' ? value : '');

export const validateSurveyLogicForPublish = (questionsInput: unknown): string[] => {
  const questions = Array.isArray(questionsInput) ? questionsInput.filter(isRecord) : [];
  const ids = new Set(questions.map((question) => asString(question.id)).filter(Boolean));
  const order = new Map(questions.map((question, index) => [asString(question.id), index]));
  const issues: string[] = [];

  questions.forEach((question, index) => {
    const options = Array.isArray(question.options) ? question.options : [];
    options.forEach((option) => {
      if (!isRecord(option) || typeof option.jumpToQuestionId !== 'string' || !option.jumpToQuestionId.trim()) {
        return;
      }
      const targetId = option.jumpToQuestionId.trim();
      if (!ids.has(targetId)) {
        issues.push(`An answer option jumps to a question that does not exist.`);
      } else if ((order.get(targetId) ?? -1) <= index) {
        issues.push(`An answer option can only jump to a later question.`);
      }
    });

    if (!isRecord(question.logic) || question.logic.enabled === false) {
      return;
    }
    const actions = Array.isArray(question.logic.actions) ? question.logic.actions.filter(isRecord) : [];
    actions.forEach((action) => {
      if (action.type === 'jump_to_block') {
        const targetId = asString(action.targetId);
        if (!targetId || !ids.has(targetId)) {
          issues.push('A skip rule points to a missing question.');
        } else if ((order.get(targetId) ?? -1) <= index) {
          issues.push('Skip logic can only move forward.');
        }
      }
      if ((action.type === 'disable_block' || action.type === 'enable_block') && !ids.has(asString(action.targetId))) {
        issues.push('An enable or disable rule points to a missing question.');
      }
      if (action.type === 'jump_to_page') {
        const page = typeof action.page === 'number' ? action.page : Number(action.page);
        if (!Number.isFinite(page) || page < 1) {
          issues.push('A skip rule points to an invalid page.');
        }
      }
    });
  });

  return issues;
};
