/**
 * READ-ONLY legacy-compatibility audit for the Phase 2/4 behaviour changes.
 *
 *   cd server && DATABASE_URL=<read-only snapshot or replica URL> npx tsx scripts/legacy-compat-audit.ts
 *
 * - Only SELECT-style reads (findMany / groupBy) are issued. Nothing is written, ever.
 * - Run it against a restored production SNAPSHOT or with a database user that only has SELECT.
 * - Output is aggregate JSON: counts and survey ids. No titles, answers, emails or connection details.
 * - Exit code 2 when a BLOCKER finding exists (see `blockers`), 0 otherwise.
 */
import { prisma } from '../src/prisma.js';
import { checkFinalSubmission } from '../src/lib/answer-validation.js';
import { actionsOf, getQuestions, hasConditionRule, isRecord, walkSurvey } from '../src/lib/survey-flow.js';

type Json = Record<string, unknown>;
const bump = (map: Record<string, number>, key: string, by = 1) => { map[key] = (map[key] ?? 0) + by; };

const main = async () => {
  const report: {
    surveys: { total: number; questionsNotArray: string[]; byQuestionType: Record<string, number> };
    rules: {
      withTerminateAction: string[];
      terminateWithoutConditions: string[];
      jumpWithoutConditions: string[];
      legacyJumpToPage: string[];
      legacyConditionalLogic: string[];
      surveysThatTerminateWithNoAnswers: string[];
    };
    responses: {
      total: number;
      byStatus: Record<string, number>;
      answersNotArray: number;
      metadataNotObject: number;
      submittedWouldTerminateNow: Record<string, number>;
      submittedWouldBeRejectedInEnforce: Record<string, number>;
      rejectionCodes: Record<string, number>;
    };
    blockers: string[];
  } = {
    surveys: { total: 0, questionsNotArray: [], byQuestionType: {} },
    rules: {
      withTerminateAction: [], terminateWithoutConditions: [], jumpWithoutConditions: [],
      legacyJumpToPage: [], legacyConditionalLogic: [], surveysThatTerminateWithNoAnswers: [],
    },
    responses: {
      total: 0, byStatus: {}, answersNotArray: 0, metadataNotObject: 0,
      submittedWouldTerminateNow: {}, submittedWouldBeRejectedInEnforce: {}, rejectionCodes: {},
    },
    blockers: [],
  };

  const surveys = await prisma.survey.findMany({ select: { id: true, questions: true } });
  const surveyById = new Map(surveys.map((s) => [s.id, s]));
  report.surveys.total = surveys.length;

  for (const survey of surveys) {
    if (!Array.isArray(survey.questions)) { report.surveys.questionsNotArray.push(survey.id); continue; }
    const questions = getQuestions(survey);
    const flags = new Set<string>();
    questions.forEach((question) => {
      bump(report.surveys.byQuestionType, String(question.type ?? 'unknown'));
      if (isRecord(question.conditionalLogic) && question.conditionalLogic.dependsOn) flags.add('legacyConditionalLogic');
      const logic = question.logic as Json | undefined;
      if (!isRecord(logic) || logic.enabled === false) return;
      const actions = actionsOf(logic);
      const conditional = hasConditionRule(logic);
      const hasTerminate = actions.some((a) => a.type === 'terminate_survey');
      const hasJump = actions.some((a) => a.type === 'jump_to_page' || a.type === 'jump_to_block');
      if (actions.some((a) => a.type === 'jump_to_page')) flags.add('legacyJumpToPage');
      if (hasTerminate) flags.add('withTerminateAction');
      if (hasTerminate && !conditional) flags.add('terminateWithoutConditions');
      if (hasJump && !conditional) flags.add('jumpWithoutConditions');
    });
    if (flags.has('legacyConditionalLogic')) report.rules.legacyConditionalLogic.push(survey.id);
    if (flags.has('legacyJumpToPage')) report.rules.legacyJumpToPage.push(survey.id);
    if (flags.has('withTerminateAction')) report.rules.withTerminateAction.push(survey.id);
    if (flags.has('terminateWithoutConditions')) report.rules.terminateWithoutConditions.push(survey.id);
    if (flags.has('jumpWithoutConditions')) report.rules.jumpWithoutConditions.push(survey.id);
    if (flags.has('withTerminateAction') && walkSurvey(survey, []).termination) {
      report.rules.surveysThatTerminateWithNoAnswers.push(survey.id);
    }
  }

  // Responses, in id-ordered batches so memory stays flat on large tables.
  let cursor: string | undefined;
  for (;;) {
    const batch = await prisma.surveyResponse.findMany({
      take: 500,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      orderBy: { id: 'asc' },
      select: { id: true, surveyId: true, status: true, answers: true, metadata: true },
    });
    if (batch.length === 0) break;
    cursor = batch[batch.length - 1].id;
    for (const response of batch) {
      report.responses.total += 1;
      bump(report.responses.byStatus, response.status);
      if (!Array.isArray(response.answers)) report.responses.answersNotArray += 1;
      if (response.metadata !== null && !isRecord(response.metadata)) report.responses.metadataNotObject += 1;
      if (response.status !== 'submitted') continue;
      const survey = surveyById.get(response.surveyId);
      if (!survey || !Array.isArray(survey.questions)) continue;
      if (walkSurvey(survey, response.answers).termination) bump(report.responses.submittedWouldTerminateNow, response.surveyId);
      const check = checkFinalSubmission(survey, response.answers);
      if (!check.ok) {
        bump(report.responses.submittedWouldBeRejectedInEnforce, response.surveyId);
        bump(report.responses.rejectionCodes, check.code ?? 'UNKNOWN');
      }
    }
  }

  if (report.rules.terminateWithoutConditions.length) report.blockers.push('terminate rule without conditions: every respondent is terminated (owner review)');
  if (report.rules.surveysThatTerminateWithNoAnswers.length) report.blockers.push('survey terminates a respondent who has answered nothing (owner review)');
  if (report.surveys.questionsNotArray.length) report.blockers.push('survey.questions is not a JSON array');
  if (report.responses.answersNotArray) report.blockers.push('response.answers is not a JSON array');

  console.log(JSON.stringify(report, null, 2));
  await prisma.$disconnect();
  process.exit(report.blockers.length ? 2 : 0);
};

main().catch((error) => {
  console.error('audit failed:', error instanceof Error ? error.message.replace(/mysql:\/\/\S+/g, 'mysql://<redacted>') : 'unknown error');
  process.exit(1);
});
