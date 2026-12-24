
import React, { useCallback, useRef, useState } from 'react';
import { useOutsidePressDismiss } from '@/hooks/useOutsidePressDismiss';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import {
  buildSurveyPages,
  DEFAULT_TERMINATION_MESSAGE,
  DEFAULT_TERMINATION_TITLE,
  getPageIndexByQuestionId,
  getRuleTriggerPage,
  isPageBreakBlock,
  validateLogicConfiguration,
} from '@/features/survey-response/lib/survey-flow';
import { isContentBlock } from '@/features/survey-editor/lib/editor-blocks';
import { countLogicConditions } from '@/features/survey-response/lib/question-visibility';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { getQuestionSettingsPortalProps } from '@/features/survey-editor/lib/question-settings-popover';
import type {
  LogicAction,
  LogicActionCalculate,
  LogicActionJumpToBlock,
  LogicActionJumpToPage,
  LogicActionTerminate,
  TerminationOutcome,
  LogicConditionGroup,
  LogicActionRequireAnswer,
  LogicActionShowBlock,
  LogicCondition,
  LogicConditionOperator,
  Question,
  QuestionLogic,
} from '@/types/survey';

interface QuestionConditionalLogicProps {
  question: Question;
  questions: Question[];
  onQuestionChange: (updated: Question) => void;
}

// ── Helpers ─────────────────────────────────────────────────────────────────

const operatorLabels: Record<LogicConditionOperator, string> = {
  is: 'is',
  isNot: 'is not',
  isEmpty: 'is empty',
  isNotEmpty: 'is not empty',
  isAnyOf: 'is any of',
  isNotAnyOf: 'is none of',
  greaterThan: 'is greater than',
  greaterThanOrEqual: 'is greater than or equal to',
  lessThan: 'is less than',
  lessThanOrEqual: 'is less than or equal to',
};

const numericOperators: LogicConditionOperator[] = [
  'greaterThan',
  'greaterThanOrEqual',
  'lessThan',
  'lessThanOrEqual',
];

/** Sources that hold a typed number rather than a pick-list. */
const isNumberSource = (question?: Question): boolean =>
  Boolean(question) && (
    question!.type === 'nps' || (question!.type === 'text' && question!.inputType === 'number')
  );

/** Short, single-line label for a block in a selector. */
const blockLabel = (question: Question): string => {
  const text = question.text?.trim() || '';
  if (!text) return isPageBreakBlock(question) ? 'Page break' : '(untitled)';
  return text.length > 52 ? `${text.substring(0, 52)}…` : text;
};

const operatorsNeedingValue: LogicConditionOperator[] = [
  'is',
  'isNot',
  'isAnyOf',
  'isNotAnyOf',
  ...numericOperators,
];
const operatorsNeedingMultiValue: LogicConditionOperator[] = ['isAnyOf', 'isNotAnyOf'];

const blankCondition = (): LogicCondition => ({
  id: crypto.randomUUID(),
  questionId: '',
  operator: 'is',
  values: [],
});

const blankAction = (type: LogicAction['type']): LogicAction => {
  switch (type) {
    case 'show_block':
      return { id: crypto.randomUUID(), type: 'show_block', targetId: '' };
    case 'hide_block':
      return { id: crypto.randomUUID(), type: 'hide_block', targetId: '' };
    case 'enable_block':
      return { id: crypto.randomUUID(), type: 'enable_block', targetId: '' };
    case 'disable_block':
      return { id: crypto.randomUUID(), type: 'disable_block', targetId: '' };
    case 'jump_to_page':
      return { id: crypto.randomUUID(), type: 'jump_to_page', page: 2 };
    case 'jump_to_block':
      return { id: crypto.randomUUID(), type: 'jump_to_block', targetId: '' };
    case 'jump_to_submit':
      return { id: crypto.randomUUID(), type: 'jump_to_submit' };
    case 'terminate_survey':
      return { id: crypto.randomUUID(), type: 'terminate_survey', title: '', message: '' };
    case 'calculate':
      return { id: crypto.randomUUID(), type: 'calculate', fieldName: '', operator: 'assign', value: '' };
    case 'require_answer':
      return { id: crypto.randomUUID(), type: 'require_answer', targetId: '' };
    case 'disable_completion':
      return { id: crypto.randomUUID(), type: 'disable_completion' };
  }
};

