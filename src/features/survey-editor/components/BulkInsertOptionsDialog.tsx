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
import type { QuestionOption } from '@/types/survey';
import {
  buildOptionsFromLines,
  parseBulkLines,
  type OptionListTarget,
} from '@/features/survey-editor/lib/option-order';

export interface BulkInsertTarget {
  id: OptionListTarget;
  /** Singular, lowercase: "option", "row", "column". */
  noun: string;
  /** Shown on the switch for questions with more than one list, e.g. "Rows". */
  label: string;
}

const DEFAULT_TARGET: BulkInsertTarget = { id: 'options', noun: 'option', label: 'Options' };

interface BulkInsertOptionsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInsert: (options: QuestionOption[], target: OptionListTarget) => void;
  /** One entry for a normal choice question, "Rows" + "Columns" for a matrix. */
  targets?: BulkInsertTarget[];
  /** Which target is selected when the dialog opens. */
  initialTarget?: OptionListTarget;
}

export const BulkInsertOptionsDialog: React.FC<BulkInsertOptionsDialogProps> = ({
  open,
  onOpenChange,
  onInsert,
  targets = [DEFAULT_TARGET],
  initialTarget,
}) => {
  const [text, setText] = useState('');
  const [targetId, setTargetId] = useState<OptionListTarget>(initialTarget ?? targets[0].id);

  useEffect(() => {
    if (open) {
      setTargetId(initialTarget ?? targets[0].id);
    }
    // targets is a fresh array each render; only the dialog opening matters here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialTarget]);

  const target = targets.find((candidate) => candidate.id === targetId) ?? targets[0];
  const lines = parseBulkLines(text);

  const handleInsert = () => {
    onInsert(buildOptionsFromLines(lines), target.id);
    setText('');
    onOpenChange(false);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) setText('');
    onOpenChange(nextOpen);
  };

  const plural = (count: number) => `${target.noun}${count === 1 ? '' : 's'}`;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="rounded-[28px] sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Bulk insert {target.noun}s</DialogTitle>
          <DialogDescription>
            Enter one {target.noun} per line. They will be appended to the existing {target.noun}s.
          </DialogDescription>
        </DialogHeader>

        {targets.length > 1 && (
          <div role="tablist" aria-label="Insert into" className="grid grid-cols-2 gap-1 rounded-full border border-border/70 bg-muted/20 p-1">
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

        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={target.id === 'columns' ? 'Poor\nAverage\nGreat' : target.id === 'rows' ? 'Statement A\nStatement B\nStatement C' : 'Option A\nOption B\nOption C'}
          rows={8}
          aria-label={`${target.noun}s, one per line`}
          className="rounded-2xl border-border/70 bg-muted/10 shadow-none focus-visible:ring-1 font-mono text-sm"
          autoFocus
        />

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => handleOpenChange(false)} className="rounded-full">
            Cancel
          </Button>
          <Button
            onClick={handleInsert}
            disabled={lines.length === 0}
            className="rounded-full"
          >
            Insert {lines.length > 0 ? `${lines.length} ${plural(lines.length)}` : ''}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

/** Dialog targets for a question: Rows + Columns for a matrix, a single list otherwise. */
export const getBulkInsertTargets = (isMatrix: boolean, isRanking = false): BulkInsertTarget[] => (
  isMatrix
    ? [
        { id: 'rows', noun: 'row', label: 'Rows' },
        { id: 'columns', noun: 'column', label: 'Columns' },
      ]
    : [{ id: 'options', noun: isRanking ? 'item' : 'option', label: isRanking ? 'Items' : 'Options' }]
);
