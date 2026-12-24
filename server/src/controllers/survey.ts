import type { Request, Response } from 'express';
import { Prisma, type QuestionRecording } from '@prisma/client';
import { randomBytes } from 'node:crypto';
import fs from 'fs';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { prisma } from '../prisma.js';
import {
  hasDuplicateSubmission,
  isDuplicateProtectionEnabled,
  shouldPreventDuplicateOnPartialSave,
} from '../lib/duplicate-protection.js';
import {
  isPartialSubmissionCaptureEnabled,
  sanitizePartialSubmissionAnswers,
} from '../lib/partial-submissions.js';
import {
  getPublicFormAccessTokenFromRequest,
  hasValidPublicFormAccessToken,
  isSurveyPasswordProtected,
  prepareSurveySettingsForStorage,
  sanitizeSurveyForClient,
} from '../lib/public-form-access.js';
import { buildRecordingStoragePath, getRecordingAbsolutePath } from '../uploads.js';
import {
  folderCreateSchema,
  folderUpdateSchema,
  responseDeletionSchema,
  surveyCreateSchema,
  surveyUpdateSchema,
} from '../validators/survey.js';
import {
  createSurveyRevisionSnapshot,
  shouldCreateRevisionForUpdate,
} from './survey-revisions.js';
import { normalizeSurveyQuestions } from '../lib/question-normalization.js';
import { findServerTermination } from '../lib/survey-flow.js';
import { checkFinalSubmission, getAnswerValidationMode } from '../lib/answer-validation.js';
import { validateSurveyLogicForPublish } from '../lib/logic-publish-validation.js';
import {
  getSubmissionRestriction,
  hashDeviceToken,
  hashEmailKey,
  readDeviceToken,
  readRespondentEmail,
  readRespondentName,
  validateRespondentIdentity,
  validateSurveyRuntimeSettings,
} from '../lib/respondent-runtime.js';
import {
  buildRespondentQuestionOrder,
  preserveQuestionOrderMetadata,
  validateQuestionRandomization,
} from '../lib/question-order.js';
import { assertFormAcceptsResponses, getFormClosedState, getMaxSubmissions, getResponseLimitState } from '../lib/form-access.js';
import { sanitizeAutomationRulesForRespondents, withComputedFieldMetadata } from '../lib/calculated-fields.js';
import { sendSurveyNotifications } from '../lib/survey-notifications.js';

interface SurveyAccessContext {
  userId?: string | null;
  teamId?: string | null;
}

interface SurveyAssociationInput {
  teamId?: string | null;
  folderId?: string | null;
}

interface ResponseSessionTokenPayload extends jwt.JwtPayload {
  responseId: string;
  scope: string;
  surveyId: string;
}

type SurveyJsonFieldName =
  | 'appearance'
  | 'branding'
  | 'shareMeta'
  | 'seo'
  | 'settings'
  | 'notifications'
  | 'retention'
  | 'hiddenFields'
  | 'computedFields'
  | 'automationRules'
  | 'delivery';

const surveyJsonFieldNames: SurveyJsonFieldName[] = [
  'appearance',
  'branding',
  'shareMeta',
  'seo',
  'settings',
  'notifications',
  'retention',
  'hiddenFields',
  'computedFields',
  'automationRules',
  'delivery',
];

const isRecordLike = (value: unknown): value is Record<string, unknown> => (
  typeof value === 'object' && value !== null && !Array.isArray(value)
);

const toInputJsonValue = (value: unknown): Prisma.InputJsonValue => (
  value as unknown as Prisma.InputJsonValue
);

const toNullableInputJsonValue = (
  value: unknown,
): Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput => (
  value === null
    ? Prisma.JsonNull
    : toInputJsonValue(value)
);

const mapSurveyJsonFields = (
  source: Partial<Record<SurveyJsonFieldName, unknown>>,
) => (
  surveyJsonFieldNames.reduce<Record<string, Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput>>((acc, field) => {
    if (Object.prototype.hasOwnProperty.call(source, field)) {
      acc[field] = toNullableInputJsonValue(source[field]);
    }

    return acc;
  }, {})
);

const RESPONSE_SESSION_SCOPE = 'response-session';
const RESPONSE_SESSION_HEADER = 'x-response-session-token';

const logControllerError = (scope: string, error: unknown) => {
  const message = error instanceof Error ? error.message : 'Unknown error';
  console.error(`[${scope}] ${message}`);
};

const getValidationMessage = (issues: { message?: string }[]) => (
  issues[0]?.message || 'Invalid request body'
);

const hasSurveyAccess = async (
  survey: SurveyAccessContext,
  userId?: string,
  roles?: string[]
) => {
  if (!userId) {
    return false;
  }

  if (survey.userId === userId) {
    return true;
  }

  if (!survey.teamId) {
    return false;
  }

  const membership = await prisma.teamMember.findFirst({
    where: {
      teamId: survey.teamId,
      userId,
      ...(roles ? { role: { in: roles } } : {}),
    },
  });

  return Boolean(membership);
};

const createResponseSessionToken = (responseId: string, surveyId: string) => (
  jwt.sign(
    {
      responseId,
      scope: RESPONSE_SESSION_SCOPE,
      surveyId,
    },
    config.jwtSecret,
    { expiresIn: '2h' }
  )
);

const hasValidResponseSessionToken = (
  token: string | undefined,
  responseId: string,
  surveyId: string
) => {
  if (!token) {
    return false;
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret) as ResponseSessionTokenPayload;

    return decoded.scope === RESPONSE_SESSION_SCOPE
      && decoded.responseId === responseId
      && decoded.surveyId === surveyId;
  } catch {
    return false;
  }
};

const getResponseSessionTokenFromRequest = (req: Pick<Request, 'body' | 'header'>) => {
  const headerToken = req.header(RESPONSE_SESSION_HEADER);

  if (typeof headerToken === 'string' && headerToken.trim().length > 0) {
    return headerToken;
  }

  const sessionToken = req.body?.sessionToken;
  if (typeof sessionToken === 'string' && sessionToken.trim().length > 0) {
    return sessionToken;
  }

  const responseToken = req.body?.responseToken;
  return typeof responseToken === 'string' && responseToken.trim().length > 0
    ? responseToken
    : undefined;
};

const hasValidPublicFormAccess = (
  req: Pick<Request, 'body' | 'header'>,
  survey: { id: string; publicCode?: string | null },
) => (
  hasValidPublicFormAccessToken(
    getPublicFormAccessTokenFromRequest(req),
    survey.id,
    survey.publicCode,
  )
);

