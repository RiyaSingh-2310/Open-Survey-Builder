import { DbSurvey, DbSurveyResponse, Json } from '@/types/database';
import { Survey, SurveyResponse, Answer } from '@/types/survey';
import { Survey as OrganizationSurvey, convertToOrganizationSurvey } from '@/types/survey-organization';
import { normalizeQuestions } from '@/lib/question-normalization';

const isRecord = (value: unknown): value is Record<string, unknown> => (
  typeof value === 'object' && value !== null && !Array.isArray(value)
);

const getValue = <T>(value: Record<string, unknown>, ...keys: string[]) => {
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(value, key)) {
      return value[key] as T;
    }
  }

  return undefined;
};

/**
 * Convert a database survey to a frontend survey
 */
export function dbSurveyToSurvey(dbSurvey: DbSurvey): Survey {
  const surveyRecord = dbSurvey as unknown as Record<string, unknown>;
  const parsedQuestions = normalizeQuestions(dbSurvey.questions);

  return {
    id: dbSurvey.id,
    title: dbSurvey.name,
    description: dbSurvey.description || "",
    questions: parsedQuestions,
    isPublished: Boolean(getValue<boolean>(surveyRecord, 'isPublished', 'is_published')),
    // Match property names with the Survey type definition
    folderId: getValue<string | null>(surveyRecord, 'folderId', 'folder_id') || undefined,
    teamId: getValue<string | null>(surveyRecord, 'teamId', 'team_id') || undefined,
    teamName: isRecord(surveyRecord.team) ? (surveyRecord.team.name as string | undefined) : undefined,
    publicCode: getValue<string | null>(surveyRecord, 'publicCode', 'public_code') || undefined,
    order: getValue<number | null>(surveyRecord, 'order') || undefined,
    createdAt: getValue<string | null>(surveyRecord, 'createdAt', 'created_at') || new Date().toISOString(),
    updatedAt: getValue<string | null>(surveyRecord, 'updatedAt', 'updated_at') || undefined,
    // Welcome page fields - now including welcome_instructions and welcome_button_text
    welcomeTitle: getValue<string | null>(surveyRecord, 'welcomeTitle', 'welcome_title') || undefined,
    welcomeMessage: getValue<string | null>(surveyRecord, 'welcomeMessage', 'welcome_message') || undefined,
    welcomeInstructions: getValue<string | null>(surveyRecord, 'welcomeInstructions', 'welcome_instructions') || undefined,
    welcomeButtonText: getValue<string | null>(surveyRecord, 'welcomeButtonText', 'welcome_button_text') || undefined,
    // Thank you page fields - now including thank_you_button_text
    thankYouTitle: getValue<string | null>(surveyRecord, 'thankYouTitle', 'thank_you_title') || undefined,
    thankYouMessage: getValue<string | null>(surveyRecord, 'thankYouMessage', 'thank_you_message') || undefined,
    thankYouButtonText: getValue<string | null>(surveyRecord, 'thankYouButtonText', 'thank_you_button_text') || undefined,
    redirectUrl: getValue<string | null>(surveyRecord, 'redirectUrl', 'redirect_url') || undefined,
    // Survey-wide recording settings
    recordingEnabled: Boolean(getValue<boolean>(surveyRecord, 'recordingEnabled', 'recording_enabled')),
    recordingRequired: Boolean(getValue<boolean>(surveyRecord, 'recordingRequired', 'recording_required')),
    ...(isRecord(surveyRecord.settings) ? { settings: surveyRecord.settings as Survey['settings'] } : {}),
    ...(isRecord(surveyRecord.appearance) ? { appearance: surveyRecord.appearance as Survey['appearance'] } : {}),
    ...(isRecord(surveyRecord.branding) ? { branding: surveyRecord.branding as Survey['branding'] } : {}),
    ...(isRecord(surveyRecord.shareMeta) ? { shareMeta: surveyRecord.shareMeta as Survey['shareMeta'] } : {}),
    ...(isRecord(surveyRecord.seo) ? { seo: surveyRecord.seo as Survey['seo'] } : {}),
    ...(isRecord(surveyRecord.notifications) ? { notifications: surveyRecord.notifications as Survey['notifications'] } : {}),
    ...(isRecord(surveyRecord.retention) ? { retention: surveyRecord.retention as Survey['retention'] } : {}),
    ...(isRecord(surveyRecord.delivery) ? { delivery: surveyRecord.delivery as Survey['delivery'] } : {}),
    ...(Array.isArray(surveyRecord.hiddenFields) ? { hiddenFields: surveyRecord.hiddenFields as Survey['hiddenFields'] } : {}),
    ...(Array.isArray(surveyRecord.computedFields) ? { computedFields: surveyRecord.computedFields as Survey['computedFields'] } : {}),
    ...(Array.isArray(surveyRecord.automationRules) ? { automationRules: surveyRecord.automationRules as Survey['automationRules'] } : {}),
    ...(isRecord(surveyRecord.publicAccessState) ? { publicAccessState: surveyRecord.publicAccessState as Survey['publicAccessState'] } : {}),
  };
}

