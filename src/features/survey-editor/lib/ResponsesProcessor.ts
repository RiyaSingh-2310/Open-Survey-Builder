import { Survey, Question, SurveyResponse, AnswerValue } from '@/types/survey';
import { getAnswerAnalyticsValues } from '@/lib/answer-values';
import {
  getNpsCategory,
  isNpsFollowUpKey,
  npsFollowUpKey,
  parseNpsScore,
  summarizeNps,
  type NpsCategory,
  type NpsSummary,
} from '@/lib/nps';
import { debugLog } from '@/lib/logger';

export interface ResponseData {
  answer: string;
  count: number;
  percentage?: number;
}

export interface ProcessedResponseGroup {
  questionId: string;
  question: string;
  responses: ResponseData[];
  likert: boolean;
  questionType: string;
  isOrphaned?: boolean; // Flag for responses to deleted/modified questions
  /** Net Promoter Score breakdown (NPS questions only). */
  nps?: NpsSummary;
  /** Free-text follow-up answers with the respondent's NPS category (NPS questions only). */
  npsFollowUps?: Array<{ category: NpsCategory; text: string }>;
}

export interface ResponseProcessingStats {
  totalResponses: number;
  matchedQuestions: number;
  orphanedResponses: number;
  questionsWithResponses: number;
  questionsWithoutResponses: number;
}

const COLORS = ['#2563eb', '#0ea5e9', '#0284c7', '#0369a1', '#075985', '#0c4a6e'];

const accumulateAnswerValues = (
  answerCounts: Record<string, number>,
  values: string[],
) => {
  values.forEach((value) => {
    const key = value || '(Empty response)';
    answerCounts[key] = (answerCounts[key] || 0) + 1;
  });
};

const collectAnswerLabels = (
  question: Question | undefined,
  value: AnswerValue | undefined,
): string[] => {
  if (value === undefined || value === null) {
    return [];
  }

  if (question) {
    const analyticsValues = getAnswerAnalyticsValues(question, value);
    if (analyticsValues.length > 0) {
      return analyticsValues;
    }
  }

  if (typeof value === 'string') {
    return [value];
  }

  if (Array.isArray(value)) {
    return value.map((entry) => String(entry));
  }

  if (typeof value === 'object') {
    try {
      return [JSON.stringify(value)];
    } catch {
      return ['(Complex response)'];
    }
  }

  return [String(value)];
};

