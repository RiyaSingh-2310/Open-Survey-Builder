import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Survey } from '@/types/survey';
import { apiFetch } from '@/lib/api';
import { useQuerySurveyResponses } from '@/hooks/survey/useQuerySurveyResponses';
import { processResponses, filterResponseGroups, getResponseProcessingStats } from '../lib/ResponsesProcessor';
import { useCSVExporter } from '../lib/CSVExporter';
import { useReportExports } from './useReportExports';
import { getCompletedResponses, getSubmissionRows } from '../lib/response-populations';
import { debugLog } from '@/lib/logger';

export function useAnswersTab(survey: Survey, surveyId: string | undefined) {
  const [chartType, setChartType] = useState<Record<string, "bar" | "pie">>({});
  const [filterText, setFilterText] = useState("");
  const [sortBy, setSortBy] = useState<"default" | "count" | "alpha">("default");
  const [selectedResponseGroup, setSelectedResponseGroup] = useState<string | null>(null);
  
  // Fetch responses data
  const { data: responses, isLoading, error } = useQuerySurveyResponses(surveyId, { includeTerminated: true });
  const {
    data: insights,
    isLoading: insightsLoading,
    error: insightsError,
  } = useQuery({
    queryKey: ['surveyInsights', surveyId],
    queryFn: async () => apiFetch(`/surveys/${surveyId}/insights`),
    enabled: Boolean(surveyId),
  });

  // Summary / analytics only consider completed submissions.
  const completedResponses = useMemo(() => getCompletedResponses(responses), [responses]);
  // The Submissions table also lists terminated attempts (with a badge), never drafts.
  const submissionResponses = useMemo(() => getSubmissionRows(responses), [responses]);
  
  // Process the responses with enhanced logic
  const processedResponses = useMemo(() => {
    const processed = processResponses(survey, completedResponses);
    debugLog('Enhanced processed responses:', processed);
    return processed;
  }, [completedResponses, survey]);
  
  // Filter responses by question text
  const filteredResponses = useMemo(() => 
    filterResponseGroups(processedResponses, filterText),
    [processedResponses, filterText]
  );

  // Calculate total responses and processing stats
  const totalResponses = completedResponses.length;
  const processingStats = useMemo(() => 
    getResponseProcessingStats(survey, completedResponses),
    [survey, completedResponses]
  );
  
  // CSV export functionality
  const { exportToCSV } = useCSVExporter(processedResponses, survey.title);
  
  // Excel / SPSS / respondent-level CSV exports (same population as the summary: completed responses)
  const { exportReport, isExporting } = useReportExports({
    survey,
    processedResponses,
    completedResponses,
    allResponses: submissionResponses,
    chartTypes: chartType,
  });

  // Handle chart type change
  const handleChartTypeChange = (questionId: string, type: "bar" | "pie") => {
    setChartType(prev => ({
      ...prev,
      [questionId]: type
    }));
  };
  
  // Handle card click
  const handleCardClick = (questionId: string) => {
    setSelectedResponseGroup(questionId === selectedResponseGroup ? null : questionId);
  };
  
  // Get the selected response group data
  const selectedResponseData = useMemo(() => 
    selectedResponseGroup ? processedResponses.find(r => r.questionId === selectedResponseGroup) : null,
    [selectedResponseGroup, processedResponses]
  );

  return {
    chartType,
    filterText,
    setFilterText,
    sortBy,
    setSortBy,
    selectedResponseGroup,
    responses: completedResponses,
    submissionResponses,
    insights,
    insightsLoading,
    insightsError,
    isLoading,
    error,
    processedResponses,
    filteredResponses,
    totalResponses,
    processingStats,
    exportToCSV,
    exportReport,
    isExporting,
    handleChartTypeChange,
    handleCardClick,
    selectedResponseData
  };
}
