
import { ProcessedResponseGroup, calculatePercentages } from './ResponsesProcessor';
import { useToast } from '@/hooks/use-toast';

export const CSV_HEADER = 'Question,Answer,Count,Percentage';

/**
 * Quotes a CSV field: embedded quotes are doubled and values that a spreadsheet would
 * evaluate as a formula (= + - @, tab, CR) are prefixed with an apostrophe.
 */
export const escapeCsvField = (value: unknown): string => {
  let text = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
};

/**
 * Builds the aggregated CSV for the given question groups.
 * The caller passes completed responses only (terminated / draft responses never reach this function).
 * NPS questions get a summary block (category counts + NPS score) after their per-score rows.
 */
export const buildResponsesCsv = (processedResponses: ProcessedResponseGroup[]): string => {
  const lines: string[] = [CSV_HEADER];

  processedResponses.forEach((item) => {
    calculatePercentages(item.responses).forEach((response) => {
      lines.push([
        escapeCsvField(item.question),
        escapeCsvField(response.answer),
        response.count,
        `${response.percentage}%`,
      ].join(','));
    });

    if (item.nps && item.nps.total > 0) {
      const { nps } = item;
      const label = escapeCsvField(`${item.question} (NPS)`);
      lines.push(`${label},"Promoters (9-10)",${nps.promoters},${nps.promoterPercent}%`);
      lines.push(`${label},"Passives (7-8)",${nps.passives},${nps.passivePercent}%`);
      lines.push(`${label},"Detractors (0-6)",${nps.detractors},${nps.detractorPercent}%`);
      lines.push(`${label},"NPS score (%promoters - %detractors)",${nps.total},${nps.score}`);
    }
  });

  return `${lines.join('\n')}\n`;
};

export function useCSVExporter(processedResponses: ProcessedResponseGroup[], surveyTitle: string) {
  const { toast } = useToast();
  
  const exportToCSV = () => {
    if (processedResponses.length === 0) {
      toast({
        variant: "destructive",
        title: "No data to export",
        description: "There are no responses to export yet."
      });
      return;
    }
    
    const csvContent = buildResponsesCsv(processedResponses);
    
    // Create and trigger download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${surveyTitle}-responses.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Clean up
    URL.revokeObjectURL(url);
    
    toast({
      title: "Export successful",
      description: `${surveyTitle}-responses.csv has been downloaded.`
    });
  };
  
  return { exportToCSV };
}
