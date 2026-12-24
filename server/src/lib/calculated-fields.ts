import { ruleMatches } from './survey-flow.js';

type JsonRecord = Record<string, unknown>;
type AnswerMap = Record<string, unknown>;

export type ComputedFieldValues = Record<string, string | number>;

const isRecord = (value: unknown): value is JsonRecord => (
  typeof value === 'object' && value !== null && !Array.isArray(value)
);

const asString = (value: unknown): string => (typeof value === 'string' ? value : '');

const toFiniteNumber = (value: unknown): number | null => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
};

const isEmpty = (value: unknown): boolean => {
  if (value === undefined || value === null) return true;
  if (typeof value === 'string') return value.trim().length === 0;
  if (Array.isArray(value)) return value.length === 0;
  return false;
};

const answersToMap = (answers: unknown): AnswerMap => {
  const map: AnswerMap = {};
  if (!Array.isArray(answers)) return isRecord(answers) ? answers : map;
  answers.forEach((answer) => {
    if (isRecord(answer) && typeof answer.questionId === 'string') {
      map[answer.questionId] = answer.value;
    }
  });
  return map;
};

const seedValues = (survey: {
  questions?: unknown;
  computedFields?: unknown;
}): ComputedFieldValues => {
  const values: ComputedFieldValues = {};

  if (Array.isArray(survey.computedFields)) {
    survey.computedFields.forEach((field) => {
      if (!isRecord(field)) return;
      const name = asString(field.name).trim() || asString(field.id).trim();
      if (!name || field.initialValue === undefined || field.initialValue === null || field.initialValue === '') return;
      values[name] = typeof field.initialValue === 'boolean' ? String(field.initialValue) : field.initialValue as string | number;
    });
  }

  if (Array.isArray(survey.questions)) {
    survey.questions.forEach((question) => {
      if (!isRecord(question) || question.type !== 'calculatedField') return;
      const name = asString(question.fieldName).trim();
      if (!name || question.fieldInitialValue === undefined || question.fieldInitialValue === null || question.fieldInitialValue === '') return;
      values[name] = typeof question.fieldInitialValue === 'boolean'
        ? String(question.fieldInitialValue)
        : question.fieldInitialValue as string | number;
    });
  }

  return values;
};

const questionLogicMatches = (logic: JsonRecord, answers: AnswerMap): boolean => {
  if (logic.enabled === false) return false;
  const conditions = Array.isArray(logic.conditions) ? logic.conditions : [];
  const groups = Array.isArray(logic.groups) ? logic.groups : [];
  if (conditions.length === 0 && groups.length === 0) return false;
  return ruleMatches(logic, answers);
};

const applyQuestionCalculation = (
  current: string | number | undefined,
  action: JsonRecord,
): string | number | undefined => {
  const operator = asString(action.operator) || 'assign';
  if (operator === 'assign') {
    return typeof action.value === 'number' || typeof action.value === 'string' ? action.value : current;
  }
  const currentNumber = toFiniteNumber(current) ?? 0;
  const operandNumber = toFiniteNumber(action.value);
  if (operandNumber === null) return currentNumber;
  if (operator === 'add') return currentNumber + operandNumber;
  if (operator === 'subtract') return currentNumber - operandNumber;
  if (operator === 'multiply') return currentNumber * operandNumber;
  if (operator === 'divide') return operandNumber === 0 ? currentNumber : currentNumber / operandNumber;
  return current;
};

const fieldValue = (
  field: string,
  answers: AnswerMap,
  hiddenFields: Record<string, string>,
  computedFields: ComputedFieldValues,
): unknown => {
  const trimmed = field.trim();
  if (trimmed.startsWith('question:')) return answers[trimmed.slice('question:'.length)];
  if (trimmed.startsWith('hidden:')) return hiddenFields[trimmed.slice('hidden:'.length)];
  if (trimmed.startsWith('computed:')) return computedFields[trimmed.slice('computed:'.length)];
  return answers[trimmed] ?? hiddenFields[trimmed] ?? computedFields[trimmed];
};