const mapRecordingForClient = (recording: QuestionRecording) => ({
  ...recording,
  recordingUrl: `/api/surveys/recordings/${recording.id}/file`,
});

const deleteRecordingFileIfExists = (storagePath: string) => {
  const filePath = getRecordingAbsolutePath(storagePath);

  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
};

const resolveSurveyAssociations = async (
  userId: string,
  { teamId, folderId }: SurveyAssociationInput,
) => {
  let resolvedTeamId = teamId ?? null;
  const resolvedFolderId = folderId ?? null;

  if (resolvedTeamId) {
    const membership = await prisma.teamMember.findFirst({
      where: {
        teamId: resolvedTeamId,
        userId,
      },
    });

    if (!membership) {
      return { ok: false as const, status: 403, message: 'Forbidden: You do not belong to this team' };
    }
  }

  if (!resolvedFolderId) {
    return {
      ok: true as const,
      teamId: resolvedTeamId,
      folderId: resolvedFolderId,
    };
  }

  const folder = await prisma.folder.findUnique({
    where: { id: resolvedFolderId },
  });

  if (!folder) {
    return { ok: false as const, status: 400, message: 'Folder not found' };
  }

  if (folder.userId) {
    if (folder.userId !== userId) {
      return { ok: false as const, status: 403, message: 'Forbidden: You do not own this folder' };
    }

    if (resolvedTeamId) {
      return { ok: false as const, status: 400, message: 'A personal folder cannot be combined with a team association' };
    }
  }

  if (folder.teamId) {
    const membership = await prisma.teamMember.findFirst({
      where: {
        teamId: folder.teamId,
        userId,
      },
    });

    if (!membership) {
      return { ok: false as const, status: 403, message: 'Forbidden: You do not have access to this team folder' };
    }

    if (resolvedTeamId && resolvedTeamId !== folder.teamId) {
      return { ok: false as const, status: 400, message: 'Folder does not belong to the selected team' };
    }

    resolvedTeamId = folder.teamId;
  }

  return {
    ok: true as const,
    teamId: resolvedTeamId,
    folderId: resolvedFolderId,
  };
};