// ── Multi-value picker ───────────────────────────────────────────────────────

const MultiValuePicker: React.FC<{
  options: { id: string; text: string }[];
  selected: string[];
  onChange: (values: string[]) => void;
}> = ({ options, selected, onChange }) => {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  useOutsidePressDismiss({ open, onDismiss: () => setOpen(false), insideRefs: [triggerRef, contentRef] });

  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter((v) => v !== id) : [...selected, id]);

  const labels = selected
    .map((id) => options.find((o) => o.id === id)?.text)
    .filter(Boolean) as string[];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          ref={triggerRef}
          type="button"
          className="flex min-h-[2.25rem] flex-1 flex-wrap items-center gap-1.5 rounded-xl border border-border/70 bg-background px-3 py-1.5 text-left text-xs transition-colors hover:bg-muted/15 focus:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          {labels.length > 0 ? (
            labels.map((label, i) => (
              <span
                key={i}
                className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary"
              >
                {label}
              </span>
            ))
          ) : (
            <span className="text-muted-foreground">Select values…</span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent
        ref={contentRef}
        {...getQuestionSettingsPortalProps()}
        className="w-72 rounded-2xl border-border/70 p-2"
        align="start"
      >
        <div className="space-y-0.5">
          {options.map((option) => (
            <label
              key={option.id}
              className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-muted/40"
            >
              <Checkbox
                checked={selected.includes(option.id)}
                onCheckedChange={() => toggle(option.id)}
              />
              <span className="text-sm">{option.text}</span>
            </label>
          ))}
          {options.length === 0 && (
            <div className="px-3 py-4 text-center text-xs text-muted-foreground">
              No options available
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};

// ── Condition row ────────────────────────────────────────────────────────────

const ConditionRow: React.FC<{
  condition: LogicCondition;
  questions: Question[];
  currentQuestionId?: string;
  onChange: (updated: LogicCondition) => void;
  onDelete: () => void;
}> = ({ condition, questions, currentQuestionId, onChange, onDelete }) => {
  // The rule's own question may be the source (e.g. "Age is less than 18 → terminate").
  const available = questions.filter((q) => !isContentBlock(q) && q.type !== 'hiddenField' && q.type !== 'calculatedField');
  const source = available.find((q) => q.id === condition.questionId);
  const needsValue = operatorsNeedingValue.includes(condition.operator);
  const needsMulti = operatorsNeedingMultiValue.includes(condition.operator);

  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-border/60 bg-muted/[0.025] p-3">
      <div className="flex items-start gap-2">
        {/* Source question */}
        <Select
          value={condition.questionId || '__none__'}
          onValueChange={(v) =>
            onChange({ ...condition, questionId: v === '__none__' ? '' : v, values: [] })
          }
        >
          <SelectTrigger className="flex-1 h-9 rounded-xl border-border/70 bg-background text-xs shadow-none">
            <SelectValue placeholder="Select question…" />
          </SelectTrigger>
          <SelectContent
            {...getQuestionSettingsPortalProps()}
            className="rounded-2xl border-border/70 p-1.5 max-h-64"
          >
            <SelectItem value="__none__" className="rounded-xl text-xs text-muted-foreground">
              — select question —
            </SelectItem>
            {available.map((q) => (
              <SelectItem key={q.id} value={q.id} className="rounded-xl text-xs">
                {blockLabel(q)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onDelete}
          aria-label="Remove condition"
          className="h-9 w-9 shrink-0 rounded-xl text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="flex items-start gap-2">
        {/* Operator */}
        <Select
          value={condition.operator}
          onValueChange={(v) =>
            onChange({ ...condition, operator: v as LogicConditionOperator, values: [] })
          }
        >
          <SelectTrigger
            aria-label="Condition operator"
            className="w-[210px] h-9 rounded-xl border-border/70 bg-background text-xs shadow-none shrink-0"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent
            {...getQuestionSettingsPortalProps()}
            className="rounded-2xl border-border/70 p-1.5"
          >
            {(Object.keys(operatorLabels) as LogicConditionOperator[])
              .filter((op) => !numericOperators.includes(op) || isNumberSource(source) || op === condition.operator)
              .map((op) => (
              <SelectItem key={op} value={op} className="rounded-xl text-xs">
                {operatorLabels[op]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Value picker */}
        {needsValue && condition.questionId && source && (
        <div className="flex flex-1">
          {isNumberSource(source) && !needsMulti ? (
            <Input
              type="number"
              value={condition.values[0] ?? ''}
              onChange={(e) =>
                onChange({ ...condition, values: e.target.value === '' ? [] : [e.target.value] })
              }
              placeholder="Enter a number"
              aria-label="Condition value"
              className="h-9 flex-1 rounded-xl border-border/70 bg-background text-xs shadow-none"
            />
          ) : needsMulti ? (
            <MultiValuePicker
              options={source.options}
              selected={condition.values}
              onChange={(values) => onChange({ ...condition, values })}
            />
          ) : (
            <Select
              value={condition.values[0] || '__none__'}
              onValueChange={(v) =>
                onChange({ ...condition, values: v === '__none__' ? [] : [v] })
              }
            >
              <SelectTrigger className="flex-1 h-9 rounded-xl border-border/70 bg-background text-xs shadow-none">
                <SelectValue placeholder="Select value…" />
              </SelectTrigger>
              <SelectContent
                {...getQuestionSettingsPortalProps()}
                className="rounded-2xl border-border/70 p-1.5"
              >
                <SelectItem value="__none__" className="rounded-xl text-xs text-muted-foreground">
                  — select value —
                </SelectItem>
                {source.options.map((opt) => (
                  <SelectItem key={opt.id} value={opt.id} className="rounded-xl text-xs">
                    {opt.text}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
        )}
      </div>
    </div>
  );
};

// ── Action row ───────────────────────────────────────────────────────────────

const actionTypeLabels: Record<LogicAction['type'], string> = {
  show_block: 'Show block',
  hide_block: 'Hide block',
  enable_block: 'Enable block',
  disable_block: 'Disable block',
  jump_to_page: 'Skip to page',
  jump_to_block: 'Skip to question',
  jump_to_submit: 'Skip to submit',
  terminate_survey: 'Terminate survey',
  disable_completion: 'Disable completion',
  calculate: 'Calculate',
  require_answer: 'Require answer',
};

const ActionRow: React.FC<{
  action: LogicAction;
  questions: Question[];
  currentQuestionId: string;
  /** 0-based page on which the rule is evaluated; skip targets must come after it. */
  triggerPage: number;
  onChange: (updated: LogicAction) => void;
  onDelete: () => void;
}> = ({ action, questions, currentQuestionId, triggerPage, onChange, onDelete }) => {
  const others = questions.filter((q) => q.id !== currentQuestionId);
  const pages = buildSurveyPages(questions);
  const pageByQuestion = getPageIndexByQuestionId(pages);
  const questionById = new Map(questions.map((q) => [q.id, q]));
  const pageLabel = (pageIndex: number): string => {
    const first = pages[pageIndex]?.questionIds
      .map((id) => questionById.get(id))
      .find((q): q is Question => Boolean(q) && Boolean(q!.text?.trim()));
    return `Page ${pageIndex + 1}${first ? ` — ${blockLabel(first)}` : ' (empty)'}`;
  };
  const skipTargets = questions.filter((q) => (
    !isPageBreakBlock(q)
    && q.type !== 'hiddenField'
    && q.type !== 'calculatedField'
    && (pageByQuestion.get(q.id) ?? -1) > triggerPage
  ));

  const BlockSelector: React.FC<{ targetId: string; onSelect: (id: string) => void }> = ({
    targetId,
    onSelect,
  }) => (
    <Select
      value={targetId || '__none__'}
      onValueChange={(v) => onSelect(v === '__none__' ? '' : v)}
    >
      <SelectTrigger className="flex-1 h-9 rounded-xl border-border/70 bg-background text-xs shadow-none">
        <SelectValue placeholder="Select block…" />
      </SelectTrigger>
      <SelectContent
        {...getQuestionSettingsPortalProps()}
        className="rounded-2xl border-border/70 p-1.5 max-h-64"
      >
        <SelectItem value="__none__" className="rounded-xl text-xs text-muted-foreground">
          — select block —
        </SelectItem>
        {others.map((q) => (
          <SelectItem key={q.id} value={q.id} className="rounded-xl text-xs">
            {blockLabel(q)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-border/60 bg-muted/[0.025] p-3">
      <div className="flex items-center gap-2">
        <Select
          value={action.type}
          onValueChange={(v) => onChange(blankAction(v as LogicAction['type']))}
        >
          <SelectTrigger className="flex-1 h-9 rounded-xl border-border/70 bg-background text-xs shadow-none">
            <SelectValue />
          </SelectTrigger>
          <SelectContent
            {...getQuestionSettingsPortalProps()}
            className="rounded-2xl border-border/70 p-1.5"
          >
            {(Object.keys(actionTypeLabels) as LogicAction['type'][]).map((t) => (
              <SelectItem key={t} value={t} className="rounded-xl text-xs">
                {actionTypeLabels[t]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onDelete}
          className="h-9 w-9 shrink-0 rounded-xl text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>

      {(action.type === 'show_block' || action.type === 'hide_block' || action.type === 'enable_block' || action.type === 'disable_block') && (
        <BlockSelector
          targetId={(action as LogicActionShowBlock).targetId}
          onSelect={(id) => onChange({ ...action, targetId: id } as LogicAction)}
        />
      )}

      {action.type === 'require_answer' && (
        <BlockSelector
          targetId={(action as LogicActionRequireAnswer).targetId}
          onSelect={(id) => onChange({ ...action, targetId: id } as LogicAction)}
        />
      )}

      {action.type === 'jump_to_page' && (
        <Select
          value={String((action as LogicActionJumpToPage).page)}
          onValueChange={(v) => onChange({ ...action, page: Number(v) } as LogicActionJumpToPage)}
        >
          <SelectTrigger
            aria-label="Skip to page"
            className="h-9 rounded-xl border-border/70 bg-background text-xs shadow-none"
          >
            <SelectValue placeholder="Select page…" />
          </SelectTrigger>
          <SelectContent
            {...getQuestionSettingsPortalProps()}
            className="rounded-2xl border-border/70 p-1.5 max-h-64"
          >
            {pages.map((page) => (
              <SelectItem
                key={page.index}
                value={String(page.number)}
                disabled={page.index <= triggerPage}
                className="rounded-xl text-xs"
              >
                {pageLabel(page.index)}
                {page.index <= triggerPage ? ' (not after this rule)' : ''}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {action.type === 'jump_to_block' && (
        <Select
          value={(action as LogicActionJumpToBlock).targetId || '__none__'}
          onValueChange={(v) => onChange({ ...action, targetId: v === '__none__' ? '' : v } as LogicActionJumpToBlock)}
        >
          <SelectTrigger
            aria-label="Skip to question"
            className="h-9 rounded-xl border-border/70 bg-background text-xs shadow-none"
          >
            <SelectValue placeholder="Select question…" />
          </SelectTrigger>
          <SelectContent
            {...getQuestionSettingsPortalProps()}
            className="rounded-2xl border-border/70 p-1.5 max-h-64"
          >
            <SelectItem value="__none__" className="rounded-xl text-xs text-muted-foreground">
              — select question —
            </SelectItem>
            {skipTargets.map((q) => (
              <SelectItem key={q.id} value={q.id} className="rounded-xl text-xs">
                {`Page ${(pageByQuestion.get(q.id) ?? 0) + 1} · ${blockLabel(q)}`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {action.type === 'terminate_survey' && (
        <div className="space-y-2" data-testid="terminate-settings">
          <Select
            value={(action as LogicActionTerminate).outcome ?? 'terminated'}
            onValueChange={(v) =>
              onChange({ ...action, outcome: v as TerminationOutcome } as LogicActionTerminate)
            }
          >
            <SelectTrigger
              aria-label="Termination outcome"
              data-testid="terminate-outcome"
              className="h-9 rounded-xl border-border/70 bg-background text-xs shadow-none"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent
              {...getQuestionSettingsPortalProps()}
              className="rounded-2xl border-border/70 p-1.5"
            >
              <SelectItem value="terminated" className="rounded-xl text-xs">Screen-out (not eligible)</SelectItem>
              <SelectItem value="over_quota" className="rounded-xl text-xs">Over quota</SelectItem>
              <SelectItem value="quality" className="rounded-xl text-xs">Quality check failed</SelectItem>
            </SelectContent>
          </Select>
          <Input
            value={(action as LogicActionTerminate).title ?? ''}
            onChange={(e) => onChange({ ...action, title: e.target.value } as LogicActionTerminate)}
            placeholder={`Title (default: ${DEFAULT_TERMINATION_TITLE})`}
            aria-label="Termination title"
            className="h-9 rounded-xl border-border/70 bg-background text-xs shadow-none"
          />
          <Textarea
            value={(action as LogicActionTerminate).message ?? ''}
            onChange={(e) => onChange({ ...action, message: e.target.value } as LogicActionTerminate)}
            placeholder={`Message (default: ${DEFAULT_TERMINATION_MESSAGE})`}
            aria-label="Termination message"
            className="min-h-[72px] rounded-xl border-border/70 bg-background text-xs shadow-none"
          />
          <p className="px-1 text-[11px] text-muted-foreground">
            The respondent sees this end screen instead of the next page and cannot continue or submit.
          </p>
        </div>
      )}

      {action.type === 'calculate' && (
        <div className="grid grid-cols-3 gap-2">
          <Input
            value={(action as LogicActionCalculate).fieldName}
            onChange={(e) =>
              onChange({ ...action, fieldName: e.target.value } as LogicActionCalculate)
            }
            placeholder="Field name"
            className="h-9 rounded-xl border-border/70 bg-background text-xs shadow-none"
          />
          <Select
            value={(action as LogicActionCalculate).operator}
            onValueChange={(v) =>
              onChange({ ...action, operator: v } as LogicActionCalculate)
            }
          >
            <SelectTrigger className="h-9 rounded-xl border-border/70 bg-background text-xs shadow-none">
              <SelectValue />
            </SelectTrigger>
            <SelectContent
              {...getQuestionSettingsPortalProps()}
              className="rounded-2xl border-border/70 p-1.5"
            >
              {(['assign', 'add', 'subtract', 'multiply', 'divide'] as const).map((op) => (
                <SelectItem key={op} value={op} className="rounded-xl text-xs capitalize">
                  {op}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            value={(action as LogicActionCalculate).value}
            onChange={(e) =>
              onChange({ ...action, value: e.target.value } as LogicActionCalculate)
            }
            placeholder="Value"
            className="h-9 rounded-xl border-border/70 bg-background text-xs shadow-none"
          />
        </div>
      )}

      {action.type === 'disable_completion' && (
        <p className="px-1 text-[11px] text-muted-foreground">
          The final Submit button is disabled while this rule matches.
        </p>
      )}
    </div>
  );
};

// ── Main component ───────────────────────────────────────────────────────────

const QuestionConditionalLogic: React.FC<QuestionConditionalLogicProps> = ({
  question,
  questions,
  onQuestionChange,
}) => {
  const logic = question.logic;
  // The runtime reads `match`; `conditionOperator` was written by earlier editor versions.
  const legacyMatch = (logic as (QuestionLogic & { conditionOperator?: 'all' | 'any' }) | undefined)
    ?.conditionOperator;
  const matchMode: 'all' | 'any' = (logic?.match ?? legacyMatch) === 'any' ? 'any' : 'all';

  const updateLogic = useCallback(
    (patch: Partial<QuestionLogic>) => {
      const base: QuestionLogic = {
        match: 'all',
        conditions: [],
        actions: [],
        ...logic,
      };
      onQuestionChange({ ...question, logic: { ...base, ...patch } });
    },
    [question, logic, onQuestionChange],
  );

  const addCondition = () =>
    updateLogic({ conditions: [...(logic?.conditions ?? []), blankCondition()] });

  const updateCondition = (id: string, updated: LogicCondition) =>
    updateLogic({
      conditions: (logic?.conditions ?? []).map((c) => (c.id === id ? updated : c)),
    });

  const deleteCondition = (id: string) =>
    updateLogic({ conditions: (logic?.conditions ?? []).filter((c) => c.id !== id) });

  const addAction = () =>
    updateLogic({ actions: [...(logic?.actions ?? []), blankAction('show_block')] });

  const updateAction = (id: string, updated: LogicAction) =>
    updateLogic({
      actions: (logic?.actions ?? []).map((a) => (a.id === id ? updated : a)),
    });

  const deleteAction = (id: string) =>
    updateLogic({ actions: (logic?.actions ?? []).filter((a) => a.id !== id) });

  const toggleOperator = () =>
    updateLogic({ match: matchMode === 'any' ? 'all' : 'any' });

  const groups = logic?.groups ?? [];
  const updateGroup = (id: string, patch: Partial<LogicConditionGroup>) =>
    updateLogic({ groups: groups.map((g) => (g.id === id ? { ...g, ...patch } : g)) });
  const addGroup = () =>
    updateLogic({
      groups: [
        ...groups,
        { id: crypto.randomUUID(), match: 'all', conditions: [blankCondition()] },
      ],
    });
  const deleteGroup = (id: string) => updateLogic({ groups: groups.filter((g) => g.id !== id) });

  const pages = buildSurveyPages(questions);
  const pageByQuestion = getPageIndexByQuestionId(pages);
  const triggerPage = logic
    ? getRuleTriggerPage(question, logic, pageByQuestion)
    : (pageByQuestion.get(question.id) ?? 0);
  const issues = validateLogicConfiguration(questions).filter((issue) => issue.questionId === question.id);
  const hasConditions = countLogicConditions(logic) > 0;
  const hasFlowAction = (logic?.actions ?? []).some((a) => (
    a.type === 'jump_to_page' || a.type === 'jump_to_block' || a.type === 'jump_to_submit' || a.type === 'terminate_survey'
  ));
  const supportsOptionJumps = question.type === 'multipleChoice';
  const currentIndex = questions.findIndex((candidate) => candidate.id === question.id);
  const laterQuestions = questions.filter((candidate, index) => (
    index > currentIndex
    && candidate.type !== 'content'
    && !isPageBreakBlock(candidate)
  ));

  const updateOptionJump = (optionId: string, targetId: string) => {
    onQuestionChange({
      ...question,
      options: (question.options || []).map((option) => (
        option.id === optionId
          ? { ...option, jumpToQuestionId: targetId || undefined }
          : option
      )),
    });
  };

  return (
    <div className="space-y-8">
      {supportsOptionJumps && (question.options || []).length > 0 && (
        <div className="space-y-2.5" data-testid="option-jump-settings">
          <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
            Jump by answer
          </div>
          <p className="px-1 text-[11px] text-muted-foreground">
            Send each answer to a later question. Other branches stay hidden until the paths meet again.
          </p>
          {(question.options || []).map((option) => (
            <div key={option.id} className="grid gap-2 rounded-2xl border border-border/60 bg-muted/10 p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] sm:items-center">
              <span className="truncate text-sm text-foreground/80">{option.text || option.id}</span>
              <Select
                value={option.jumpToQuestionId || '__next__'}
                onValueChange={(value) => updateOptionJump(option.id, value === '__next__' ? '' : value)}
              >
                <SelectTrigger
                  aria-label={`Jump destination for ${option.text || option.id}`}
                  className="h-9 rounded-xl border-border/70 bg-background text-xs shadow-none"
                >
                  <SelectValue placeholder="Continue to next question" />
                </SelectTrigger>
                <SelectContent
                  {...getQuestionSettingsPortalProps()}
                  className="rounded-2xl border-border/70 p-1.5 max-h-64"
                >
                  <SelectItem value="__next__" className="rounded-xl text-xs">
                    Continue to next question
                  </SelectItem>
                  {laterQuestions.map((candidate) => (
                    <SelectItem key={candidate.id} value={candidate.id} className="rounded-xl text-xs">
                      {candidate.text || candidate.id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}
        </div>
      )}

      {/* ── Conditions ── */}
      <div className="space-y-2.5">
        <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
          When
        </div>

        {!hasConditions && (
          <p className="rounded-xl border border-dashed border-border/60 px-4 py-3 text-[11px] text-muted-foreground/60">
            No conditions yet. Skip and terminate actions then always run; show, hide and disable
            actions need at least one condition.
          </p>
        )}

        {(logic?.conditions ?? []).map((condition, index) => (
          <React.Fragment key={condition.id}>
            {index > 0 && (
              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-border/40" />
                <button
                  type="button"
                  onClick={toggleOperator}
                  className="rounded-full border border-border/70 bg-muted/20 px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary hover:border-primary/40"
                >
                  {matchMode === 'any' ? 'OR' : 'AND'}
                </button>
                <div className="h-px flex-1 bg-border/40" />
              </div>
            )}
            <ConditionRow
              condition={condition}
              questions={questions}
              currentQuestionId={question.id}
              onChange={(updated) => updateCondition(condition.id, updated)}
              onDelete={() => deleteCondition(condition.id)}
            />
          </React.Fragment>
        ))}

        {groups.map((group, groupIndex) => (
          <React.Fragment key={group.id}>
            {((logic?.conditions ?? []).length > 0 || groupIndex > 0) && (
              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-border/40" />
                <button
                  type="button"
                  onClick={toggleOperator}
                  className="rounded-full border border-border/70 bg-muted/20 px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary hover:border-primary/40"
                >
                  {matchMode === 'any' ? 'OR' : 'AND'}
                </button>
                <div className="h-px flex-1 bg-border/40" />
              </div>
            )}
            <div
              className="space-y-2.5 rounded-2xl border border-primary/20 bg-primary/[0.02] p-3"
              data-testid="condition-group"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                  Group {groupIndex + 1} · match
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => updateGroup(group.id, { match: group.match === 'any' ? 'all' : 'any' })}
                    aria-label="Toggle group AND / OR"
                    className="rounded-full border border-border/70 bg-background px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary hover:border-primary/40"
                  >
                    {group.match === 'any' ? 'ANY (OR)' : 'ALL (AND)'}
                  </button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => deleteGroup(group.id)}
                    aria-label="Remove group"
                    className="h-7 w-7 rounded-lg text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
              {group.conditions.map((condition) => (
                <ConditionRow
                  key={condition.id}
                  condition={condition}
                  questions={questions}
                  onChange={(updated) => updateGroup(group.id, {
                    conditions: group.conditions.map((c) => (c.id === condition.id ? updated : c)),
                  })}
                  onDelete={() => updateGroup(group.id, {
                    conditions: group.conditions.filter((c) => c.id !== condition.id),
                  })}
                />
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => updateGroup(group.id, { conditions: [...group.conditions, blankCondition()] })}
                className="gap-1.5 rounded-full border-border/70 bg-background px-3 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Add condition to group
              </Button>
            </div>
          </React.Fragment>
        ))}

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addCondition}
            className="gap-1.5 rounded-full border-border/70 bg-background px-3 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Add condition
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addGroup}
            className="gap-1.5 rounded-full border-border/70 bg-background px-3 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Add condition group
          </Button>
        </div>
      </div>

      {/* ── Actions ── */}
      <div className="space-y-2.5">
        <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
          Then
        </div>

        {(logic?.actions ?? []).length === 0 && (
          <p className="rounded-xl border border-dashed border-border/60 px-4 py-3 text-[11px] text-muted-foreground/60">
            No actions yet.
          </p>
        )}

        {(logic?.actions ?? []).map((action) => (
          <ActionRow
            key={action.id}
            action={action}
            questions={questions}
            currentQuestionId={question.id}
            triggerPage={triggerPage}
            onChange={(updated) => updateAction(action.id, updated)}
            onDelete={() => deleteAction(action.id)}
          />
        ))}

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addAction}
          className="gap-1.5 rounded-full border-border/70 bg-background px-3 text-xs"
        >
          <Plus className="h-3.5 w-3.5" />
          Add action
        </Button>

        {hasFlowAction && (
          <p className="px-1 text-[11px] text-muted-foreground" data-testid="logic-trigger-hint">
            Skip and terminate rules are checked when the respondent leaves this question
            {hasConditions ? ', using the latest question referenced in the conditions' : ''}.
          </p>
        )}
      </div>

      {issues.length > 0 && (
        <ul className="space-y-1.5" data-testid="logic-issues" aria-label="Logic problems">
          {issues.map((issue, index) => (
            <li
              key={`${issue.conditionId ?? issue.actionId ?? 'rule'}-${index}`}
              className={
                issue.severity === 'error'
                  ? 'rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-[11px] text-destructive'
                  : 'rounded-xl border border-amber-300/60 bg-amber-50 px-3 py-2 text-[11px] text-amber-800'
              }
            >
              {issue.message}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default QuestionConditionalLogic;