export function processResponses(survey: Survey, responses: SurveyResponse[] | undefined): ProcessedResponseGroup[] {
  debugLog('Processing responses:', { surveyQuestionsCount: survey.questions.length, responsesCount: responses?.length || 0 });
  
  if (!responses || responses.length === 0) {
    debugLog('No responses to process');
    return [];
  }

  // Create a map of current question IDs for quick lookup
  const currentQuestionMap = new Map(
    survey.questions.map(q => [q.id, q])
  );

  // Collect all unique question IDs from responses
  const responseQuestionIds = new Set<string>();
  responses.forEach(response => {
    (response.answers || []).forEach(answer => {
      if (answer?.questionId && !isNpsFollowUpKey(answer.questionId)) {
        responseQuestionIds.add(answer.questionId);
      }
    });
  });

  debugLog('Current survey question IDs:', Array.from(currentQuestionMap.keys()));
  debugLog('Question IDs in responses:', Array.from(responseQuestionIds));

  const result: ProcessedResponseGroup[] = [];

  // Process current questions with responses
  survey.questions.forEach(question => {
    debugLog(`Processing current question ${question.id} of type ${question.type}`);
    
    // Collect all answers for this question
    const answerCounts: Record<string, number> = {};
    
    // Count occurrences of each answer
    responses.forEach(response => {
      const answer = (response.answers || []).find((a) => a.questionId === question.id);
      
      if (answer) {
        accumulateAnswerValues(answerCounts, collectAnswerLabels(question, answer.value));
      }
    });

    debugLog(`Question ${question.id} answer counts:`, answerCounts);

    const skippedCount = responses.filter((response) => {
      const skipped = response.metadata?.skippedQuestionIds;
      return Array.isArray(skipped) && skipped.includes(question.id);
    }).length;

    // Only add to results if there are responses or recorded skips
    if (Object.keys(answerCounts).length > 0 || skippedCount > 0) {
      const processedAnswers = Object.keys(answerCounts).length > 0
        ? calculatePercentages(processAnswersForQuestion(question, answerCounts))
        : [];
      if (skippedCount > 0) {
        processedAnswers.push({
          answer: 'Skipped',
          count: skippedCount,
          percentage: Math.round((skippedCount / responses.length) * 100),
        });
      }
      
      const npsFields = question.type === 'nps' ? buildNpsFields(question, responses) : {};

      result.push({
        questionId: question.id,
        question: question.text || `Question ${question.id}`,
        responses: processedAnswers,
        likert: question.type.startsWith('likert'),
        questionType: question.type,
        isOrphaned: false,
        ...npsFields,
      });
    }
  });

  // Process orphaned responses (responses to questions no longer in survey)
  const orphanedQuestionIds = Array.from(responseQuestionIds).filter(
    qId => !currentQuestionMap.has(qId)
  );

  debugLog('Orphaned question IDs:', orphanedQuestionIds);

  orphanedQuestionIds.forEach(questionId => {
    debugLog(`Processing orphaned question ${questionId}`);
    
    const answerCounts: Record<string, number> = {};
    
    responses.forEach(response => {
      const answer = (response.answers || []).find((a) => a.questionId === questionId);
      
      if (answer) {
        accumulateAnswerValues(answerCounts, collectAnswerLabels(undefined, answer.value));
      }
    });

    if (Object.keys(answerCounts).length > 0) {
      const processedAnswers = Object.entries(answerCounts).map(([value, count]) => ({
        answer: value || '(Empty response)',
        count: count
      }));

      result.push({
        questionId: questionId,
        question: `[Archived Question] ID: ${questionId}`,
        responses: processedAnswers,
        likert: false,
        questionType: 'archived',
        isOrphaned: true
      });
    }
  });

  // Fallback: submissions exist but no question-level groups could be built
  // (e.g. empty answer payloads). Still surface something in Summary.
  if (result.length === 0 && responses.length > 0) {
    result.push({
      questionId: '__unmapped__',
      question: 'Responses without matching question structure',
      responses: [{
        answer: `${responses.length} submission${responses.length === 1 ? '' : 's'}`,
        count: responses.length,
      }],
      likert: false,
      questionType: 'archived',
      isOrphaned: true,
    });
  }

  debugLog('Final processed response groups:', result.length);
  return result;
}

function buildNpsFields(
  question: Question,
  responses: SurveyResponse[],
): Pick<ProcessedResponseGroup, 'nps' | 'npsFollowUps'> {
  const scores: number[] = [];
  const npsFollowUps: Array<{ category: NpsCategory; text: string }> = [];

  responses.forEach((response) => {
    const answers = response.answers || [];
    const score = parseNpsScore(answers.find((a) => a.questionId === question.id)?.value);
    if (score === null) return;
    scores.push(score);

    const followUp = answers.find((a) => a.questionId === npsFollowUpKey(question.id))?.value;
    if (typeof followUp === 'string' && followUp.trim()) {
      npsFollowUps.push({ category: getNpsCategory(score), text: followUp.trim() });
    }
  });

  return { nps: summarizeNps(scores), npsFollowUps };
}

