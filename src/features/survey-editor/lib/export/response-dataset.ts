import {
  getAnswerAnalyticsValues,
  isMatrixAnswerValue,
  isRankingAnswerValue,
} from '@/lib/answer-values';
import { isNpsFollowUpKey, npsFollowUpKey, parseNpsScore } from '@/lib/nps';
import type { AnswerValue, Question, Survey, SurveyResponse } from '@/types/survey';

/**
 * Respondent-level dataset (one row per response, one column per variable) shared by the CSV, Excel and SPSS
 * exports, so every format carries exactly the same data.
 *
 * Coding follows the usual statistics-package conventions:
 *  - single choice / scales -> numeric code (1..n) + value labels
 *  - multiple answers (checkboxes) -> one 0/1 variable per option
 *  - ranking -> one variable per option holding its rank
 *  - matrix -> one coded variable per row
 *  - everything else -> text (numbers stay numeric)
 * Missing answers stay missing (never 0 / empty code), so a respondent who never saw a question is not counted.
 */

export type ExportValue = number | string | null;

export interface ValueLabel {
  value: number;
  label: string;
}

export interface ExportColumn {
  /** Unique, SPSS-safe variable name (`Q3_2`). */
  name: string;
  /** Human readable label (question text). */
  label: string;
  kind: 'string' | 'numeric' | 'datetime';
  /** One entry per row. `null` = missing. Datetime values are epoch milliseconds. */
  values: ExportValue[];
  valueLabels?: ValueLabel[];
  /** Digits after the decimal point for numeric variables. */
  decimals?: number;
  measure?: 'nominal' | 'ordinal' | 'scale';
}

export interface ExportDataset {
  columns: ExportColumn[];
  rowCount: number;
}

const NON_ANSWER_TYPES = new Set(['content', 'recaptcha']);

export const STATUS_LABELS: ValueLabel[] = [
  { value: 1, label: 'Submitted' },
  { value: 2, label: 'Partial' },
  { value: 3, label: 'Terminated' },
];

const statusCode = (status: SurveyResponse['status']): number => {
  if (status === 'partial') return 2;
  if (status === 'terminated') return 3;
  return 1;
};

/** Removes characters that no spreadsheet / statistics file can store (NUL and other C0 controls except tab/newline). */
export const cleanText = (value: string): string =>
  // eslint-disable-next-line no-control-regex
  value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '');

const optionLabel = (text: string | undefined, fallback: string): string => {
  const trimmed = cleanText(text ?? '').trim();
  return trimmed || fallback;
};

const decimalsOf = (raw: string): number => {
  const match = /\.(\d+)$/.exec(raw);
  return match ? Math.min(match[1].length, 8) : 0;
};

/** A choice -> numeric code table that grows when an answer is not one of the defined options (e.g. "Other"). */
class CodeBook {
  private readonly codeByKey = new Map<string, number>();
  readonly labels: ValueLabel[] = [];

  constructor(initial: Array<{ key: string; code: number; label: string }>) {
    initial.forEach(({ key, code, label }) => {
      this.codeByKey.set(key, code);
      this.labels.push({ value: code, label });
    });
  }

  codeFor(key: string, label: string): number {
    const existing = this.codeByKey.get(key);
    if (existing !== undefined) return existing;
    const next = this.labels.reduce((max, entry) => Math.max(max, entry.value), 0) + 1;
    this.codeByKey.set(key, next);
    this.labels.push({ value: next, label });
    return next;
  }
}

const newColumn = (
  name: string,
  label: string,
  kind: ExportColumn['kind'],
  rowCount: number,
  extra: Partial<ExportColumn> = {},
): ExportColumn => ({ name, label, kind, values: new Array<ExportValue>(rowCount).fill(null), ...extra });

const answerMap = (response: SurveyResponse): Map<string, AnswerValue> => {
  const map = new Map<string, AnswerValue>();
  (response.answers || []).forEach((answer) => {
    if (answer && typeof answer.questionId === 'string') {
      map.set(answer.questionId, answer.value);
    }
  });
  return map;
};

const asText = (value: AnswerValue | number | boolean | undefined | null): string => {
  if (value === undefined || value === null) return '';
  if (typeof value === 'string') return cleanText(value);
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return '';
};

