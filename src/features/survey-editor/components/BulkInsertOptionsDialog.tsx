import React, { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import type { Question } from '@/types/survey';
import {
  getBulkInsertTargets,
  planBulkText,
  type BulkInsertTarget,
  type BulkMode,
  type BulkTargetId,
} from '@/features/survey-editor/lib/option-order';

interface BulkInsertOptionsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The question being edited; null while nothing is selected. */
  question: Question | null;
  /** Receives the updated question (options / rows / columns changed, everything else untouched). */
  onApply: (updated: Question) => void;
  /** One entry for a normal choice question, "Rows" + "Columns" + "Paste table" for a matrix. */
  targets?: BulkInsertTarget[];
  /** Which target is selected when the dialog opens. */
  initialTarget?: BulkTargetId;
}

const PLACEHOLDERS: Record<BulkTargetId, string> = {
  options: 'Option A\nOption B\nOption C',
  rows: 'Statement A\nStatement B\nStatement C',
  columns: 'Poor\nAverage\nGreat',
  grid: '\tPoor\tAverage\tGreat\nStatement A\nStatement B',
};

export const BulkInsertOptionsDialog: React.FC<BulkInsertOptionsDialogProps> = ({
  open,
  onOpenChange,
  question,
  onApply,
  targets = getBulkInsertTargets(false),
  initialTarget,
}) => {
  const [text, setText] = useState('');
  const [mode, setMode] = useState<BulkMode>('append');
  const [targetId, setTargetId] = useState<BulkTargetId>(initialTarget ?? targets[0].id);

  useEffect(() => {
    if (open) {
      setTargetId(initialTarget ?? targets[0].id);
      setMode('append');
    }
    // targets is a fresh array each render; only the dialog opening matters here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialTarget]);

  const target = targets.find((candidate) => candidate.id === targetId) ?? targets[0];
  const plan = question && text.trim() ? planBulkText(question, text, target.id, mode) : null;
  const nothingToDo = !plan || (plan.added === 0 && plan.removed === 0);

  const handleApply = () => {
    if (!plan) return;
    onApply(plan.question);
    setText('');
    onOpenChange(false);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) setText('');
    onOpenChange(nextOpen);
  };

  const noun = target.id === 'grid' ? 'row and column' : target.noun;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="rounded-[28px] sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Bulk {mode === 'replace' ? 'replace' : 'insert'} {target.id === 'grid' ? 'rows and columns' : `${target.noun}s`}</DialogTitle>
          <DialogDescription>
            {target.id === 'grid'
              ? 'Paste a table: the first line holds the column headings (tab-separated), each following line starts with a row label.'
              : `Enter or paste one ${target.noun} per line. Tab-separated values (a copied spreadsheet row) work too.`}
          </DialogDescription>
        </DialogHeader>

        {targets.length > 1 && (
          <div role="tablist" aria-label="Insert into" className="grid gap-1 rounded-full border border-border/70 bg-muted/20 p-1" style={{ gridTemplateColumns: `repeat(${targets.length}, minmax(0, 1fr))` }}>
            {targets.map((candidate) => (
              <button
                key={candidate.id}
                type="button"
                role="tab"
                aria-selected={candidate.id === target.id}
                data-testid={`bulk-target-${candidate.id}`}
                onClick={() => setTargetId(candidate.id)}
                className={cn(
                  'rounded-full px-3 py-1.5 text-sm font-medium transition-colors',
                  candidate.id === target.id
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {candidate.label}
              </button>
            ))}
          </div>
        )}

        <div role="radiogroup" aria-label="Mode" className="flex gap-4 text-sm">
          {([['append', 'Add to existing'], ['replace', 'Replace existing']] as const).map(([value, label]) => (
            <label key={value} className="flex cursor-pointer items-center gap-2">
              <input
                type="radio"
                name="bulk-mode"
                value={value}
                checked={mode === value}
                onChange={() => setMode(value)}
                data-testid={`bulk-mode-${value}`}
              />
              {label}
            </label>
          ))}
        </div>

        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={PLACEHOLDERS[target.id]}
          rows={8}
          aria-label={`${noun}s, one per line`}
          className="rounded-2xl border-border/70 bg-muted/10 shadow-none focus-visible:ring-1 font-mono text-sm"
          autoFocus
        />

        {plan && (
          <p className="text-xs text-muted-foreground" data-testid="bulk-summary" aria-live="polite">
            {plan.added} to add{plan.removed > 0 ? `, ${plan.removed} existing removed` : ''}
            {plan.duplicatesSkipped > 0 ? `, ${plan.duplicatesSkipped} duplicate${plan.duplicatesSkipped === 1 ? '' : 's'} skipped` : ''}
            {mode === 'replace' ? '. Items with the same label keep their id, so earlier answers and logic stay linked.' : '.'}
          </p>
        )}

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => handleOpenChange(false)} className="rounded-full">
            Cancel
          </Button>
          <Button onClick={handleApply} disabled={nothingToDo} className="rounded-full">
            {mode === 'replace' ? 'Replace' : 'Insert'} {plan && plan.added > 0 ? `${plan.added} ${noun}${plan.added === 1 ? '' : 's'}` : ''}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
