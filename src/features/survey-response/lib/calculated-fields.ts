import type {
  AnswerValue,
  AutomationRule,
  ComputedFieldDefinition,
  LogicActionCalculate,
  Question,
} from '@/types/survey';
import { evaluateAutomationRules } from './automation-rules';
import { buildInitialComputedFieldValues } from './expression-runtime';
import { doesLogicRuleMatch, isLogicEnabled, buildVisibilityContext } from './question-visibility';

export type ComputedFieldValues = Record<string, string | number>;

const toFiniteNumber = (value: unknown): number | null => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
};

const seedCalculatedQuestionValues = (questions: Question[]): ComputedFieldValues => {
  const values: ComputedFieldValues = {};
  questions.forEach((question) => {
    if (question.type !== 'calculatedField') return;
    const name = question.fieldName?.trim();
    if (!name || question.fieldInitialValue === undefined || question.fieldInitialValue === null || question.fieldInitialValue === '') {
      return;
    }
    values[name] = typeof question.fieldInitialValue === 'boolean'
      ? String(question.fieldInitialValue)
      : question.fieldInitialValue;
  });
  return values;
};

const applyQuestionCalculation = (
  current: string | number | undefined,
  action: LogicActionCalculate,
): string | number | undefined => {
  if (action.operator === 'assign') {
    return action.value;
  }

  const currentNumber = toFiniteNumber(current) ?? 0;
  const operandNumber = toFiniteNumber(action.value);
  if (operandNumber === null) return currentNumber;

  switch (action.operator) {
    case 'add':
      return currentNumber + operandNumber;
    case 'subtract':
      return currentNumber - operandNumber;
    case 'multiply':
      return currentNumber * operandNumber;
    case 'divide':
      return operandNumber === 0 ? currentNumber : currentNumber / operandNumber;
    default:
      return current;
  }
};

export const resolveCalculatedFieldValues = (input: {
  questions?: Question[];
  answers?: Record<string, AnswerValue>;
  computedFields?: ComputedFieldDefinition[];
  automationRules?: AutomationRule[];
  hiddenFields?: Record<string, string>;
}): ComputedFieldValues => {
  const questions = input.questions ?? [];
  const answers = input.answers ?? {};
  const values: ComputedFieldValues = {
    ...buildInitialComputedFieldValues(input.computedFields ?? []),
    ...seedCalculatedQuestionValues(questions),
  };

  const context = buildVisibilityContext(questions, answers, {
    hiddenFields: input.hiddenFields,
    computedFields: values,
  });

  questions.forEach((question) => {
    if (!isLogicEnabled(question.logic) || !question.logic) return;
    if (!doesLogicRuleMatch(question.logic, { ...context, computedFields: values })) return;
    question.logic.actions?.forEach((action) => {
      if (action.type !== 'calculate') return;
      const fieldName = action.fieldName?.trim();
      if (!fieldName) return;
      const next = applyQuestionCalculation(values[fieldName], action);
      if (next !== undefined) values[fieldName] = next;
    });
  });

  const automation = evaluateAutomationRules(input.automationRules ?? [], {
    answers,
    questions,
    hiddenFields: input.hiddenFields,
    computedFields: values,
  });

  return { ...values, ...automation.computedFields };
};

export const buildComputedFieldMetadata = (values: ComputedFieldValues) => (
  Object.keys(values).length > 0 ? { computedFields: values } : {}
);