// Survey CRUD
export const getSurveys = async (req: Request, res: Response) => {
  const userId = req.user?.id;

  try {
    const surveys = await prisma.survey.findMany({
      where: {
        OR: [
          { userId },
          {
            team: {
              members: {
                some: { userId },
              },
            },
          },
        ],
      },
      include: {
        team: {
          select: { id: true, name: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(surveys.map((survey) => (
      sanitizeSurveyForClient(survey as unknown as Record<string, unknown>)
    )));
  } catch (error) {
    logControllerError('survey.getSurveys', error);
    res.status(500).json({ message: 'Error fetching surveys' });
  }
};

export const getSurveyById = async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user?.id;

  try {
    if (!userId) {
      // Public respondents must use GET /api/surveys/public/:publicCode.
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const survey = await prisma.survey.findUnique({
      where: { id: id as string },
      include: {
        folder: true,
        team: true,
      },
    });

    if (!survey) {
      return res.status(404).json({ message: 'Survey not found' });
    }

    const canAccessSurvey = await hasSurveyAccess(survey, userId);

    if (!canAccessSurvey) {
      return res.status(403).json({ message: 'Forbidden: You do not have access to this survey' });
    }

    res.json(sanitizeSurveyForClient(survey as unknown as Record<string, unknown>));
  } catch (error) {
    logControllerError('survey.getSurveyById', error);
    res.status(500).json({ message: 'Error fetching survey' });
  }
};

export const getSurveyByPublicCode = async (req: Request, res: Response) => {
  const { publicCode } = req.params;

  try {
    const survey = await prisma.survey.findUnique({
      where: { publicCode: publicCode as string },
    });

    if (!survey || !survey.isPublished) {
      return res.status(404).json({ message: 'Survey not found or not published' });
    }

    const isLocked = isSurveyPasswordProtected(survey)
      && !hasValidPublicFormAccess(req, survey);
    const closedState = getFormClosedState(survey);
    const submittedCount = await prisma.surveyResponse.count({
      where: {
        surveyId: survey.id,
        status: 'submitted',
        deletedAt: null,
      },
    });
    const limitState = closedState
      ? null
      : (await assertFormAcceptsResponses(survey, async () => submittedCount));

    const publicPayload = sanitizeSurveyForClient(
      survey as unknown as Record<string, unknown>,
      {
        locked: isLocked,
        closed: Boolean(closedState || limitState),
        closedTitle: closedState?.title || limitState?.title,
        closedDescription: closedState?.description || limitState?.description,
        closedReason: closedState ? 'closed' : (limitState ? 'quota' : undefined),
      },
    );
    // Owner-only configuration must never reach respondents (Phase 4 security audit).
    PUBLIC_SURVEY_PRIVATE_FIELDS.forEach((field) => {
      delete (publicPayload as Record<string, unknown>)[field];
    });
    const respondentRules = sanitizeAutomationRulesForRespondents(survey.automationRules);
    if (respondentRules && respondentRules.length > 0) {
      (publicPayload as Record<string, unknown>).automationRules = respondentRules;
    }
    res.json(publicPayload);
  } catch (error) {
    logControllerError('survey.getSurveyByPublicCode', error);
    res.status(500).json({ message: 'Error fetching survey by public code' });
  }
};

export const createSurvey = async (req: Request, res: Response) => {
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  try {
    const parsed = surveyCreateSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({ message: 'Invalid survey payload' });
    }

    const {
      name,
      description,
      questions,
      folderId,
      teamId,
      appearance,
      branding,
      shareMeta,
      seo,
      settings,
      notifications,
      retention,
      hiddenFields,
      computedFields,
      automationRules,
      delivery,
      ...rest
    } = parsed.data;
    const associations = await resolveSurveyAssociations(userId, { folderId, teamId });

    if (!associations.ok) {
      return res.status(associations.status).json({ message: associations.message });
    }

    const preparedSettings = Object.prototype.hasOwnProperty.call(parsed.data, 'settings')
      ? await prepareSurveySettingsForStorage(undefined, settings)
      : settings;
    if (preparedSettings) {
      const settingsError = validateSurveyRuntimeSettings(preparedSettings);
      if (settingsError) {
        return res.status(400).json({ message: settingsError, code: 'INVALID_SETTINGS' });
      }
    }

    const normalizedQuestions = normalizeSurveyQuestions(questions || []);

    const createData: Prisma.SurveyUncheckedCreateInput = {
      name,
      description,
      questions: toInputJsonValue(normalizedQuestions),
      folderId: associations.folderId,
      teamId: associations.teamId,
      userId,
      ...mapSurveyJsonFields({
        appearance,
        branding,
        shareMeta,
        seo,
        ...(Object.prototype.hasOwnProperty.call(parsed.data, 'settings')
          ? { settings: preparedSettings }
          : {}),
        notifications,
        retention,
        hiddenFields,
        computedFields,
        automationRules,
        delivery,
      }),
      ...rest,
    };

    const survey = await prisma.survey.create({
      data: createData,
    });

    res.status(201).json(sanitizeSurveyForClient(survey as unknown as Record<string, unknown>));
  } catch (error) {
    logControllerError('survey.createSurvey', error);
    res.status(500).json({ message: 'Error creating survey' });
  }
};

export const updateSurvey = async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user?.id;

  try {
    const survey = await prisma.survey.findUnique({ where: { id: id as string } });

    if (!survey) {
      return res.status(404).json({ message: 'Survey not found' });
    }

    const canUpdateSurvey = await hasSurveyAccess(survey, userId, ['owner', 'admin']);

    if (!canUpdateSurvey) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const parsed = surveyUpdateSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({ message: 'Invalid survey payload' });
    }

    const nextTeamId = Object.prototype.hasOwnProperty.call(parsed.data, 'teamId')
      ? parsed.data.teamId ?? null
      : survey.teamId ?? null;
    const nextFolderId = Object.prototype.hasOwnProperty.call(parsed.data, 'folderId')
      ? parsed.data.folderId ?? null
      : survey.folderId ?? null;

    const associations = await resolveSurveyAssociations(userId as string, {
      teamId: nextTeamId,
      folderId: nextFolderId,
    });

    if (!associations.ok) {
      return res.status(associations.status).json({ message: associations.message });
    }

    const {
      questions,
      appearance,
      branding,
      shareMeta,
      seo,
      settings,
      notifications,
      retention,
      hiddenFields,
      computedFields,
      automationRules,
      delivery,
      ...restUpdates
    } = parsed.data;
    const preparedSettings = Object.prototype.hasOwnProperty.call(parsed.data, 'settings')
      ? await prepareSurveySettingsForStorage(survey.settings, settings)
      : undefined;
    if (preparedSettings) {
      const settingsError = validateSurveyRuntimeSettings(preparedSettings);
      if (settingsError) {
        return res.status(400).json({ message: settingsError, code: 'INVALID_SETTINGS' });
      }
    }
    const publishing = parsed.data.isPublished === true || (parsed.data.isPublished !== false && survey.isPublished);
    if (publishing) {
      const questionsForPublish = Object.prototype.hasOwnProperty.call(parsed.data, 'questions')
        ? normalizeSurveyQuestions(questions || [])
        : survey.questions;
      const logicIssues = validateSurveyLogicForPublish(questionsForPublish);
      if (logicIssues.length > 0) {
        return res.status(400).json({
          message: logicIssues[0],
          code: 'INVALID_LOGIC',
          issues: logicIssues,
        });
      }
      const settingsForPublish = preparedSettings ?? survey.settings;
      const randomizationIssues = validateQuestionRandomization(questionsForPublish, settingsForPublish);
      if (randomizationIssues.length > 0) {
        return res.status(400).json({
          message: randomizationIssues[0],
          code: 'INVALID_RANDOMIZATION',
          issues: randomizationIssues,
        });
      }
    }
    const updates: Prisma.SurveyUncheckedUpdateInput = {
      ...restUpdates,
      ...(Object.prototype.hasOwnProperty.call(parsed.data, 'questions')
        ? { questions: toInputJsonValue(normalizeSurveyQuestions(questions || [])) }
        : {}),
      ...mapSurveyJsonFields({
        ...(Object.prototype.hasOwnProperty.call(parsed.data, 'appearance') ? { appearance } : {}),
        ...(Object.prototype.hasOwnProperty.call(parsed.data, 'branding') ? { branding } : {}),
        ...(Object.prototype.hasOwnProperty.call(parsed.data, 'shareMeta') ? { shareMeta } : {}),
        ...(Object.prototype.hasOwnProperty.call(parsed.data, 'seo') ? { seo } : {}),
        ...(Object.prototype.hasOwnProperty.call(parsed.data, 'settings')
          ? { settings: preparedSettings }
          : {}),
        ...(Object.prototype.hasOwnProperty.call(parsed.data, 'notifications') ? { notifications } : {}),
        ...(Object.prototype.hasOwnProperty.call(parsed.data, 'retention') ? { retention } : {}),
        ...(Object.prototype.hasOwnProperty.call(parsed.data, 'hiddenFields') ? { hiddenFields } : {}),
        ...(Object.prototype.hasOwnProperty.call(parsed.data, 'computedFields') ? { computedFields } : {}),
        ...(Object.prototype.hasOwnProperty.call(parsed.data, 'automationRules') ? { automationRules } : {}),
        ...(Object.prototype.hasOwnProperty.call(parsed.data, 'delivery') ? { delivery } : {}),
      }),
      ...(Object.prototype.hasOwnProperty.call(parsed.data, 'teamId') || associations.teamId !== (survey.teamId ?? null)
        ? { teamId: associations.teamId }
        : {}),
      ...(Object.prototype.hasOwnProperty.call(parsed.data, 'folderId')
        ? { folderId: associations.folderId }
        : {}),
    };

    // Auto-generate publicCode when publishing for the first time
    if (updates.isPublished === true && !survey.publicCode) {
      updates.publicCode = randomBytes(8).toString('base64url');
    }

    const updated = await prisma.survey.update({
      where: { id: id as string },
      data: updates,
    });

    if (shouldCreateRevisionForUpdate(parsed.data as Record<string, unknown>)) {
      await createSurveyRevisionSnapshot(
        updated.id,
        updated as unknown as Record<string, unknown>,
      );
    }

    res.json(sanitizeSurveyForClient(updated as unknown as Record<string, unknown>));
  } catch (error) {
    logControllerError('survey.updateSurvey', error);
    res.status(500).json({ message: 'Error updating survey' });
  }
};

export const deleteSurvey = async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user?.id;

  try {
    const survey = await prisma.survey.findUnique({ where: { id: id as string } });

    if (!survey) {
      return res.status(404).json({ message: 'Survey not found' });
    }

    const canDeleteSurvey = await hasSurveyAccess(survey, userId, ['owner', 'admin']);

    if (!canDeleteSurvey) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    await prisma.survey.delete({ where: { id: id as string } });
    res.json({ message: 'Survey deleted' });
  } catch (error) {
    logControllerError('survey.deleteSurvey', error);
    res.status(500).json({ message: 'Error deleting survey' });
  }
};

export const startResponseSession = async (req: Request, res: Response) => {
  const { surveyId } = req.params;
  const participantId = req.user?.id;
  const { metadata, participantEmail } = req.body ?? {};

  try {
    const survey = await prisma.survey.findUnique({
      where: { id: surveyId as string },
    });

    if (!survey) {
      return res.status(404).json({ message: 'Survey not found' });
    }

    if (!survey.isPublished) {
      return res.status(403).json({ message: 'Survey is not published' });
    }

    const accessDenial = await assertFormAcceptsResponses(survey, async () => (
      prisma.surveyResponse.count({
        where: {
          surveyId: survey.id,
          status: 'submitted',
          deletedAt: null,
        },
      })
    ));

    if (accessDenial) {
      return res.status(accessDenial.status).json({
        message: accessDenial.message,
        code: accessDenial.code,
        title: accessDenial.title,
        description: accessDenial.description,
      });
    }

    if (isSurveyPasswordProtected(survey)) {
      const hasManagerAccess = await hasSurveyAccess(survey, participantId, ['owner', 'admin']);
      if (!hasValidPublicFormAccess(req, survey) && !hasManagerAccess) {
        return res.status(403).json({ message: 'Password required' });
      }
    }

    const response = await prisma.surveyResponse.create({
      data: {
        surveyId: surveyId as string,
        participantId,
        participantEmail,
        metadata: metadata || {},
        status: 'draft',
      },
    });
    const questionOrder = buildRespondentQuestionOrder(survey.questions, survey.settings, response.id);
    const sessionMetadata = {
      ...(metadata && typeof metadata === 'object' && !Array.isArray(metadata) ? metadata : {}),
      randomizationSeed: response.id,
      questionOrder,
    };
    await prisma.surveyResponse.update({
      where: { id: response.id },
      data: { metadata: sessionMetadata },
    });
    const responseSessionToken = createResponseSessionToken(response.id, surveyId as string);

    res.status(201).json({
      responseId: response.id,
      responseToken: responseSessionToken,
      sessionToken: responseSessionToken,
      status: response.status,
      questionOrder,
      randomizationSeed: response.id,
    });
  } catch (error) {
    logControllerError('survey.startResponseSession', error);
    res.status(500).json({ message: 'Error starting response session' });
  }
};

export const getResponseSession = async (req: Request, res: Response) => {
  const { responseId } = req.params;
  const userId = req.user?.id;
  const sessionToken = getResponseSessionTokenFromRequest(req);

  try {
    const responseData = await prisma.surveyResponse.findUnique({
      where: { id: responseId as string },
      include: { survey: true },
    });

    if (!responseData) {
      return res.status(404).json({ message: 'Response not found' });
    }

    const hasTokenAccess = hasValidResponseSessionToken(
      sessionToken,
      responseData.id,
      responseData.surveyId,
    );
    const hasParticipantAccess = Boolean(userId && responseData.participantId === userId);
    const hasManagerAccess = await hasSurveyAccess(responseData.survey, userId, ['owner', 'admin']);

    if (!hasTokenAccess && !hasParticipantAccess && !hasManagerAccess) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    res.json({
      responseId: responseData.id,
      status: responseData.status,
      answers: Array.isArray(responseData.answers) ? responseData.answers : [],
      metadata: typeof responseData.metadata === 'object' && responseData.metadata !== null
        ? responseData.metadata
        : {},
    });
  } catch (error) {
    logControllerError('survey.getResponseSession', error);
    res.status(500).json({ message: 'Error loading response session' });
  }
};

/** Survey columns that only the owner / team may see. */
const PUBLIC_SURVEY_PRIVATE_FIELDS = ['userId', 'teamId', 'notifications', 'automationRules', 'retention'] as const;

type FinalAnswersOutcome =
  | { rejection: ReturnType<typeof checkFinalSubmission>; answers?: undefined }
  | { rejection?: undefined; answers: unknown };

/**
 * Applies the Phase 4 server-side validation to a final submission.
 * `enforce` rejects invalid submissions and stores cleaned answers, `monitor` only logs what it would
 * have done, `off` keeps the previous behaviour.
 */
const evaluateFinalAnswers = (
  survey: { id: string; questions?: unknown; computedFields?: unknown; automationRules?: unknown },
  answers: unknown,
  metadata?: unknown,
): FinalAnswersOutcome => {
  const mode = getAnswerValidationMode();
  const original = answers || [];
  if (mode === 'off') return { answers: original };

  const check = checkFinalSubmission(survey, answers, metadata);
  if (mode === 'monitor') {
    if (!check.ok || check.dropped.unknown + check.dropped.inactive + check.dropped.duplicate > 0) {
      console.warn('[answer-validation:monitor]', JSON.stringify({
        surveyId: survey.id,
        ok: check.ok,
        code: check.code,
        issues: check.issues.length,
        dropped: check.dropped,
      }));
    }
    return { answers: original };
  }

  return check.ok ? { answers: check.answers } : { rejection: check };
};

const sendAnswerRejection = (res: Response, check: ReturnType<typeof checkFinalSubmission>) => (
  res.status(check.status ?? 422).json({
    message: check.message,
    code: check.code,
    issues: check.issues,
  })
);

const duplicateMessage = (mode: 'device' | 'email') => (
  mode === 'email'
    ? 'A response from this email address has already been recorded for this survey.'
    : 'A response from this device has already been recorded for this survey. Clearing browser storage may reset this check; it does not prove a unique person.'
);

const countSubmittedResponses = (
  client: Pick<typeof prisma, 'surveyResponse'>,
  surveyId: string,
) => client.surveyResponse.count({
  where: {
    surveyId,
    status: 'submitted',
    deletedAt: null,
  },
});

/**
 * Serializes final submissions for surveys with a response cap.
 * The survey row stays locked until the submitted status is written, so two
 * simultaneous last-slot submissions cannot both pass the quota check.
 */
/**
 * Writes a final or partial response only while it is still open.
 * A second concurrent submit sees count 0 and must not send another success.
 */
const finalizeExistingResponse = async (
  client: Pick<typeof prisma, 'surveyResponse'>,
  responseId: string,
  data: Record<string, unknown>,
) => {
  const claimed = await client.surveyResponse.updateMany({
    where: {
      id: responseId,
      deletedAt: null,
      status: { notIn: ['submitted', 'terminated'] },
    },
    data: data as never,
  });

  if (claimed.count !== 1) {
    return null;
  }

  return client.surveyResponse.findUnique({ where: { id: responseId } });
};

const persistSubmittedResponse = async <T>(
  survey: { id: string; settings?: unknown },
  write: (client: Pick<typeof prisma, 'surveyResponse'>) => Promise<T>,
): Promise<{ denial: NonNullable<ReturnType<typeof getFormClosedState>> | NonNullable<ReturnType<typeof getResponseLimitState>> } | { saved: T }> => {
  if (getMaxSubmissions(survey) === null) {
    return { saved: await write(prisma) };
  }

  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM Survey WHERE id = ${survey.id} FOR UPDATE`;
    const fresh = await tx.survey.findUnique({ where: { id: survey.id } });
    if (!fresh) {
      throw new Error('Survey not found');
    }

    const closed = getFormClosedState(fresh);
    if (closed) {
      return { denial: closed };
    }

    const submittedCount = await countSubmittedResponses(tx, survey.id);
    const limit = getResponseLimitState(fresh, submittedCount);
    if (limit) {
      return { denial: limit };
    }

    return { saved: await write(tx) };
  });
};

const claimSubmissionRestriction = async (input: {
  survey: { id: string; settings?: unknown };
  responseId: string;
  email: string | null;
  deviceToken: string | null;
}): Promise<{ ok: true } | { ok: false; message: string }> => {
  const mode = getSubmissionRestriction(input.survey);
  if (mode === 'multiple') return { ok: true };

  const kind = mode;
  const keyHash = mode === 'email'
    ? (input.email ? hashEmailKey(input.email) : null)
    : (input.deviceToken ? hashDeviceToken(input.survey.id, input.deviceToken) : null);

  if (!keyHash) {
    return {
      ok: false,
      message: mode === 'email'
        ? 'An email address is required to submit this survey.'
        : 'This survey could not verify the device token. Refresh and try again.',
    };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const existing = await tx.surveyDuplicateKey.findUnique({
        where: {
          surveyId_kind_keyHash: {
            surveyId: input.survey.id,
            kind,
            keyHash,
          },
        },
      });
      if (existing && existing.responseId !== input.responseId) {
        throw Object.assign(new Error('duplicate'), { code: 'DUPLICATE_SUBMISSION' });
      }

      // Also catch responses recorded before this restriction was enabled.
      const prior = mode === 'email'
        ? await tx.surveyResponse.findFirst({
          where: {
            surveyId: input.survey.id,
            deletedAt: null,
            status: { in: ['submitted', 'terminated'] },
            participantEmail: input.email,
            id: { not: input.responseId },
          },
          select: { id: true },
        })
        : await tx.surveyResponse.findFirst({
          where: {
            surveyId: input.survey.id,
            deletedAt: null,
            status: { in: ['submitted', 'terminated'] },
            deviceTokenHash: keyHash,
            id: { not: input.responseId },
          },
          select: { id: true },
        });
      if (prior) {
        throw Object.assign(new Error('duplicate'), { code: 'DUPLICATE_SUBMISSION' });
      }

      if (!existing) {
        await tx.surveyDuplicateKey.create({
          data: {
            surveyId: input.survey.id,
            kind,
            keyHash,
            responseId: input.responseId,
          },
        });
      }
    });
    return { ok: true };
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === 'DUPLICATE_SUBMISSION' || code === 'P2002') {
      return { ok: false, message: duplicateMessage(mode) };
    }
    throw error;
  }
};

// Response Submission
export const submitResponse = async (req: Request, res: Response) => {
  const {
    surveyId,
    responseId,
    answers,
    metadata,
    participantEmail,
    respondentName,
    submissionMode,
  } = req.body;
  const respondentNameValue = readRespondentName({ respondentName, participantEmail }, metadata);
  const respondentEmailValue = readRespondentEmail({ respondentName, participantEmail }, metadata);
  const deviceTokenValue = readDeviceToken(metadata);
  const deviceTokenHash = typeof surveyId === 'string' && deviceTokenValue
    ? hashDeviceToken(surveyId, deviceTokenValue)
    : null;
  const participantId = req.user?.id;
  const effectiveResponseToken = getResponseSessionTokenFromRequest(req);

  if (typeof surveyId !== 'string' || surveyId.length === 0 || surveyId.length > 100) {
    return res.status(400).json({ message: 'A valid surveyId is required', code: 'INVALID_REQUEST' });
  }
  if (responseId !== undefined && responseId !== null && responseId !== ''
    && (typeof responseId !== 'string' || responseId.length > 100)) {
    return res.status(400).json({ message: 'responseId must be a string', code: 'INVALID_REQUEST' });
  }

  try {
    const survey = await prisma.survey.findUnique({
      where: { id: surveyId },
    });

    if (!survey) {
      return res.status(404).json({ message: 'Survey not found' });
    }

    if (!survey.isPublished) {
      return res.status(403).json({ message: 'Survey is not published' });
    }

    const isPartialSubmission = submissionMode === 'partial'
      && isPartialSubmissionCaptureEnabled(survey);
    const isTerminatedSubmission = submissionMode === 'terminated';

    // Termination is verified on the server: the answers must really match a termination rule,
    // and a survey that must terminate can never be stored as a normally submitted response.
    const matchedTermination = isPartialSubmission ? null : findServerTermination(survey, answers);

    if (isTerminatedSubmission && !matchedTermination) {
      return res.status(422).json({
        message: 'These answers do not end the survey.',
        code: 'NO_TERMINATION_RULE',
      });
    }

    const terminatedMetadata = matchedTermination
      ? {
        ...(isRecordLike(metadata) ? metadata : {}),
        termination: {
          questionId: matchedTermination.questionId,
          actionId: matchedTermination.actionId,
          pageIndex: matchedTermination.pageIndex,
          title: matchedTermination.title,
          message: matchedTermination.message,
          outcome: matchedTermination.outcome,
          terminatedAt: new Date().toISOString(),
        },
      }
      : null;

    if (!isPartialSubmission) {
      const accessDenial = await assertFormAcceptsResponses(survey, async () => (
        prisma.surveyResponse.count({
          where: {
            surveyId: survey.id,
            status: 'submitted',
            deletedAt: null,
          },
        })
      ));

      if (accessDenial) {
        return res.status(accessDenial.status).json({
          message: accessDenial.message,
          code: accessDenial.code,
          title: accessDenial.title,
          description: accessDenial.description,
        });
      }
    }

    if (!isPartialSubmission) {
      const identityError = validateRespondentIdentity(survey, respondentNameValue, respondentEmailValue);
      if (identityError) {
        return res.status(422).json({ message: identityError, code: 'VALIDATION_FAILED' });
      }
      if (getSubmissionRestriction(survey) === 'email' && !respondentEmailValue) {
        return res.status(422).json({
          message: 'Please enter your email address.',
          code: 'VALIDATION_FAILED',
        });
      }
    }

    const shouldCheckDuplicates = isDuplicateProtectionEnabled(survey)
      && !isTerminatedSubmission
      && (!isPartialSubmission || shouldPreventDuplicateOnPartialSave(survey));

    if (!responseId && isSurveyPasswordProtected(survey)) {
      const hasManagerAccess = await hasSurveyAccess(survey, participantId, ['owner', 'admin']);
      if (!hasValidPublicFormAccess(req, survey) && !hasManagerAccess) {
        return res.status(403).json({ message: 'Password required' });
      }
    }

    if (shouldCheckDuplicates) {
      const existingResponses = await prisma.surveyResponse.findMany({
        where: {
          surveyId,
          deletedAt: null,
        },
      });

      if (hasDuplicateSubmission({
        survey,
        currentResponseId: typeof responseId === 'string' ? responseId : undefined,
        answers,
        metadata,
        participantId,
        existingResponses,
      })) {
        return res.status(409).json({ message: 'Duplicate submission prevented' });
      }
    }

    if (responseId) {
      const existingResponse = await prisma.surveyResponse.findUnique({
        where: { id: responseId as string },
      });

      if (!existingResponse) {
        return res.status(404).json({ message: 'Response not found' });
      }

      if (existingResponse.surveyId !== surveyId) {
        return res.status(400).json({ message: 'Response does not belong to this survey' });
      }

      const hasTokenAccess = hasValidResponseSessionToken(
        effectiveResponseToken,
        responseId as string,
        surveyId as string
      );
      const hasParticipantAccess = Boolean(participantId && existingResponse.participantId === participantId);
      const hasManagerAccess = await hasSurveyAccess(survey, participantId, ['owner', 'admin']);

      if (!hasTokenAccess && !hasParticipantAccess && !hasManagerAccess) {
        return res.status(403).json({ message: 'Forbidden' });
      }

      if (existingResponse.status === 'terminated') {
        if (isTerminatedSubmission) {
          return res.status(200).json(existingResponse);
        }
        return res.status(403).json({
          message: 'This survey has ended for this response.',
          code: 'SURVEY_TERMINATED',
          outcome: (existingResponse.metadata as { termination?: { outcome?: string } } | null)?.termination?.outcome,
        });
      }

      if (existingResponse.status === 'submitted') {
        return res.status(400).json({ message: 'Response has already been submitted' });
      }

      if (matchedTermination && terminatedMetadata) {
        const restriction = await claimSubmissionRestriction({
          survey,
          responseId: responseId as string,
          email: respondentEmailValue,
          deviceToken: deviceTokenValue,
        });
        if (!restriction.ok) {
          return res.status(409).json({ message: restriction.message, code: 'DUPLICATE_SUBMISSION' });
        }
        const terminatedResponse = await finalizeExistingResponse(prisma, responseId as string, {
          answers: toInputJsonValue(answers || []),
          metadata: toInputJsonValue(preserveQuestionOrderMetadata(
            existingResponse.metadata,
            withComputedFieldMetadata(survey, answers, terminatedMetadata),
          )),
          participantEmail: respondentEmailValue,
          respondentName: respondentNameValue,
          deviceTokenHash,
          participantId: existingResponse.participantId ?? participantId,
          status: 'terminated',
          submittedAt: new Date(),
        });
        if (!terminatedResponse) {
          return res.status(400).json({ message: 'Response has already been submitted' });
        }

        if (isTerminatedSubmission) {
          return res.status(200).json(terminatedResponse);
        }
        // A final submit that should have been terminated is recorded as terminated, never as completed.
        return res.status(403).json({
          message: matchedTermination.message,
          code: 'SURVEY_TERMINATED',
          title: matchedTermination.title,
          outcome: matchedTermination.outcome,
        });
      }

      if (isPartialSubmission) {
        const updatedResponse = await finalizeExistingResponse(prisma, responseId as string, {
          answers: toInputJsonValue(sanitizePartialSubmissionAnswers(survey, answers)),
          metadata: toInputJsonValue(preserveQuestionOrderMetadata(existingResponse.metadata, metadata || {})),
          participantEmail: respondentEmailValue,
          respondentName: respondentNameValue,
          deviceTokenHash,
          participantId: existingResponse.participantId ?? participantId,
          status: 'partial',
        });
        if (!updatedResponse) {
          return res.status(400).json({ message: 'Response has already been submitted' });
        }

        return res.status(200).json(updatedResponse);
      }

      const finalOutcome = evaluateFinalAnswers(survey, answers, metadata);
      if (finalOutcome.rejection) {
        return sendAnswerRejection(res, finalOutcome.rejection);
      }

      const restriction = await claimSubmissionRestriction({
        survey,
        responseId: responseId as string,
        email: respondentEmailValue,
        deviceToken: deviceTokenValue,
      });
      if (!restriction.ok) {
        return res.status(409).json({ message: restriction.message, code: 'DUPLICATE_SUBMISSION' });
      }

      const persisted = await persistSubmittedResponse(survey, (client) => finalizeExistingResponse(client, responseId as string, {
        answers: toInputJsonValue(finalOutcome.answers),
        metadata: toInputJsonValue(preserveQuestionOrderMetadata(
          existingResponse.metadata,
          withComputedFieldMetadata(survey, finalOutcome.answers, metadata || {}),
        )),
        participantEmail: respondentEmailValue,
        respondentName: respondentNameValue,
        deviceTokenHash,
        participantId: existingResponse.participantId ?? participantId,
        status: 'submitted',
        submittedAt: new Date(),
      }));
      if ('denial' in persisted) {
        return res.status(persisted.denial.status).json({
          message: persisted.denial.message,
          code: persisted.denial.code,
          title: persisted.denial.title,
          description: persisted.denial.description,
        });
      }
      if (!persisted.saved) {
        return res.status(400).json({ message: 'Response has already been submitted' });
      }
      const updatedResponse = persisted.saved;

      void sendSurveyNotifications({
        survey,
        response: updatedResponse,
      }).catch((notificationError) => {
        logControllerError('survey.submitResponse.notifications', notificationError);
      });

      return res.status(201).json(updatedResponse);
    }

    if (isPartialSubmission) {
      const response = await prisma.surveyResponse.create({
        data: {
          surveyId,
          answers: toInputJsonValue(sanitizePartialSubmissionAnswers(survey, answers)),
          metadata: toInputJsonValue(metadata || {}),
          participantId,
          participantEmail: respondentEmailValue,
          respondentName: respondentNameValue,
          deviceTokenHash,
          status: 'partial',
        },
      });

      return res.status(200).json(response);
    }

    if (matchedTermination && terminatedMetadata) {
      const createdId = randomBytes(16).toString('hex');
      const restriction = await claimSubmissionRestriction({
        survey,
        responseId: createdId,
        email: respondentEmailValue,
        deviceToken: deviceTokenValue,
      });
      if (!restriction.ok) {
        return res.status(409).json({ message: restriction.message, code: 'DUPLICATE_SUBMISSION' });
      }
      const terminatedResponse = await prisma.surveyResponse.create({
        data: {
          id: createdId,
          surveyId,
          answers: toInputJsonValue(answers || []),
          metadata: toInputJsonValue(withComputedFieldMetadata(survey, answers, terminatedMetadata)),
          participantId,
          participantEmail: respondentEmailValue,
          respondentName: respondentNameValue,
          deviceTokenHash,
          status: 'terminated',
          submittedAt: new Date(),
        },
      });

      if (isTerminatedSubmission) {
        return res.status(200).json(terminatedResponse);
      }
      return res.status(403).json({
        message: matchedTermination.message,
        code: 'SURVEY_TERMINATED',
        title: matchedTermination.title,
        outcome: matchedTermination.outcome,
      });
    }

    const finalOutcome = evaluateFinalAnswers(survey, answers, metadata);
    if (finalOutcome.rejection) {
      return sendAnswerRejection(res, finalOutcome.rejection);
    }

    const createdId = randomBytes(16).toString('hex');
    const restriction = await claimSubmissionRestriction({
      survey,
      responseId: createdId,
      email: respondentEmailValue,
      deviceToken: deviceTokenValue,
    });
    if (!restriction.ok) {
      return res.status(409).json({ message: restriction.message, code: 'DUPLICATE_SUBMISSION' });
    }

    const persisted = await persistSubmittedResponse(survey, (client) => client.surveyResponse.create({
      data: {
        id: createdId,
        surveyId,
        answers: toInputJsonValue(finalOutcome.answers),
        metadata: toInputJsonValue(withComputedFieldMetadata(survey, finalOutcome.answers, metadata || {})),
        participantId,
        participantEmail: respondentEmailValue,
        respondentName: respondentNameValue,
        deviceTokenHash,
        status: 'submitted',
      },
    }));
    if ('denial' in persisted) {
      return res.status(persisted.denial.status).json({
        message: persisted.denial.message,
        code: persisted.denial.code,
        title: persisted.denial.title,
        description: persisted.denial.description,
      });
    }
    const response = persisted.saved;

    void sendSurveyNotifications({
      survey,
      response,
    }).catch((notificationError) => {
      logControllerError('survey.submitResponse.notifications', notificationError);
    });

    res.status(201).json(response);
  } catch (error) {
    logControllerError('survey.submitResponse', error);
    res.status(500).json({ message: 'Error submitting response' });
  }
};

// Analysis / Responses
export const getSurveyResponses = async (req: Request, res: Response) => {
  const { surveyId } = req.params;
  const userId = req.user?.id;

  try {
    const survey = await prisma.survey.findUnique({ where: { id: surveyId as string } });

    if (!survey) {
      return res.status(404).json({ message: 'Survey not found' });
    }

    const canAccessSurvey = await hasSurveyAccess(survey, userId);

    if (!canAccessSurvey) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const responses = await prisma.surveyResponse.findMany({
      where: {
        surveyId: surveyId as string,
        deletedAt: null,
        // Terminated respondents (ended by a termination rule) are opt-in so existing consumers
        // such as response counts keep seeing completed submissions only.
        status: req.query.includePartial === 'true' && req.query.includeTerminated === 'true'
          ? { in: ['submitted', 'terminated', 'partial'] }
          : req.query.includeTerminated === 'true'
            ? { in: ['submitted', 'terminated'] }
            : req.query.includePartial === 'true'
              ? { in: ['submitted', 'partial'] }
              : 'submitted',
      },
      orderBy: { submittedAt: 'desc' },
    });

    res.json(responses);
  } catch (error) {
    logControllerError('survey.getSurveyResponses', error);
    res.status(500).json({ message: 'Error fetching responses' });
  }
};

export const deleteResponses = async (req: Request, res: Response) => {
  const { surveyId } = req.params;
  const userId = req.user?.id;
  const parsed = responseDeletionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: getValidationMessage(parsed.error.issues) });
  }

  const { participantId, participantEmail, responseIds, softDelete } = parsed.data;

  try {
    const survey = await prisma.survey.findUnique({ where: { id: surveyId as string } });

    if (!survey) {
      return res.status(404).json({ message: 'Survey not found' });
    }

    const canManageResponses = await hasSurveyAccess(survey, userId, ['owner', 'admin']);

    if (!canManageResponses) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const where: Record<string, unknown> = {
      surveyId: surveyId as string,
      // Terminated (screened-out) and partial responses are respondent data too and must be erasable.
      status: { in: ['submitted', 'partial', 'terminated'] },
    };

    if (responseIds) {
      // Always scoped by the survey id above, so ids of another survey are simply not matched.
      where.id = { in: Array.from(new Set(responseIds)) };
    }

    if (participantId) {
      where.participantId = participantId;
    }

    if (participantEmail) {
      where.participantEmail = participantEmail;
    }

    if (softDelete) {
      const result = await prisma.surveyResponse.updateMany({
        where,
        data: { deletedAt: new Date() },
      });

      return res.json({ count: result.count });
    }

    const result = await prisma.surveyResponse.deleteMany({ where });
    res.json({ count: result.count });
  } catch (error) {
    logControllerError('survey.deleteResponses', error);
    res.status(500).json({ message: 'Error deleting responses' });
  }
};

// Folders
export const getFolders = async (req: Request, res: Response) => {
  const userId = req.user?.id;

  try {
    const folders = await prisma.folder.findMany({
      where: { userId },
      orderBy: { order: 'asc' },
    });

    res.json(folders);
  } catch (error) {
    logControllerError('survey.getFolders', error);
    res.status(500).json({ message: 'Error fetching folders' });
  }
};

export const createFolder = async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const parsed = folderCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: getValidationMessage(parsed.error.issues) });
  }

  const { name, order } = parsed.data;

  try {
    const folder = await prisma.folder.create({
      data: {
        name,
        order: order || 0,
        userId,
      },
    });

    res.status(201).json(folder);
  } catch (error) {
    logControllerError('survey.createFolder', error);
    res.status(500).json({ message: 'Error creating folder' });
  }
};

export const updateFolder = async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user?.id;
  const parsed = folderUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: getValidationMessage(parsed.error.issues) });
  }

  const { name, order } = parsed.data;

  try {
    const folder = await prisma.folder.findUnique({ where: { id: id as string } });

    if (!folder) {
      return res.status(404).json({ message: 'Folder not found' });
    }

    if (folder.userId !== userId) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const updated = await prisma.folder.update({
      where: { id: id as string },
      data: { name, order },
    });

    res.json(updated);
  } catch (error) {
    logControllerError('survey.updateFolder', error);
    res.status(500).json({ message: 'Error updating folder' });
  }
};

export const deleteFolder = async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user?.id;

  try {
    const folder = await prisma.folder.findUnique({ where: { id: id as string } });

    if (!folder) {
      return res.status(404).json({ message: 'Folder not found' });
    }

    if (folder.userId !== userId) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    await prisma.folder.delete({ where: { id: id as string } });
    res.json({ message: 'Folder deleted' });
  } catch (error) {
    logControllerError('survey.deleteFolder', error);
    res.status(500).json({ message: 'Error deleting folder' });
  }
};

// Recordings
export const getSurveyRecordings = async (req: Request, res: Response) => {
  const { surveyId } = req.params;
  const userId = req.user?.id;

  try {
    const survey = await prisma.survey.findUnique({ where: { id: surveyId as string } });

    if (!survey) {
      return res.status(404).json({ message: 'Survey not found' });
    }

    const canAccessSurvey = await hasSurveyAccess(survey, userId);

    if (!canAccessSurvey) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const recordings = await prisma.questionRecording.findMany({
      where: {
        response: {
          surveyId: surveyId as string,
          status: 'submitted',
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(recordings.map(mapRecordingForClient));
  } catch (error) {
    logControllerError('survey.getSurveyRecordings', error);
    res.status(500).json({ message: 'Error fetching recordings' });
  }
};

export const getRecordingFile = async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user?.id;

  try {
    const recording = await prisma.questionRecording.findUnique({
      where: { id: id as string },
      include: { response: { include: { survey: true } } },
    });

    if (!recording) {
      return res.status(404).json({ message: 'Recording not found' });
    }

    const canAccessRecording = await hasSurveyAccess(recording.response.survey, userId);

    if (!canAccessRecording) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const filePath = getRecordingAbsolutePath(recording.recordingUrl);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'Recording file not found' });
    }

    res.sendFile(filePath);
  } catch (error) {
    logControllerError('survey.getRecordingFile', error);
    res.status(500).json({ message: 'Error fetching recording file' });
  }
};

export const deleteRecording = async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user?.id;

  try {
    const recording = await prisma.questionRecording.findUnique({
      where: { id: id as string },
      include: { response: { include: { survey: true } } },
    });

    if (!recording) {
      return res.status(404).json({ message: 'Recording not found' });
    }

    const canDeleteRecording = await hasSurveyAccess(recording.response.survey, userId, ['owner', 'admin']);

    if (!canDeleteRecording) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    deleteRecordingFileIfExists(recording.recordingUrl);
    await prisma.questionRecording.delete({ where: { id: id as string } });

    res.json({ message: 'Recording deleted' });
  } catch (error) {
    logControllerError('survey.deleteRecording', error);
    res.status(500).json({ message: 'Error deleting recording' });
  }
};

export const uploadRecording = async (req: Request, res: Response) => {
  const {
    responseId,
    responseToken,
    sessionToken,
    questionId,
    recordingType,
    fileFormat,
    durationSeconds,
  } = req.body;
  const userId = req.user?.id;
  const file = req.file;
  const effectiveResponseToken = sessionToken || responseToken;

  if (!file) {
    return res.status(400).json({ message: 'No file uploaded' });
  }

  if (!responseId) {
    deleteRecordingFileIfExists(buildRecordingStoragePath(file.filename));
    return res.status(400).json({ message: 'Response ID is required' });
  }

  try {
    const responseData = await prisma.surveyResponse.findUnique({
      where: { id: responseId as string },
      include: { survey: true },
    });

    if (!responseData) {
      deleteRecordingFileIfExists(buildRecordingStoragePath(file.filename));
      return res.status(404).json({ message: 'Response not found' });
    }

    if (responseData.status !== 'draft') {
      deleteRecordingFileIfExists(buildRecordingStoragePath(file.filename));
      return res.status(400).json({ message: 'Response session is no longer accepting uploads' });
    }

    const hasTokenAccess = hasValidResponseSessionToken(
      effectiveResponseToken,
      responseId as string,
      responseData.surveyId
    );
    const hasParticipantAccess = Boolean(userId && responseData.participantId === userId);
    const hasManagerAccess = await hasSurveyAccess(responseData.survey, userId);

    if (!hasTokenAccess && !hasParticipantAccess && !hasManagerAccess) {
      deleteRecordingFileIfExists(buildRecordingStoragePath(file.filename));
      return res.status(403).json({ message: 'Forbidden' });
    }

    const recording = await prisma.questionRecording.create({
      data: {
        responseId,
        questionId: questionId || '',
        recordingUrl: buildRecordingStoragePath(file.filename),
        recordingType: recordingType || 'screen-webcam',
        fileFormat: fileFormat || 'webm',
        durationSeconds: Number.parseInt(durationSeconds, 10) || null,
        fileSizeBytes: file.size,
      },
    });

    res.status(201).json(mapRecordingForClient(recording));
  } catch (error) {
    deleteRecordingFileIfExists(buildRecordingStoragePath(file.filename));
    logControllerError('survey.uploadRecording', error);
    res.status(500).json({ message: 'Error saving recording metadata' });
  }
};