const automationConditionMatches = (
  condition: JsonRecord,
  answers: AnswerMap,
  hiddenFields: Record<string, string>,
  computedFields: ComputedFieldValues,
): boolean => {
  const actual = fieldValue(asString(condition.field), answers, hiddenFields, computedFields);
  const expected = condition.value;
  switch (condition.operator) {
    case 'notEquals':
      return String(actual ?? '') !== String(expected ?? '');
    case 'isAnswered':
      return !isEmpty(actual);
    case 'isNotAnswered':
      return isEmpty(actual);
    case 'contains':
      return Array.isArray(actual)
        ? actual.map(String).includes(String(expected ?? ''))
        : String(actual ?? '').includes(String(expected ?? ''));
    default:
      return String(actual ?? '') === String(expected ?? '');
  }
};

const automationRuleMatches = (
  rule: JsonRecord,
  answers: AnswerMap,
  hiddenFields: Record<string, string>,
  computedFields: ComputedFieldValues,
): boolean => {
  const when = isRecord(rule.when) ? rule.when : {};
  const conditions = Array.isArray(when.conditions) ? when.conditions.filter(isRecord) : [];
  if (conditions.length === 0) return true;
  const results = conditions.map((condition) => automationConditionMatches(condition, answers, hiddenFields, computedFields));
  return when.operator === 'any' ? results.some(Boolean) : results.every(Boolean);
};

const resolveOperand = (
  operand: unknown,
  answers: AnswerMap,
  hiddenFields: Record<string, string>,
  computedFields: ComputedFieldValues,
): string | number | undefined => {
  if (!isRecord(operand)) return undefined;
  if (operand.kind === 'field') {
    const value = fieldValue(asString(operand.value), answers, hiddenFields, computedFields);
    return typeof value === 'string' || typeof value === 'number' ? value : undefined;
  }
  return typeof operand.value === 'string' || typeof operand.value === 'number' ? operand.value : undefined;
};

const applyAutomationCalculation = (
  current: string | number | undefined,
  action: JsonRecord,
  answers: AnswerMap,
  hiddenFields: Record<string, string>,
  computedFields: ComputedFieldValues,
): string | number | undefined => {
  const operands = Array.isArray(action.operands) ? action.operands : [];
  const operand = resolveOperand(operands[0], answers, hiddenFields, computedFields);
  const operator = asString(action.operator) || 'assign';
  if (operator === 'assign') return operand ?? current;
  if (operator === 'concatenate') return `${current === undefined ? '' : String(current)}${operand === undefined ? '' : String(operand)}`;
  const currentNumber = toFiniteNumber(current) ?? 0;
  const operandNumber = toFiniteNumber(operand);
  if (operandNumber === null) return currentNumber;
  if (operator === 'add') return currentNumber + operandNumber;
  if (operator === 'subtract') return currentNumber - operandNumber;
  if (operator === 'multiply') return currentNumber * operandNumber;
  if (operator === 'divide') return operandNumber === 0 ? currentNumber : currentNumber / operandNumber;
  return current;
};

export interface AutomationRuntimeState {
  computedFields: ComputedFieldValues;
  questionVisibility: Record<string, boolean>;
  questionRequired: Record<string, boolean>;
  completionDisabled: boolean;
  completionRedirect?: string;
}

