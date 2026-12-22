import React from 'react';
import { ChevronDown, Download, FileSpreadsheet, FileText, Loader2, Table2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { ExportFormat } from '@/features/survey-editor/lib/export/report-exports';
import { cn } from '@/lib/utils';

interface ExportMenuProps {
  onExport: (format: ExportFormat) => void;
  disabled?: boolean;
  busy?: boolean;
  /** Text on the trigger button. */
  label?: string;
  /** Hide the aggregated summary CSV (it makes no sense for a hand-picked selection). */
  includeSummaryCsv?: boolean;
  size?: 'sm' | 'default';
  className?: string;
  testId?: string;
}

const ITEMS: Array<{ format: ExportFormat; title: string; hint: string; icon: React.ElementType }> = [
  { format: 'summary-csv', title: 'Summary CSV', hint: 'Answer counts and percentages per question', icon: FileText },
  { format: 'responses-csv', title: 'Responses CSV', hint: 'One row per respondent', icon: Table2 },
  { format: 'xlsx', title: 'Excel (.xlsx)', hint: 'Summary with charts, responses and codebook', icon: FileSpreadsheet },
  { format: 'sav', title: 'SPSS (.sav)', hint: 'Coded data with variable and value labels', icon: Table2 },
];

export const ExportMenu: React.FC<ExportMenuProps> = ({
  onExport,
  disabled,
  busy,
  label = 'Export',
  includeSummaryCsv = true,
  size = 'default',
  className,
  testId = 'export-menu',
}) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button
        variant="outline"
        size={size}
        disabled={disabled || busy}
        data-testid={`${testId}-trigger`}
        className={cn(
          'rounded-full border-border/70 bg-background px-4 text-sm font-medium shadow-none',
          size === 'default' && 'h-10',
          className,
        )}
      >
        {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
        {busy ? 'Exporting…' : label}
        <ChevronDown className="ml-2 h-3.5 w-3.5 opacity-60" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" className="w-72 rounded-2xl p-1.5" data-testid={testId}>
      <DropdownMenuLabel className="px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
        Download as
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      {ITEMS.filter((item) => includeSummaryCsv || item.format !== 'summary-csv').map((item) => {
        const Icon = item.icon;
        return (
          <DropdownMenuItem
            key={item.format}
            onSelect={() => onExport(item.format)}
            data-testid={`${testId}-${item.format}`}
            className="flex cursor-pointer items-start gap-3 rounded-xl px-3 py-2.5"
          >
            <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
            <span className="min-w-0">
              <span className="block text-sm font-medium">{item.title}</span>
              <span className="block text-xs text-muted-foreground">{item.hint}</span>
            </span>
          </DropdownMenuItem>
        );
      })}
    </DropdownMenuContent>
  </DropdownMenu>
);
