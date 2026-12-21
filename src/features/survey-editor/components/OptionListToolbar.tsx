import React from 'react';
import { ListPlus, Plus, Shuffle } from 'lucide-react';

import { Button } from '@/components/ui/button';

interface OptionListHeaderProps {
  title: React.ReactNode;
  /** Noun used in button labels, e.g. "option", "row", "column", "item". */
  noun: string;
  count: number;
  onShuffle: () => void;
}

/** Title of an editable list plus the "randomize order" button. */
export const OptionListHeader: React.FC<OptionListHeaderProps> = ({ title, noun, count, onShuffle }) => (
  <div className="flex items-center justify-between gap-2 pb-1">
    <div className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground/70">{title}</div>
    <Button
      type="button"
      variant="ghost"
      size="sm"
      disabled={count < 2}
      className="h-7 shrink-0 gap-1.5 rounded-full px-2.5 text-[11px] text-muted-foreground hover:text-foreground"
      onClick={(event) => {
        event.stopPropagation();
        onShuffle();
      }}
      title={`Randomize ${noun} order`}
      aria-label={`Randomize ${noun} order`}
      data-testid={`shuffle-${noun}s`}
    >
      <Shuffle className="h-3.5 w-3.5" />
      Randomize
    </Button>
  </div>
);

interface OptionListFooterProps {
  noun: string;
  onAdd: () => void;
  onBulkInsert: () => void;
}

/** "Add" and "Bulk insert" buttons under an editable list. */
export const OptionListFooter: React.FC<OptionListFooterProps> = ({ noun, onAdd, onBulkInsert }) => (
  <div className="mt-1 flex flex-wrap gap-2">
    <Button
      type="button"
      variant="outline"
      className="rounded-full border-border/70 bg-background px-4"
      onClick={(event) => {
        event.stopPropagation();
        onAdd();
      }}
      data-testid={`add-${noun}`}
    >
      <Plus className="mr-1.5 h-3.5 w-3.5" />
      Add {noun}
    </Button>
    <Button
      type="button"
      variant="outline"
      className="rounded-full border-border/70 bg-background px-4"
      onClick={(event) => {
        event.stopPropagation();
        onBulkInsert();
      }}
      data-testid={`bulk-insert-${noun}s`}
    >
      <ListPlus className="mr-1.5 h-3.5 w-3.5" />
      Bulk insert
    </Button>
  </div>
);
