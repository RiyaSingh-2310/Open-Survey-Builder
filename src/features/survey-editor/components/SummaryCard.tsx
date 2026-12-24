
import React from 'react';
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { SurveyResponse } from '@/types/survey';
import { getLastReceivedDate } from '@/features/survey-editor/lib/response-populations';
import { ExportMenu } from '@/features/survey-editor/components/ExportMenu';
import type { ExportFormat } from '@/features/survey-editor/lib/export/report-exports';

interface SummaryCardProps {
  /** Completed responses only (the population used by the summary, NPS and CSV). */
  responses: SurveyResponse[] | undefined;
  /** Screened-out (terminated) respondents. They are never part of `responses`. */
  terminatedCount?: number;
  incompleteCount?: number;
  onExportCSV: () => void;
  /** When provided the CSV button becomes a menu with Excel / SPSS / respondent CSV as well. */
  onExport?: (format: ExportFormat) => void;
  isExporting?: boolean;
}

export const SummaryCard: React.FC<SummaryCardProps> = ({ responses, terminatedCount = 0, incompleteCount = 0, onExportCSV, onExport, isExporting }) => {
  const totalResponses = responses?.length || 0;
  const lastResponseDate = getLastReceivedDate(responses) ?? 'No responses yet';

  return (
    <div className="rounded-[28px] border border-border/70 bg-background px-6 py-5 shadow-[0_8px_30px_rgba(15,15,15,0.05)]">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">Response Summary</p>
          <p className="text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">{totalResponses}</span> total &mdash; last received {lastResponseDate}
          </p>
          {terminatedCount > 0 && (
            <p className="text-xs text-muted-foreground" data-testid="summary-terminated-count">
              <span className="font-semibold text-foreground">{terminatedCount}</span> screened out (terminated) &mdash; not included in the summary, NPS or CSV
            </p>
          )}
          {incompleteCount > 0 && (
            <p className="text-xs text-muted-foreground" data-testid="summary-incomplete-count">
              <span className="font-semibold text-foreground">{incompleteCount}</span> incomplete
            </p>
          )}
        </div>
        {onExport ? (
          <ExportMenu
            onExport={onExport}
            busy={isExporting}
            disabled={!responses || responses.length === 0}
            size="sm"
            testId="summary-export-menu"
          />
        ) : (
        <Button
          onClick={onExportCSV}
          variant="outline"
          size="sm"
          className="shrink-0 gap-2 rounded-full border-border/70"
          disabled={!responses || responses.length === 0}
        >
          <Download className="h-4 w-4" />
          Export CSV
        </Button>
        )}
      </div>
    </div>
  );
};