/**
 * Convert a frontend survey to a database survey
 */
export function surveyToDbSurvey(survey: Survey): Partial<DbSurvey> {
  return {
    id: survey.id,
    name: survey.title,
    description: survey.description,
    is_published: survey.isPublished,
    // Cast questions to Json as it's stored as JSON in the database
    questions: survey.questions as unknown as Json,
    folder_id: survey.folderId,
    team_id: survey.teamId,
    public_code: survey.publicCode,
    order: survey.order,
    // Welcome page fields - now including all fields
    welcome_title: survey.welcomeTitle,
    welcome_message: survey.welcomeMessage,
    welcome_instructions: survey.welcomeInstructions,
    welcome_button_text: survey.welcomeButtonText,
    // Thank you page fields - now including thank_you_button_text
    thank_you_title: survey.thankYouTitle,
    thank_you_message: survey.thankYouMessage,
    thank_you_button_text: survey.thankYouButtonText,
    redirect_url: survey.redirectUrl,
    // Survey-wide recording settings
    recording_enabled: survey.recordingEnabled,
    recording_required: survey.recordingRequired
  };
}

/**
 * Convert a database survey response to a frontend survey response
 */
export function dbSurveyResponseToSurveyResponse(dbResponse: DbSurveyResponse): SurveyResponse {
  const responseRecord = dbResponse as unknown as Record<string, unknown>;

  return {
    id: dbResponse.id,
    surveyId: getValue<string | null>(responseRecord, 'surveyId', 'survey_id') || "",
    answers: Array.isArray(dbResponse.answers) ? (dbResponse.answers as unknown as Array<{ questionId: string; value: Answer['value'] }>).map((a) => ({
      questionId: a.questionId,
      value: a.value
    })) : [],
    submittedAt: getValue<string | null>(responseRecord, 'submittedAt', 'submitted_at') || "",
    participantId: getValue<string | null>(responseRecord, 'participantId', 'participant_id') || undefined,
    participantEmail: getValue<string | null>(responseRecord, 'participantEmail', 'participant_email') || null,
    respondentName: getValue<string | null>(responseRecord, 'respondentName', 'respondent_name')
      || (isRecord(dbResponse.metadata) && typeof (dbResponse.metadata as Record<string, unknown>).respondentName === 'string'
        ? (dbResponse.metadata as Record<string, unknown>).respondentName as string
        : null),
    metadata: (dbResponse.metadata as Record<string, unknown> | null) || undefined,
    status: normalizeResponseStatus(dbResponse.status),
  };
}

const normalizeResponseStatus = (status: unknown): SurveyResponse['status'] => {
  return status === 'draft' || status === 'partial' || status === 'submitted' || status === 'terminated'
    ? status
    : undefined;
};

/**
 * Convert a frontend survey response to a database survey response
 */
export function surveyResponseToDbSurveyResponse(response: SurveyResponse): Partial<DbSurveyResponse> {
  return {
    id: response.id,
    survey_id: response.surveyId,
    // Cast answers to Json as it's stored as JSON in the database
    answers: response.answers as unknown as Json,
    submitted_at: response.submittedAt
  };
}

/**
 * Convert a database survey to an organization survey format (simplified)
 */
export function dbSurveyToOrganizationSurvey(dbSurvey: DbSurvey): OrganizationSurvey {
  const surveyRecord = dbSurvey as unknown as Record<string, unknown>;

  return {
    id: dbSurvey.id,
    name: dbSurvey.name,
    createdAt: getValue<string | null>(surveyRecord, 'createdAt', 'created_at') || new Date().toISOString(),
    folderId: getValue<string | null>(surveyRecord, 'folderId', 'folder_id'),
    isPublished: Boolean(getValue<boolean>(surveyRecord, 'isPublished', 'is_published')),
    teamId: getValue<string | null>(surveyRecord, 'teamId', 'team_id'),
    teamName: isRecord(surveyRecord.team) ? (surveyRecord.team.name as string | undefined) : undefined,
  };
}

/**
 * Convert a frontend survey to an organization survey format (simplified)
 */
export function surveyToOrganizationSurvey(survey: Survey): OrganizationSurvey {
  return convertToOrganizationSurvey(survey);
}
