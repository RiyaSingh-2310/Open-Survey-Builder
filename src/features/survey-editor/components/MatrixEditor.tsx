import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import type { Question, QuestionOption } from '@/types/survey';
import {
  duplicateOption,
  findInvalidOptionIds,
  getBulkInsertTargets,
  newOptionId,
  setOptionOrder,
  shuffleOptions,
  type OptionListTarget,
} from '@/features/survey-editor/lib/option-order';
import { BulkInsertOptionsDialog } from './BulkInsertOptionsDialog';
import { DuplicateOptionButton, OptionListFooter, OptionListHeader, OptionListIssues } from './OptionListToolbar';
import { SortableOptionList } from './SortableOptionList';

interface MatrixEditorProps {
  question: Question;
  onQuestionChange: (updated: Question) => void;
}

type MatrixList = Exclude<OptionListTarget, 'options'>;

const LIST_CONFIG: Record<MatrixList, { noun: string; title: string; hint: string; fallback: string }> = {
  rows: { noun: 'row', title: 'Rows', hint: '(statements to rate)', fallback: 'Statement' },
  columns: { noun: 'column', title: 'Columns', hint: '(answer choices)', fallback: 'Value' },
};

/**
 * Editable matrix: add, rename, delete, drag-reorder, randomize and bulk-insert both the rows (stored in
 * `options`) and the columns (stored in `matrixColumns`), followed by a preview of the grid respondents see.
 */
export const MatrixEditor: React.FC<MatrixEditorProps> = ({ question, onQuestionChange }) => {
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkTarget, setBulkTarget] = useState<MatrixList>('rows');

  const rows = question.options ?? [];
  const columns = question.matrixColumns ?? [];
  const listOf = (list: MatrixList): QuestionOption[] => (list === 'rows' ? rows : columns);

  const write = (list: MatrixList, next: QuestionOption[]) => onQuestionChange(setOptionOrder(question, next, list));

  const renderList = (list: MatrixList) => {
    const config = LIST_CONFIG[list];
    const items = listOf(list);
    const label = `${config.noun[0].toUpperCase()}${config.noun.slice(1)}`;
    const issues = findInvalidOptionIds(items);

    return (
      <div className="space-y-2" data-testid={`matrix-${list}-editor`}>
        <OptionListHeader
          title={
            <>
              {config.title}
              <span className="ml-2 font-normal normal-case tracking-normal text-muted-foreground/50">{config.hint}</span>
            </>
          }
          noun={config.noun}
          count={items.length}
          onShuffle={() => write(list, shuffleOptions(items))}
        />
        <SortableOptionList items={items} itemLabel={config.noun} onReorder={(next) => write(list, next)}>
          {(item, index, handle) => (
            <div className="flex items-center gap-2 rounded-2xl border border-border/60 bg-muted/15 py-2.5 pl-2 pr-4">
              {handle}
              <Input
                value={item.text}
                onChange={(event) => write(list, items.map((candidate) => (
                  candidate.id === item.id ? { ...candidate, text: event.target.value } : candidate
                )))}
                onClick={(event) => event.stopPropagation()}
                placeholder={`${label} ${index + 1}`}
                className="h-9 border-0 bg-transparent px-0 text-sm shadow-none focus-visible:ring-0"
                aria-label={`${label} ${index + 1} label`}
                aria-invalid={issues.blank.has(item.id) || issues.duplicate.has(item.id) || undefined}
              />
              {list === 'rows' && question.randomizeOptions === true && (
                <label
                  className="flex shrink-0 cursor-pointer items-center gap-1.5 text-[11px] text-muted-foreground"
                  onClick={(event) => event.stopPropagation()}
                >
                  <Switch
                    checked={item.fixed === true}
                    onCheckedChange={(checked) => write(list, items.map((candidate) => (
                      candidate.id === item.id ? { ...candidate, fixed: checked || undefined } : candidate
                    )))}
                    aria-label={`Keep row ${index + 1} in position`}
                    className="scale-75"
                  />
                  Keep position
                </label>
              )}
              <DuplicateOptionButton
                noun={config.noun}
                index={index}
                onDuplicate={() => write(list, duplicateOption(items, item.id))}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="shrink-0 rounded-full text-muted-foreground hover:text-destructive"
                onClick={(event) => {
                  event.stopPropagation();
                  write(list, items.filter((candidate) => candidate.id !== item.id));
                }}
                aria-label={`Remove ${config.noun} ${index + 1}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}
        </SortableOptionList>
        <OptionListIssues options={items} noun={config.noun} />
        {items.length === 0 && (
          <p className="px-1 text-xs text-amber-600">
            Add at least one {config.noun}; respondents cannot answer a matrix without it.
          </p>
        )}
        <OptionListFooter
          noun={config.noun}
          onAdd={() => write(list, [...items, { id: newOptionId(), text: `${config.fallback} ${items.length + 1}` }])}
          onBulkInsert={() => {
            setBulkTarget(list);
            setBulkOpen(true);
          }}
        />
      </div>
    );
  };

  const gridTemplateColumns = `minmax(160px,1.4fr) repeat(${Math.max(columns.length, 1)}, minmax(0,1fr))`;

  return (
    <div className="mt-4 space-y-6" data-testid="matrix-editor">
      {renderList('rows')}
      {renderList('columns')}

      <div>
        <div className="pb-1 text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground/70">
          Preview
        </div>
        <div className="overflow-hidden rounded-2xl border border-border/60" data-testid="matrix-preview">
          <div
            className="grid border-b border-border/60 bg-muted/10 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground"
            style={{ gridTemplateColumns }}
          >
            <span>Statement</span>
            {columns.map((column) => <span key={column.id} className="text-center">{column.text}</span>)}
          </div>
          {rows.map((row) => (
            <div
              key={row.id}
              className="grid items-center border-b border-border/40 px-4 py-3 last:border-b-0"
              style={{ gridTemplateColumns }}
            >
              <span className="text-sm text-foreground/80">{row.text}</span>
              {columns.map((column) => (
                <div key={column.id} className="flex justify-center">
                  <div className="h-4 w-4 rounded-full border border-border/70 bg-background" />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      <BulkInsertOptionsDialog
        open={bulkOpen}
        onOpenChange={setBulkOpen}
        targets={getBulkInsertTargets(true)}
        initialTarget={bulkTarget}
        question={question}
        onApply={onQuestionChange}
      />
    </div>
  );
};