export const evaluateSurveyAutomation = (
  survey: { questions?: unknown; computedFields?: unknown; automationRules?: unknown },
  answersInput: unknown,
  hiddenFields: Record<string, string> = {},
): AutomationRuntimeState => {
  const answers = answersToMap(answersInput);
  const computedFields = seedValues(survey);
  const state: AutomationRuntimeState = {
    computedFields,
    questionVisibility: {},
    questionRequired: {},
    completionDisabled: false,
  };

  if (Array.isArray(survey.questions)) {
    survey.questions.forEach((question) => {
      if (!isRecord(question) || !isRecord(question.logic)) return;
      if (!questionLogicMatches(question.logic, answers)) return;
      const actions = Array.isArray(question.logic.actions) ? question.logic.actions.filter(isRecord) : [];
      actions.forEach((action) => {
        if (action.type !== 'calculate') return;
        const fieldName = asString(action.fieldName).trim();
        if (!fieldName) return;
        const next = applyQuestionCalculation(state.computedFields[fieldName], action);
        if (next !== undefined) state.computedFields[fieldName] = next;
      });
    });
  }

  if (Array.isArray(survey.automationRules)) {
    survey.automationRules.forEach((rule) => {
      if (!isRecord(rule) || !automationRuleMatches(rule, answers, hiddenFields, state.computedFields)) return;
      const actions = Array.isArray(rule.actions) ? rule.actions.filter(isRecord) : [];
      actions.forEach((action) => {
        if (action.type === 'calculate') {
          const target = asString(action.targetField).trim();
          if (!target) return;
          const next = applyAutomationCalculation(state.computedFields[target], action, answers, hiddenFields, state.computedFields);
          if (next !== undefined) state.computedFields[target] = next;
          return;
        }
        const targetQuestionId = asString(action.targetQuestionId).trim();
        if (action.type === 'show_question' && targetQuestionId) state.questionVisibility[targetQuestionId] = true;
        if (action.type === 'hide_question' && targetQuestionId) state.questionVisibility[targetQuestionId] = false;
        if (action.type === 'set_required' && targetQuestionId) state.questionRequired[targetQuestionId] = action.required !== false;
        if (action.type === 'disable_completion') state.completionDisabled = action.disabled !== false;
        if (action.type === 'set_completion_redirect' && typeof action.url === 'string' && action.url.trim()) {
          state.completionRedirect = action.url.trim();
        }
      });
    });
  }

  return state;
};

export const resolveCalculatedFieldValues = (
  survey: { questions?: unknown; computedFields?: unknown; automationRules?: unknown },
  answersInput: unknown,
  hiddenFields: Record<string, string> = {},
): ComputedFieldValues => evaluateSurveyAutomation(survey, answersInput, hiddenFields).computedFields;

const hiddenFieldsFromMetadata = (metadata: unknown): Record<string, string> => {
  if (!isRecord(metadata) || !isRecord(metadata.hiddenFields)) return {};
  return Object.fromEntries(
    Object.entries(metadata.hiddenFields)
      .filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
  );
};

export const withComputedFieldMetadata = (
  survey: { questions?: unknown; computedFields?: unknown; automationRules?: unknown },
  answers: unknown,
  metadata: unknown,
): Record<string, unknown> => {
  const base = isRecord(metadata) ? { ...metadata } : {};
  const computedFields = resolveCalculatedFieldValues(survey, answers, hiddenFieldsFromMetadata(metadata));
  if (Object.keys(computedFields).length > 0) {
    base.computedFields = computedFields;
  } else {
    delete base.computedFields;
  }
  return base;
};

export const sanitizeAutomationRulesForRespondents = (rules: unknown): JsonRecord[] | undefined => {
  if (!Array.isArray(rules)) return undefined;
  const respondentActions = new Set([
    'calculate',
    'show_question',
    'hide_question',
    'set_required',
    'jump_to_page',
    'set_completion_redirect',
    'disable_completion',
  ]);

  return rules.flatMap((rule) => {
    if (!isRecord(rule)) return [];
    const actions = Array.isArray(rule.actions)
      ? rule.actions.filter((action) => isRecord(action) && respondentActions.has(asString(action.type)))
      : [];
    if (actions.length === 0) return [];
    return [{
      id: rule.id,
      name: rule.name,
      when: rule.when,
      actions,
    }];
  });
};
