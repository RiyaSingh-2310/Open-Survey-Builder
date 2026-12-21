import type {
  LogicAction,
  LogicCondition,
  LogicConditionGroup,
  Question,
  QuestionLogic,
} from '../src/types/survey';

export const choice = (id: string, options: string[], extra: Partial<Question> = {}): Question => ({
  id,
  type: 'multipleChoice',
  text: id,
  isRequired: false,
  options: options.map((option) => ({ id: option, text: option })),
  ...extra,
});

export const text = (id: string, extra: Partial<Question> = {}): Question => ({
  id,
  type: 'text',
  text: id,
  isRequired: false,
  options: [],
  ...extra,
});

export const number = (id: string, extra: Partial<Question> = {}): Question =>
  text(id, { inputType: 'number', ...extra });

export const pageBreak = (id: string): Question => ({
  id,
  type: 'content',
  blockType: 'pageBreak',
  text: '',
  isRequired: false,
  options: [],
} as Question);

export const cond = (
  questionId: string,
  operator: LogicCondition['operator'],
  ...values: string[]
): LogicCondition => ({ id: `c-${questionId}-${operator}-${values.join('_')}`, questionId, operator, values });

export const rule = (
  conditions: LogicCondition[],
  actions: LogicAction[],
  match: 'all' | 'any' = 'all',
  groups?: LogicConditionGroup[],
): QuestionLogic => ({ enabled: true, match, conditions, actions, ...(groups ? { groups } : {}) });

export const terminate = (title?: string, message?: string): LogicAction => ({
  id: 'a-term',
  type: 'terminate_survey',
  title,
  message,
});

export const jumpPage = (page: number): LogicAction => ({ id: `a-jp-${page}`, type: 'jump_to_page', page });
