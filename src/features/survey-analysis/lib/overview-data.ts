import type { SurveyResponse } from '@/types/survey';

const MAX_DAYS = 30;

const dayLabel = (iso: string): string | null => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

export const buildOverviewData = (completed: SurveyResponse[], allRows: SurveyResponse[]) => {
  const perDay = new Map<string, number>();
  completed.forEach((response) => {
    const key = dayLabel(response.submittedAt);
    if (key) perDay.set(key, (perDay.get(key) ?? 0) + 1);
  });
  const days = Array.from(perDay.entries())
    .sort(([left], [right]) => left.localeCompare(right))
    .slice(-MAX_DAYS)
    .map(([day, count]) => ({ day, count }));

  const status = [
    { name: 'Submitted', value: allRows.filter((row) => !row.status || row.status === 'submitted').length },
    { name: 'Partial', value: allRows.filter((row) => row.status === 'partial').length },
    { name: 'Terminated', value: allRows.filter((row) => row.status === 'terminated').length },
  ].filter((entry) => entry.value > 0);

  return { days, status };
};
