import { useCallback, useState } from 'react';

import { useToast } from '@/hooks/use-toast';
import type { Survey, SurveyResponse } from '@/types/survey';
import { buildResponsesCsv as buildSummaryCsv } from '../lib/CSVExporter';
import { processResponses, type ProcessedResponseGroup } from '../lib/ResponsesProcessor';
import { getCompletedResponses } from '../lib/response-populations';
import { downloadFile } from '../lib/export/download';
import {
  EXPORT_FILES,
  buildReportWorkbook,
  buildRespondentCsv,
  buildSpssFile,
  toFileName,
  type ExportFormat,
} from '../lib/export/report-exports';

export interface ExportRequestOptions {
  /** Export exactly these responses (bulk export of a selection) instead of all completed responses. */
  responses?: SurveyResponse[];
}

const FORMAT_NAMES: Record<ExportFormat, string> = {
  'summary-csv': 'Summary CSV',
  'responses-csv': 'Responses CSV',
  xlsx: 'Excel workbook',
  sav: 'SPSS file',
};

/** Lets the browser paint the "exporting" state before a large synchronous build starts. */
const nextFrame = () => new Promise<void>((resolve) => { window.setTimeout(resolve, 30); });

export function useReportExports(params: {
  survey: Survey;
  processedResponses: ProcessedResponseGroup[];
  /** Completed responses (summary population). */
  completedResponses: SurveyResponse[];
  /** Every non-draft response, used for the status breakdown in the workbook. */
  allResponses: SurveyResponse[];
  chartTypes: Record<string, 'bar' | 'pie'>;
}) {
  const { survey, processedResponses, completedResponses, allResponses, chartTypes } = params;
  const { toast } = useToast();
  const [isExporting, setIsExporting] = useState(false);

  const exportReport = useCallback(async (format: ExportFormat, options: ExportRequestOptions = {}) => {
    const selection = options.responses;
    const responses = selection ?? completedResponses;

    if (responses.length === 0 || (format === 'summary-csv' && processedResponses.length === 0 && !selection)) {
      toast({
        variant: 'destructive',
        title: 'No data to export',
        description: 'There are no responses to export yet.',
      });
      return;
    }

    setIsExporting(true);
    try {
      await nextFrame();
      const suffix = selection ? 'selected-responses' : 'responses';
      const info = EXPORT_FILES[format];
      let fileName = toFileName(survey.title, suffix, info.extension);
      let detail = `${responses.length} response${responses.length === 1 ? '' : 's'}`;
      let warning = '';

      if (format === 'summary-csv') {
        const groups = selection ? processResponses(survey, getCompletedResponses(selection)) : processedResponses;
        downloadFile(buildSummaryCsv(groups), fileName, info.mimeType);
      } else if (format === 'responses-csv') {
        downloadFile(buildRespondentCsv(survey, responses).content, fileName, info.mimeType);
      } else if (format === 'xlsx') {
        const groups = selection ? processResponses(survey, getCompletedResponses(selection)) : processedResponses;
        const { bytes, stats } = buildReportWorkbook({
          survey,
          groups,
          responses,
          allResponses: selection ?? allResponses,
          chartTypes,
        });
        downloadFile(bytes, fileName, info.mimeType);
        detail += ` · Summary (with charts), Responses and Codebook sheets`;
        if (stats.truncatedCells > 0) {
          warning = ` ${stats.truncatedCells} cell${stats.truncatedCells === 1 ? ' was' : 's were'} longer than Excel's 32,767-character limit and shortened.`;
        }
      } else {
        const { bytes, truncatedCells, dataset } = buildSpssFile(survey, responses);
        fileName = toFileName(survey.title, suffix, 'sav');
        downloadFile(bytes, fileName, info.mimeType);
        detail += ` · ${dataset.columns.length} variables with value labels`;
        if (truncatedCells > 0) {
          warning = ` ${truncatedCells} text answer${truncatedCells === 1 ? ' was' : 's were'} longer than SPSS allows (32,767 bytes) and shortened.`;
        }
      }

      toast({
        title: `${FORMAT_NAMES[format]} downloaded`,
        description: `${fileName} — ${detail}.${warning}`,
      });
    } catch (error) {
      console.error('Export failed:', error);
      toast({
        variant: 'destructive',
        title: `${FORMAT_NAMES[format]} export failed`,
        description: error instanceof Error ? error.message : 'An unexpected error occurred.',
      });
    } finally {
      setIsExporting(false);
    }
  }, [allResponses, chartTypes, completedResponses, processedResponses, survey, toast]);

  return { exportReport, isExporting };
}