function processAnswersForQuestion(question: Question, answerCounts: Record<string, number>): ResponseData[] {
  if (question.type === 'nps') {
    return Object.entries(answerCounts)
      .filter(([score]) => parseNpsScore(score) !== null)
      .sort((a, b) => Number(a[0]) - Number(b[0]))
      .map(([score, count]) => ({ answer: score, count }));
  }

  if (question.type === 'text') {
    // For text questions, show individual responses or aggregate if too many
    const textResponses = Object.entries(answerCounts);
    if (textResponses.length > 10) {
      // If too many unique text responses, show total count
      const totalResponses = Object.values(answerCounts).reduce((sum, count) => sum + count, 0);
      return [{
        answer: `${totalResponses} text responses`,
        count: totalResponses
      }];
    } else {
      // Show individual text responses
      return textResponses.map(([text, count]) => ({
        answer: text || '(Empty response)',
        count: count
      }));
    }
  }

  if (
    question.type === 'multipleChoice' ||
    question.type === 'checkboxes' ||
    question.type === 'likert5' ||
    question.type === 'likert7' ||
    question.type === 'likert10' ||
    question.type === 'ranking'
  ) {
    // For choice-based questions, map option IDs to text when possible
    const optionMap = new Map(
      question.options?.map(option => [option.id, option.text]) || []
    );

    return Object.entries(answerCounts).map(([answerId, count]) => {
      const mapped = optionMap.get(answerId);
      const answerText = (mapped && mapped.trim()) || (answerId && String(answerId).trim()) || '(Untitled option)';
      return {
        answer: answerText,
        count: count
      };
    });
  }

  // Matrix / file / signature / other: labels already normalized upstream
  return Object.entries(answerCounts).map(([value, count]) => ({
    answer: value || '(Empty response)',
    count: count
  }));
}

export function getResponseProcessingStats(survey: Survey, responses: SurveyResponse[] | undefined): ResponseProcessingStats {
  if (!responses || responses.length === 0) {
    return {
      totalResponses: 0,
      matchedQuestions: 0,
      orphanedResponses: 0,
      questionsWithResponses: 0,
      questionsWithoutResponses: survey.questions.length
    };
  }

  const currentQuestionIds = new Set(survey.questions.map(q => q.id));
  const responseQuestionIds = new Set<string>();
  
  responses.forEach(response => {
    response.answers.forEach(answer => {
      if (!isNpsFollowUpKey(answer.questionId)) {
        responseQuestionIds.add(answer.questionId);
      }
    });
  });

  const matchedQuestionIds = Array.from(responseQuestionIds).filter(qId => currentQuestionIds.has(qId));
  const orphanedQuestionIds = Array.from(responseQuestionIds).filter(qId => !currentQuestionIds.has(qId));

  let orphanedResponseCount = 0;
  orphanedQuestionIds.forEach(questionId => {
    responses.forEach(response => {
      if (response.answers.some(a => a.questionId === questionId)) {
        orphanedResponseCount++;
      }
    });
  });

  return {
    totalResponses: responses.length,
    matchedQuestions: matchedQuestionIds.length,
    orphanedResponses: orphanedResponseCount,
    questionsWithResponses: matchedQuestionIds.length,
    questionsWithoutResponses: survey.questions.length - matchedQuestionIds.length
  };
}

export function calculatePercentages(responses: ResponseData[]): ResponseData[] {
  const total = responses.reduce((sum, item) => sum + item.count, 0);
  return responses.map(item => ({
    ...item,
    percentage: Math.round((item.count / total) * 100)
  }));
}

export function sortResponses(responses: ResponseData[], sortBy: "default" | "count" | "alpha"): ResponseData[] {
  const processedResponses = calculatePercentages(responses);
  
  if (sortBy === "count") {
    return [...processedResponses].sort((a, b) => b.count - a.count);
  } else if (sortBy === "alpha") {
    return [...processedResponses].sort((a, b) => a.answer.localeCompare(b.answer));
  }
  
  return processedResponses;
}

export function filterResponseGroups(
  responseGroups: ProcessedResponseGroup[],
  filterText: string
): ProcessedResponseGroup[] {
  return responseGroups.filter(item => 
    item.question.toLowerCase().includes(filterText.toLowerCase())
  );
}
