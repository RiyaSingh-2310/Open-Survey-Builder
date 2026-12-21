import type { AnswerValue, Question, QuestionOption } from '@/types/survey';

export type NpsCategory = 'promoter' | 'passive' | 'detractor';

export const NPS_MIN_SCORE = 0;
export const NPS_MAX_SCORE = 10;

export const NPS_CATEGORY_LABELS: Record<NpsCategory, string> = {
  promoter: 'Promoter',
  passive: 'Passive',
  detractor: 'Detractor',
};

export const DEFAULT_NPS_TITLE = 'How likely are you to recommend us to a friend or colleague?';
export const DEFAULT_NPS_LEFT_LABEL = 'Not at all likely';
export const DEFAULT_NPS_RIGHT_LABEL = 'Extremely likely';

export const DEFAULT_NPS_FOLLOW_UP_PROMPTS: Record<NpsCategory, string> = {
  promoter: 'What did we do well?',
  passive: 'What could we do better?',
  detractor: 'What went wrong, and how can we improve?',
};

/** Options are 0–10 and use the score itself as the option id, so the stored answer is simply "7". */
export const buildNpsOptions = (): QuestionOption[] =>
  Array.from({ length: NPS_MAX_SCORE - NPS_MIN_SCORE + 1 }, (_, index) => ({
    id: String(index),
    text: String(index),
  }));

/** Parses a stored answer into an integer score 0–10, or null when it is not a valid NPS score. */
export const parseNpsScore = (value: unknown): number | null => {
  if (typeof value === 'number' && Number.isInteger(value)) {
    return value >= NPS_MIN_SCORE && value <= NPS_MAX_SCORE ? value : null;
  }
  if (typeof value === 'string' && /^\d{1,2}$/.test(value.trim())) {
    const score = Number(value.trim());
    return score >= NPS_MIN_SCORE && score <= NPS_MAX_SCORE ? score : null;
  }
  return null;
};

/** Promoters 9–10, passives 7–8, detractors 0–6. */
export const getNpsCategory = (score: number): NpsCategory => {
  if (score >= 9) return 'promoter';
  if (score >= 7) return 'passive';
  return 'detractor';
};

/** Answer key used to store the optional follow-up text of an NPS question. */
export const npsFollowUpKey = (questionId: string): string => `${questionId}::followup`;

export const isNpsFollowUpKey = (key: string): boolean => key.endsWith('::followup');

export const getNpsFollowUpPrompt = (question: Question, category: NpsCategory): string => {
  const config = question.npsFollowUp;
  const configured = category === 'promoter'
    ? config?.promoterPrompt
    : category === 'passive'
      ? config?.passivePrompt
      : config?.detractorPrompt;
  return configured?.trim() || DEFAULT_NPS_FOLLOW_UP_PROMPTS[category];
};

export interface NpsSummary {
  total: number;
  promoters: number;
  passives: number;
  detractors: number;
  promoterPercent: number;
  passivePercent: number;
  detractorPercent: number;
  /** %promoters − %detractors, rounded; null when there are no answers. */
  score: number | null;
  distribution: number[];
}

export const summarizeNps = (scores: Array<number | null | undefined>): NpsSummary => {
  const distribution = Array.from({ length: NPS_MAX_SCORE - NPS_MIN_SCORE + 1 }, () => 0);
  let promoters = 0;
  let passives = 0;
  let detractors = 0;

  scores.forEach((score) => {
    if (score === null || score === undefined || score < NPS_MIN_SCORE || score > NPS_MAX_SCORE) {
      return;
    }
    distribution[score] += 1;
    const category = getNpsCategory(score);
    if (category === 'promoter') promoters += 1;
    else if (category === 'passive') passives += 1;
    else detractors += 1;
  });

  const total = promoters + passives + detractors;
  const percent = (count: number) => (total === 0 ? 0 : Math.round((count / total) * 100));

  return {
    total,
    promoters,
    passives,
    detractors,
    promoterPercent: percent(promoters),
    passivePercent: percent(passives),
    detractorPercent: percent(detractors),
    score: total === 0 ? null : Math.round(((promoters - detractors) / total) * 100),
    distribution,
  };
};

export const getNpsScoreFromAnswer = (value: AnswerValue | undefined): number | null => parseNpsScore(value);