const isBlank = (value: AnswerValue | undefined): boolean => {
  if (value === undefined || value === null) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  return false;
};

interface BuildOptions {
  /** Include answers whose question was deleted from the survey (as text variables). Default true. */
  includeArchivedQuestions?: boolean;
}

export const buildResponseDataset = (
  survey: Survey,
  responses: SurveyResponse[],
  options: BuildOptions = {},
): ExportDataset => {
  const rows = [...responses].sort(
    (left, right) => new Date(left.submittedAt).getTime() - new Date(right.submittedAt).getTime(),
  );
  const rowCount = rows.length;
  const answers = rows.map(answerMap);
  const usedNames = new Set<string>();
  const reserve = (base: string): string => {
    let candidate = base;
    let suffix = 2;
    while (usedNames.has(candidate.toLowerCase())) {
      candidate = `${base}_${suffix}`;
      suffix += 1;
    }
    usedNames.add(candidate.toLowerCase());
    return candidate;
  };

  const columns: ExportColumn[] = [];
  const add = (column: ExportColumn) => {
    columns.push(column);
    return column;
  };

  // ── Identification variables ──────────────────────────────────────────────────────────────────
  add(newColumn(reserve('ResponseID'), 'Response ID', 'string', rowCount, {
    values: rows.map((response) => cleanText(response.id)),
  }));
  add(newColumn(reserve('SubmittedAt'), 'Submitted at', 'datetime', rowCount, {
    values: rows.map((response) => {
      const time = new Date(response.submittedAt).getTime();
      return Number.isFinite(time) ? time : null;
    }),
  }));
  add(newColumn(reserve('Status'), 'Response status', 'numeric', rowCount, {
    values: rows.map((response) => statusCode(response.status)),
    valueLabels: STATUS_LABELS,
    decimals: 0,
    measure: 'nominal',
  }));
  add(newColumn(reserve('Respondent'), 'Respondent (email or participant id)', 'string', rowCount, {
    values: rows.map((response) => {
      const name = response.respondentName
        || (typeof response.metadata?.respondentName === 'string' ? response.metadata.respondentName : '');
      const email = response.participantEmail
        || (typeof response.metadata?.respondentEmail === 'string' ? response.metadata.respondentEmail : '')
        || (typeof response.metadata?.email === 'string' ? response.metadata.email : '')
        || response.participantId
        || '';
      return cleanText([name, email].filter(Boolean).join(' · '));
    }),
  }));

  // ── Question variables ────────────────────────────────────────────────────────────────────────
  const surveyQuestionIds = new Set(survey.questions.map((question) => question.id));
  let questionNumber = 0;

  const addChoiceColumn = (
    name: string,
    label: string,
    question: Question,
    optionsList: Array<{ id: string; text: string }>,
    pick: (answer: AnswerValue | undefined) => { key: string; label: string } | null,
    codes?: Array<number | null>,
  ) => {
    const book = new CodeBook(optionsList.map((option, index) => ({
      key: option.id,
      code: codes?.[index] ?? index + 1,
      label: optionLabel(option.text, option.id),
    })));
    const column = add(newColumn(name, label, 'numeric', rowCount, {
      decimals: 0,
      measure: question.type.startsWith('likert') ? 'ordinal' : 'nominal',
    }));
    answers.forEach((map, rowIndex) => {
      const picked = pick(map.get(question.id));
      if (picked) {
        column.values[rowIndex] = book.codeFor(picked.key, cleanText(picked.label));
      }
    });
    column.valueLabels = book.labels;
    return column;
  };

  survey.questions.forEach((question) => {
    if (NON_ANSWER_TYPES.has(question.type)) return;
    const blockType = question.blockType;
    if (blockType && ['title', 'heading', 'heading1', 'heading2', 'heading3', 'textBlock', 'label', 'divider', 'pageBreak', 'image', 'video', 'audio', 'embed'].includes(blockType)) {
      return;
    }

    questionNumber += 1;
    const base = `Q${questionNumber}`;
    const label = optionLabel(question.text, `Question ${questionNumber}`);

    switch (question.type) {
      case 'multipleChoice': {
        addChoiceColumn(reserve(base), label, question, question.options, (value) => {
          if (isBlank(value)) return null;
          const raw = Array.isArray(value) ? value.join(', ') : asText(value);
          const match = question.options.find((option) => option.id === raw);
          return { key: raw, label: match ? match.text : raw };
        });
        break;
      }

      case 'likert5':
      case 'likert7':
      case 'likert10': {
        const numericTexts = question.options.map((option) => Number(option.text));
        const useTextAsCode = question.options.length > 0
          && numericTexts.every((value, index) => Number.isFinite(value) && numericTexts.indexOf(value) === index);
        addChoiceColumn(
          reserve(base),
          label,
          question,
          question.options,
          (value) => {
            if (isBlank(value)) return null;
            const raw = Array.isArray(value) ? value.join(', ') : asText(value);
            const match = question.options.find((option) => option.id === raw || option.text === raw);
            return { key: match ? match.id : raw, label: match ? match.text : raw };
          },
          useTextAsCode ? numericTexts : undefined,
        );
        break;
      }

      case 'nps': {
        const column = add(newColumn(reserve(base), label, 'numeric', rowCount, { decimals: 0, measure: 'scale' }));
        answers.forEach((map, rowIndex) => {
          const score = parseNpsScore(map.get(question.id));
          if (score !== null) column.values[rowIndex] = score;
        });
        if (question.npsFollowUp?.enabled) {
          const followUp = add(newColumn(reserve(`${base}_followup`), `${label} (follow-up comment)`, 'string', rowCount));
          answers.forEach((map, rowIndex) => {
            const text = asText(map.get(npsFollowUpKey(question.id)) as AnswerValue | undefined);
            if (text) followUp.values[rowIndex] = text;
          });
        }
        break;
      }

      case 'checkboxes': {
        const optionColumns = question.options.map((option, index) => add(newColumn(
          reserve(`${base}_${index + 1}`),
          `${label}: ${optionLabel(option.text, option.id)}`,
          'numeric',
          rowCount,
          {
            decimals: 0,
            measure: 'nominal',
            valueLabels: [{ value: 0, label: 'Not selected' }, { value: 1, label: 'Selected' }],
          },
        )));
        const knownIds = new Map(question.options.map((option, index) => [option.id, index]));
        let otherColumn: ExportColumn | null = null;

        answers.forEach((map, rowIndex) => {
          const value = map.get(question.id);
          if (isBlank(value)) return;
          const selected = Array.isArray(value) ? value : [asText(value)];
          optionColumns.forEach((column) => { column.values[rowIndex] = 0; });
          const others: string[] = [];
          selected.forEach((item) => {
            const index = knownIds.get(String(item));
            if (index !== undefined) {
              optionColumns[index].values[rowIndex] = 1;
            } else if (String(item).trim()) {
              others.push(cleanText(String(item)));
            }
          });
          if (others.length > 0) {
            if (!otherColumn) {
              otherColumn = add(newColumn(reserve(`${base}_other`), `${label}: other answers`, 'string', rowCount));
            }
            otherColumn.values[rowIndex] = others.join('; ');
          }
        });
        break;
      }

      case 'ranking': {
        const rankColumns = question.options.map((option, index) => add(newColumn(
          reserve(`${base}_${index + 1}`),
          `${label}: rank of ${optionLabel(option.text, option.id)}`,
          'numeric',
          rowCount,
          { decimals: 0, measure: 'ordinal' },
        )));
        const indexById = new Map(question.options.map((option, index) => [option.id, index]));
        answers.forEach((map, rowIndex) => {
          const value = map.get(question.id);
          if (!isRankingAnswerValue(value)) return;
          value.orderedOptionIds.forEach((optionId, position) => {
            const index = indexById.get(optionId);
            if (index !== undefined) rankColumns[index].values[rowIndex] = position + 1;
          });
        });
        break;
      }

      case 'matrix': {
        const columnsList = question.matrixColumns || [];
        const rowColumns = question.options.map((row, index) => {
          const book = new CodeBook(columnsList.map((column, columnIndex) => ({
            key: column.id,
            code: columnIndex + 1,
            label: optionLabel(column.text, column.id),
          })));
          const column = add(newColumn(
            reserve(`${base}_${index + 1}`),
            `${label}: ${optionLabel(row.text, row.id)}`,
            'numeric',
            rowCount,
            { decimals: 0, measure: 'ordinal' },
          ));
          return { row, column, book };
        });
        const byRowId = new Map(rowColumns.map((entry) => [entry.row.id, entry]));
        let otherColumn: ExportColumn | null = null;

        answers.forEach((map, rowIndex) => {
          const value = map.get(question.id);
          if (!isMatrixAnswerValue(value)) return;
          const unknown: string[] = [];
          Object.entries(value.selections).forEach(([rowId, columnId]) => {
            const entry = byRowId.get(rowId);
            if (!entry) {
              unknown.push(`${rowId}: ${columnId}`);
              return;
            }
            const match = columnsList.find((column) => column.id === columnId);
            entry.column.values[rowIndex] = entry.book.codeFor(String(columnId), cleanText(match ? match.text : String(columnId)));
          });
          if (unknown.length > 0) {
            if (!otherColumn) {
              otherColumn = add(newColumn(reserve(`${base}_other`), `${label}: answers for removed rows`, 'string', rowCount));
            }
            otherColumn.values[rowIndex] = cleanText(unknown.join('; '));
          }
        });
        rowColumns.forEach(({ column, book }) => { column.valueLabels = book.labels; });
        break;
      }

      default: {
        // text, number, email, date, hidden / calculated fields, file upload, signature, payment, ...
        const wantsNumber = question.inputType === 'number'
          || (question.type === 'calculatedField' && question.fieldValueType === 'number');
        const texts = answers.map((map): string => {
          const value = map.get(question.id);
          if (value === undefined || value === null) return '';
          if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
            return asText(value as AnswerValue).trim() === '' ? '' : asText(value as AnswerValue);
          }
          return cleanText(getAnswerAnalyticsValues(question, value).join('; '));
        });

        const allNumeric = wantsNumber
          && texts.every((text) => text === '' || /^-?\d+(\.\d+)?$/.test(text.trim()));

        if (allNumeric) {
          const column = add(newColumn(reserve(base), label, 'numeric', rowCount, { measure: 'scale' }));
          let decimals = 0;
          texts.forEach((text, rowIndex) => {
            if (text === '') return;
            column.values[rowIndex] = Number(text.trim());
            decimals = Math.max(decimals, decimalsOf(text.trim()));
          });
          column.decimals = decimals;
        } else {
          const column = add(newColumn(reserve(base), label, 'string', rowCount));
          texts.forEach((text, rowIndex) => {
            if (text !== '') column.values[rowIndex] = text;
          });
        }
      }
    }
  });

  // Answers whose question no longer exists keep their data as text variables.
  if (options.includeArchivedQuestions !== false) {
    const archived = new Set<string>();
    answers.forEach((map) => {
      map.forEach((_value, questionId) => {
        if (!surveyQuestionIds.has(questionId) && !isNpsFollowUpKey(questionId)) archived.add(questionId);
      });
    });
    let archivedNumber = 0;
    archived.forEach((questionId) => {
      archivedNumber += 1;
      const column = add(newColumn(
        reserve(`Archived_${archivedNumber}`),
        `[Archived question] ${questionId}`,
        'string',
        rowCount,
      ));
      const stub = { id: questionId, type: 'text', text: '', isRequired: false, options: [] } as Question;
      answers.forEach((map, rowIndex) => {
        const value = map.get(questionId);
        if (value === undefined || value === null) return;
        const text = typeof value === 'string' ? cleanText(value) : cleanText(getAnswerAnalyticsValues(stub, value).join('; '));
        if (text) column.values[rowIndex] = text;
      });
    });
  }

  return { columns, rowCount };
};

/** Text shown for a cell in tabular formats: value labels replace numeric codes. */
export const displayValue = (column: ExportColumn, rowIndex: number): string | number | null => {
  const value = column.values[rowIndex];
  if (value === null || value === undefined) return null;
  if (column.kind === 'numeric' && column.valueLabels) {
    const match = column.valueLabels.find((entry) => entry.value === value);
    if (match) return match.label;
  }
  return value;
};
