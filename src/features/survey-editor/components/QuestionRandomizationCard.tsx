import React, { useMemo } from 'react';
import { ArrowDown, ArrowUp, Plus, Shuffle, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Question, SurveySettings } from '@/types/survey';
import {
  buildRespondentQuestionOrder,
  isStructuralQuestion,
  readQuestionRandomization,
  validateQuestionRandomization,
  type QuestionGroupOrder,
  type QuestionRandomizationGroup,
  type QuestionRandomizationMode,
} from '@/features/survey-response/lib/question-order';
import { SettingsSectionTitle } from './SettingsSectionTitle';

interface QuestionRandomizationCardProps {
  questions: Question[];
  settings?: SurveySettings;
  onSettingsChange: (settings: SurveySettings) => void;
}

const questionLabel = (question: Question, index: number) => {
  const text = question.text?.replace(/<[^>]+>/g, '').trim();
  return `Q${index + 1}. ${text || 'Untitled question'}`;
};

const newGroup = (index: number): QuestionRandomizationGroup => ({
  id: `group-${Date.now()}-${index}`,
  name: `Group ${index}`,
  order: 'fixed',
  questionIds: [],
});

export const QuestionRandomizationCard: React.FC<QuestionRandomizationCardProps> = ({
  questions,
  settings,
  onSettingsChange,
}) => {
  const config = readQuestionRandomization(settings);
  const answerable = questions.filter((question) => !isStructuralQuestion(question));
  const issues = validateQuestionRandomization(questions, settings);
  const assigned = new Set((config.groups ?? []).flatMap((group) => group.questionIds));
  const previewA = useMemo(
    () => buildRespondentQuestionOrder(questions, settings, 'preview-a'),
    [questions, settings],
  );
  const previewB = useMemo(
    () => buildRespondentQuestionOrder(questions, settings, 'preview-b'),
    [questions, settings],
  );

  const updateConfig = (patch: Partial<ReturnType<typeof readQuestionRandomization>>) => {
    onSettingsChange({
      ...settings,
      questionRandomization: {
        ...config,
        ...patch,
      },
    });
  };

  const updateGroup = (groupId: string, patch: Partial<QuestionRandomizationGroup>) => {
    updateConfig({
      groups: (config.groups ?? []).map((group) => (group.id === groupId ? { ...group, ...patch } : group)),
    });
  };

  const moveGroup = (index: number, direction: -1 | 1) => {
    const groups = [...(config.groups ?? [])];
    const next = index + direction;
    if (next < 0 || next >= groups.length) return;
    [groups[index], groups[next]] = [groups[next], groups[index]];
    updateConfig({ groups });
  };

  const toggleQuestion = (groupId: string, questionId: string) => {
    const groups = (config.groups ?? []).map((group) => {
      const without = group.questionIds.filter((id) => id !== questionId);
      if (group.id !== groupId) return { ...group, questionIds: without };
      const selected = group.questionIds.includes(questionId);
      return { ...group, questionIds: selected ? without : [...without, questionId] };
    });
    updateConfig({ groups });
  };

  const toggleExcluded = (questionId: string) => {
    const current = new Set(config.excludedQuestionIds ?? []);
    if (current.has(questionId)) current.delete(questionId);
    else current.add(questionId);
    updateConfig({ excludedQuestionIds: [...current] });
  };

  const labelForId = (id: string) => {
    const index = answerable.findIndex((question) => question.id === id);
    return index >= 0 ? questionLabel(answerable[index], index) : id;
  };

  return (
    <section className="rounded-2xl border border-border/70 bg-card p-5 shadow-sm" data-testid="question-randomization-card">
      <div className="mb-4 flex items-start gap-3">
        <Shuffle className="mt-0.5 h-4 w-4 text-muted-foreground" />
        <div>
          <SettingsSectionTitle>Question randomization</SettingsSectionTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            Control the order of questions for each respondent. Answer-option randomization stays on each question and is independent of this setting.
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="question-randomization-mode">Question order</Label>
        <select
          id="question-randomization-mode"
          data-testid="question-randomization-mode"
          className="osb-select h-10 w-full rounded-xl border border-border/70 bg-background px-3 pr-10 text-sm"
          value={config.mode}
          onChange={(event) => updateConfig({ mode: event.target.value as QuestionRandomizationMode })}
        >
          <option value="original">Keep original order</option>
          <option value="all">Randomize all questions</option>
          <option value="groups">Fixed and randomized groups</option>
        </select>
      </div>

      {config.mode !== 'original' && (
        <div className="mt-5 space-y-2">
          <p className="text-sm font-medium">Keep these questions fixed</p>
          <p className="text-xs text-muted-foreground">
            Any question can stay fixed, including questions that are not name, email, or address.
          </p>
          <div className="max-h-48 space-y-1 overflow-auto rounded-xl border border-border/70 p-3">
            {answerable.map((question, index) => (
              <label key={question.id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={(config.excludedQuestionIds ?? []).includes(question.id)}
                  onChange={() => toggleExcluded(question.id)}
                />
                <span>{questionLabel(question, index)}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {config.mode === 'groups' && (
        <div className="mt-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium">Question groups</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => updateConfig({ groups: [...(config.groups ?? []), newGroup((config.groups?.length ?? 0) + 1)] })}
            >
              <Plus className="mr-1 h-3.5 w-3.5" />
              Add group
            </Button>
          </div>

          {(config.groups ?? []).map((group, index) => (
            <div key={group.id} className="space-y-3 rounded-xl border border-border/70 p-3" data-testid={`randomization-group-${index}`}>
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  value={group.name}
                  aria-label={`Group ${index + 1} name`}
                  onChange={(event) => updateGroup(group.id, { name: event.target.value })}
                  className="h-9 max-w-xs"
                />
                <select
                  aria-label={`${group.name} order`}
                  className="osb-select h-9 rounded-lg border border-border/70 bg-background px-2 text-sm"
                  value={group.order}
                  onChange={(event) => updateGroup(group.id, { order: event.target.value as QuestionGroupOrder })}
                >
                  <option value="fixed">Fixed order</option>
                  <option value="randomized">Randomized order</option>
                  <option value="excluded">Excluded from randomization</option>
                </select>
                <Button type="button" variant="ghost" size="icon" aria-label="Move group up" onClick={() => moveGroup(index, -1)}>
                  <ArrowUp className="h-4 w-4" />
                </Button>
                <Button type="button" variant="ghost" size="icon" aria-label="Move group down" onClick={() => moveGroup(index, 1)}>
                  <ArrowDown className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Delete group"
                  onClick={() => updateConfig({ groups: (config.groups ?? []).filter((item) => item.id !== group.id) })}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <div className="max-h-40 space-y-1 overflow-auto">
                {answerable.map((question, questionIndex) => (
                  <label key={question.id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={group.questionIds.includes(question.id)}
                      onChange={() => toggleQuestion(group.id, question.id)}
                    />
                    <span>{questionLabel(question, questionIndex)}</span>
                    {assigned.has(question.id) && !group.questionIds.includes(question.id) ? (
                      <span className="text-xs text-muted-foreground">in another group</span>
                    ) : null}
                  </label>
                ))}
              </div>
            </div>
          ))}
          <p className="text-xs text-muted-foreground">
            Questions that are not placed in a group stay in their original position. Group order follows the list above.
          </p>
        </div>
      )}

      {config.mode !== 'original' && (
        <div className="mt-5 rounded-xl bg-muted/40 p-3" data-testid="randomization-preview">
          <p className="text-sm font-medium">Preview</p>
          <p className="mt-1 text-xs text-muted-foreground">Two example respondent orders. Saved survey order is not rewritten.</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-xs">
            {previewA.map((id) => <li key={`a-${id}`}>{labelForId(id)}</li>)}
          </ol>
          <p className="mt-3 text-xs font-medium">Another respondent</p>
          <ol className="mt-1 list-decimal space-y-1 pl-5 text-xs">
            {previewB.map((id) => <li key={`b-${id}`}>{labelForId(id)}</li>)}
          </ol>
        </div>
      )}

      {issues.length > 0 && (
        <div className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive" role="alert">
          {issues.map((issue) => <p key={issue}>{issue}</p>)}
        </div>
      )}
    </section>
  );
};
