import { debugLog } from '@/lib/logger';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuerySurveyByPublicCode } from '@/hooks/survey/useQuerySurveyByPublicCode';
import { QuestionItem } from '@/features/survey-response/components/QuestionItem';
import { useSurveyResponseLogic } from '@/hooks/survey/useSurveyResponseLogic';
import { useSubmitResponse } from '@/hooks/survey/useSubmitResponse';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/sonner';
import { Loader } from 'lucide-react';
import { Answer, AnswerValue } from '@/types/survey';
import { getFirstValidationError } from '@/lib/answer-values';
import { PublicSurveyLayout } from '@/features/survey-editor/components/PublicSurveyLayout';
import { WelcomePage } from '../../survey-editor/components/WelcomePage';
import { RecordingPermissionDialog } from '../../survey-editor/components/RecordingPermissionDialog';
import { RecordingWidget } from '../../survey-editor/components/RecordingWidget';
import { useRecordingPermissions } from '../../survey-editor/hooks/useRecordingPermissions';
import { useRecordingUpload } from '@/hooks/survey/useRecordingUpload';
import { PasswordGate } from '@/features/survey-response/components/PasswordGate';
import {
  setStoredPublicFormAccessToken,
  unlockPublicForm,
} from '@/features/survey-response/lib/public-form-access';
import {
  getEffectiveCompletionRedirect,
  getPublicAccessClosedContent,
} from '@/features/survey-response/lib/form-settings';
import {
  getOrCreateInsightsSessionId,
  trackSurveyInsight,
} from '@/features/survey-response/lib/insights-client';
import { isContentBlock, getNormalizedBlockType } from '@/features/survey-editor/lib/editor-blocks';
import { buildQuestionSerialMap } from '@/lib/question-serial';
import {
  buildHiddenFieldMetadata,
  isSystemFieldBlock,
  resolveHiddenFieldBlockValues,
  resolveHiddenFieldValues,
} from '@/features/survey-response/lib/hidden-fields';
import {
  buildComputedFieldMetadata,
  resolveCalculatedFieldValues,
} from '@/features/survey-response/lib/calculated-fields';
import { evaluateAutomationRules } from '@/features/survey-response/lib/automation-rules';
import { getProgressState } from '@/features/survey-response/lib/public-survey-theme';
import { applyLogicRequirements, applyQuestionEnabledState, isCompletionDisabledForAnswers } from '@/features/survey-response/lib/question-visibility';
import {
  computeNavigationPath,
  computeQuestionPath,
  getActiveQuestions,
  getPathAnswers,
  getPreviousQuestion,
  getQuestionProgress,
  getSubmittableAnswers,
  resolveNextQuestion,
  DEFAULT_TERMINATION_MESSAGE,
  DEFAULT_TERMINATION_TITLE,
  type TerminationInfo,
} from '@/features/survey-response/lib/survey-flow';
import { RespondentIdentityStep } from '@/features/survey-response/components/RespondentIdentityStep';
import {
  getRespondentIdentityConfig,
  resolveRestoredFlowState,
  validateRespondentEmail,
  validateRespondentName,
} from '@/features/survey-response/lib/respondent-identity';
import { getOrCreateDeviceToken } from '@/features/survey-response/lib/device-token';
import { getSafeHttpUrl } from '@/lib/safe-url';
import { validateRequiredAnswer } from '@/lib/answer-values';
import { applyRandomization, usesRandomization } from '@/features/survey-response/lib/randomization';
import { SurveyResultPage } from '@/features/survey-response/components/SurveyResultPage';
import {
  getResultCopy,
  pickOutcomeText,
  resolveResultLocale,
  type ResultOutcome,
} from '@/features/survey-response/lib/result-copy';
import {
  clearStoredResult,
  getStoredResult,
  setStoredResult,
  type StoredResult,
} from '@/features/survey-response/lib/result-storage';
import { clearStoredResponseDraft } from '@/features/survey-response/lib/response-draft-storage';
import { getNpsCategory, parseNpsScore } from '@/lib/nps';
import { PublicSurveyProgressBar } from '@/features/survey-response/components/PublicSurveyProgressBar';

interface PublicSurveyProps {
  isPreviewMode?: boolean;
}

// Define enum for survey flow states
type SurveyFlowState = 'welcome' | 'permissions' | 'identityName' | 'identityEmail' | 'questions' | 'thankYou' | 'terminated';

const PublicSurvey = ({ isPreviewMode = false }: PublicSurveyProps) => {
  const { code: publicCode } = useParams<{ code: string }>();
  const {
    data: survey,
    isLoading,
    error,
    refetch,
  } = useQuerySurveyByPublicCode(publicCode || '', isPreviewMode);
  // The end screen the respondent reached (completed, screened out, over quota, quality, closed).
  const [result, setResult] = useState<StoredResult | null>(() => (
    isPreviewMode ? null : getStoredResult(publicCode)
  ));
  // No response session is opened once the respondent already reached an end screen, or while the form is
  // closed / locked: refreshing a result page must not create another (empty) response.
  const sessionSurveyId = (
    result
    || (!isPreviewMode && (getPublicAccessClosedContent(survey) || survey?.publicAccessState?.passwordRequired))
  ) ? undefined : survey?.id;
  const { 
    answers, 
    handleAnswerChange, 
    isSubmitting,
    responseId,
    sessionToken,
    isStartingSession,
    sessionError,
    restoredDraft,
    updateStoredDraft,
    markSubmitted,
    questionOrder,
  } = useSurveyResponseLogic(
    sessionSurveyId,
    publicCode || survey?.id,
    publicCode,
    survey?.questions || [],
  );
  const { submitResponse } = useSubmitResponse();
  const { permissions } = useRecordingPermissions();
  const { uploadRecording, isUploading, uploadError } = useRecordingUpload();
  
  // Track the current state of the survey flow
  const [flowState, setFlowState] = useState<SurveyFlowState>('welcome');
  const [recordingDeclined, setRecordingDeclined] = useState(false);
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [pageIndex, setPageIndex] = useState(0);
  const [currentQuestionId, setCurrentQuestionId] = useState<string | null>(null);
  const [respondentName, setRespondentName] = useState('');
  const [respondentEmail, setRespondentEmail] = useState('');
  const [identityError, setIdentityError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [skippedQuestionIds, setSkippedQuestionIds] = useState<string[]>([]);
  const restoredRef = useRef(false);
  const formStartSentRef = useRef(false);
  // Blocks a second final submit before React re-renders the disabled Submit button.
  const finalSubmitLockRef = useRef(false);
  // Preview has no response session; use a per-load seed so randomization can still be previewed.
  const previewSeedRef = useRef(`preview-${Math.random().toString(36).slice(2)}`);

  debugLog('PublicSurvey survey data:', survey);

  // Respondents should see the survey's own title in the browser tab, not the builder's.
  const surveyTabTitle = (survey?.seo?.title?.trim() || survey?.title?.trim() || '');
  useEffect(() => {
    if (!surveyTabTitle || isPreviewMode) return undefined;
    const previous = document.title;
    document.title = surveyTabTitle;
    return () => {
      document.title = previous;
    };
  }, [surveyTabTitle, isPreviewMode]);

  // Check if recording is enabled and required
  const recordingEnabled = survey?.recordingEnabled || false;
  const recordingRequired = survey?.recordingRequired || false;
  const passwordRequired = Boolean(survey?.publicAccessState?.passwordRequired);
  const closedContent = getPublicAccessClosedContent(survey);

  // Locale of the built-in result texts: ?lang=xx (handy for reviewing a translation) > survey setting > English.
  const resultLocale = resolveResultLocale(
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('lang') : null,
    survey?.settings?.locale,
  );

  const showResult = (next: StoredResult) => {
    const withReference: StoredResult = {
      ...next,
      referenceId: next.referenceId ?? (responseId ? responseId.slice(0, 8).toUpperCase() : undefined),
    };
    setResult(withReference);
    setFlowState(next.outcome === 'completed' ? 'thankYou' : 'terminated');
    if (!isPreviewMode) {
      setStoredResult(publicCode, withReference);
    }
    window.scrollTo?.({ top: 0 });
  };

  /** Maps a rejected submit / session request to the matching result page. Returns true when handled. */
  const showResultForError = (error: unknown): boolean => {
    const details = error as {
      code?: string;
      title?: string;
      description?: string;
      message?: string;
      outcome?: string;
    } | null;
    switch (details?.code) {
      case 'RESPONSE_LIMIT_REACHED':
        showResult({ outcome: 'over_quota' });
        return true;
      case 'DUPLICATE_SUBMISSION':
        toast.error('Already submitted', {
          description: details.message || 'A response from this device or email has already been recorded.',
        });
        return true;
      case 'FORM_CLOSED':
        showResult({ outcome: 'closed', title: details.title, message: details.description });
        return true;
      case 'SURVEY_TERMINATED':
        showResult({
          outcome: details.outcome === 'over_quota' || details.outcome === 'quality' ? details.outcome : 'terminated',
          title: details.title,
          message: details.message,
        });
        return true;
      default:
        return false;
    }
  };

  const identityConfig = getRespondentIdentityConfig(survey?.settings);

  const continueAfterWelcome = () => {
    if (recordingEnabled && !permissions) {
      setFlowState('permissions');
      return;
    }
    if (identityConfig.enabled) {
      setFlowState('identityName');
      return;
    }
    setFlowState('questions');
  };

  const handleStartSurvey = () => {
    continueAfterWelcome();
  };

  const handlePermissionGranted = (grantedPermissions: { audio: boolean; video: boolean }) => {
    debugLog('Recording permissions granted:', grantedPermissions);
    if (identityConfig.enabled) {
      setFlowState('identityName');
    } else {
      setFlowState('questions');
    }
  };

  const handlePermissionDeclined = () => {
    debugLog('Recording permissions declined');
    setRecordingDeclined(true);
    
    if (recordingRequired) {
      // If recording is required and user declines, end on a result page that explains why.
      showResult({
        outcome: 'terminated',
        title: 'Recording required',
        message: 'This survey requires recording permissions to participate. Thank you for your understanding.',
      });
    } else if (identityConfig.enabled) {
      setFlowState('identityName');
    } else {
      setFlowState('questions');
    }
  };

  const handleRecordingComplete = async (blob: Blob, duration: number) => {
    if (!responseId) {
      console.error('No response ID available for recording upload');
      return;
    }

    debugLog('Survey recording completed, uploading...', { duration, size: blob.size });
    const recordingUrl = await uploadRecording(blob, responseId, sessionToken || undefined);
    
    if (recordingUrl) {
      debugLog('Survey recording uploaded successfully:', recordingUrl);
    }
  };

  useEffect(() => {
    // Only count a view of a survey that actually exists (an unknown link would just produce a 404 per page view).
    if (!publicCode || isPreviewMode || passwordRequired || closedContent || !survey) {
      return;
    }

    const sessionId = getOrCreateInsightsSessionId(publicCode);
    void trackSurveyInsight(publicCode, {
      sessionId,
      eventType: 'form_view',
    });
  }, [closedContent, isPreviewMode, passwordRequired, publicCode, survey]);

  useEffect(() => {
    if (!publicCode || isPreviewMode || flowState !== 'questions' || formStartSentRef.current) {
      return;
    }

    // One form_start per page view; moving between pages is tracked by question_reached.
    formStartSentRef.current = true;
    const sessionId = getOrCreateInsightsSessionId(publicCode);
    void trackSurveyInsight(publicCode, {
      sessionId,
      eventType: 'form_start',
      pageIndex,
    });
  }, [flowState, isPreviewMode, pageIndex, publicCode]);

  const submitCompletedSurvey = async (
    nextAnswers: Record<string, AnswerValue> = answers,
    nextSkippedIds: string[] = skippedQuestionIds,
  ) => {
    if (!survey) return;

    if (completionDisabled) {
      toast.error('This survey cannot be submitted', {
        description: 'Based on your answers, you are not able to complete this survey.',
      });
      return;
    }

    const visibleQuestions = applyQuestionEnabledState(
      getActiveQuestions(flowQuestions, {
        ...navigation,
        questionPath,
      }).filter((question) => !nextSkippedIds.includes(question.id) || question.isRequired),
      flowQuestions,
      nextAnswers,
    );
    const validationError = getFirstValidationError(applyLogicRequirements(visibleQuestions, flowQuestions, nextAnswers), nextAnswers);
    if (validationError) {
      setCurrentQuestionId(validationError.questionId);
      setFieldError(validationError.message);
      return;
    }

    if (isPreviewMode) {
      showResult({ outcome: 'completed' });
      toast("Preview Submission", {
        description: "This is a preview. Your response has not been recorded.",
      });
      return;
    }

    const submittableAnswers = getSubmittableAnswers(flowQuestions, nextAnswers, {
      ...navigation,
      questionPath,
      enabled: questionNavigation.enabled,
    });
    nextSkippedIds.forEach((questionId) => {
      delete submittableAnswers[questionId];
    });
    if (finalSubmitLockRef.current) {
      return;
    }
    finalSubmitLockRef.current = true;

    const formattedAnswers: Answer[] = Object.entries(submittableAnswers).map(([questionId, value]) => ({
      questionId,
      value
    }));

    const npsMetadata = allQuestions.reduce<Record<string, { score: number; category: string }>>((acc, question) => {
      if (question.type !== 'nps') return acc;
      const score = parseNpsScore(submittableAnswers[question.id]);
      if (score !== null) {
        acc[question.id] = { score, category: getNpsCategory(score) };
      }
      return acc;
    }, {});

    try {
      await submitResponse({
        surveyId: survey.id,
        answers: formattedAnswers,
        responseId: responseId || undefined,
        sessionToken: sessionToken || undefined,
        publicCode,
        participantEmail: respondentEmail.trim() || undefined,
        metadata: {
          submitTime: new Date().toISOString(),
          userAgent: navigator.userAgent,
          respondentName: respondentName.trim() || undefined,
          respondentEmail: respondentEmail.trim() || undefined,
          deviceToken: getOrCreateDeviceToken(),
          skippedQuestionIds: nextSkippedIds,
          ...(Object.keys(npsMetadata).length > 0 ? { nps: npsMetadata } : {}),
          ...(usesRandomization(allQuestions, survey.settings) && randomizationSeed ? { randomization: { seed: randomizationSeed } } : {}),
          ...(questionOrder?.length ? { questionOrder } : {}),
          ...buildHiddenFieldMetadata(
            resolveHiddenFieldBlockValues(survey.questions || [], new URLSearchParams(window.location.search)),
          ),
          ...buildComputedFieldMetadata(calculatedFieldValues),
        },
      });
    } catch (error) {
      finalSubmitLockRef.current = false;
      throw error;
    }

    // The response is final: drop the local draft so a reload does not resume a submitted response.
    markSubmitted();

    if (publicCode) {
      void trackSurveyInsight(publicCode, {
        sessionId: getOrCreateInsightsSessionId(publicCode),
        eventType: 'form_submit',
      });
    }

    showResult({ outcome: 'completed' });

    toast("Response submitted", {
      description: "Thank you for completing the survey",
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      if (!survey) return;

      if (!isLastPage) {
        await handleNext();
        return;
      }

      if (nextStep.type === 'terminate') {
        await handleNext();
        return;
      }

      if (!validateCurrentQuestion()) {
        return;
      }

      await submitCompletedSurvey();
    } catch (error) {
      console.error("Error submitting response:", error);
      if (showResultForError(error)) {
        return;
      }
      toast("Submission failed", {
        description: error instanceof Error ? error.message : "There was an error submitting your response",
      });
    }
  };

  const handleUnlock = async () => {
    if (!publicCode) {
      return;
    }

    try {
      setIsUnlocking(true);
      setPasswordError('');
      const result = await unlockPublicForm(publicCode, password);
      setStoredPublicFormAccessToken(publicCode, result.accessToken);
      setPassword('');
      await refetch();
    } catch (unlockError) {
      console.error('Failed to unlock public form:', unlockError);
      setPasswordError(unlockError instanceof Error ? unlockError.message : 'Unable to unlock the form');
    } finally {
      setIsUnlocking(false);
    }
  };

  // Always show a welcome screen so the respondent journey starts with Welcome → Name → Email.
  const hasWelcomeContent = Boolean(survey);

  const allQuestions = useMemo(() => survey?.questions || [], [survey?.questions]);

  // Seeded, per-respondent randomization of option / question order.
  // Navigation walks this display order so a respondent sees the same shuffled sequence after refresh.
  const randomizationSeed = responseId || (isPreviewMode || sessionError ? previewSeedRef.current : null);
  const randomizationPending = usesRandomization(allQuestions, survey?.settings) && !randomizationSeed;
  const displayQuestions = useMemo(
    () => applyRandomization(allQuestions, randomizationSeed, survey?.settings, questionOrder),
    [allQuestions, questionOrder, randomizationSeed, survey?.settings],
  );

  const hiddenFieldValues = useMemo(() => {
    if (typeof window === 'undefined') return {};
    const params = new URLSearchParams(window.location.search);
    return {
      ...resolveHiddenFieldValues(survey?.hiddenFields, params),
      ...resolveHiddenFieldBlockValues(allQuestions, params),
    };
  }, [allQuestions, survey?.hiddenFields]);

  const calculatedFieldValues = useMemo(
    () => resolveCalculatedFieldValues({
      questions: displayQuestions,
      answers,
      computedFields: survey?.computedFields,
      automationRules: survey?.automationRules,
      hiddenFields: hiddenFieldValues,
    }),
    [answers, displayQuestions, hiddenFieldValues, survey?.automationRules, survey?.computedFields],
  );

  const automationState = useMemo(
    () => evaluateAutomationRules(survey?.automationRules ?? [], {
      answers,
      questions: displayQuestions,
      hiddenFields: hiddenFieldValues,
      computedFields: calculatedFieldValues,
    }),
    [answers, calculatedFieldValues, displayQuestions, hiddenFieldValues, survey?.automationRules],
  );

  const flowQuestions = useMemo(
    () => displayQuestions.map((question) => {
      const visible = automationState.questionVisibility[question.id];
      const required = automationState.questionRequired[question.id];
      if (visible === undefined && required === undefined) return question;
      return {
        ...question,
        ...(visible === undefined ? {} : { isVisible: visible }),
        ...(required ? { isRequired: true } : {}),
      };
    }),
    [automationState.questionRequired, automationState.questionVisibility, displayQuestions],
  );

  // Structural pages, per-answer navigation path, termination and visibility (shared engine).
  const navigation = useMemo(
    () => computeNavigationPath(flowQuestions, answers),
    [flowQuestions, answers],
  );
  const questionNavigation = useMemo(
    () => computeQuestionPath(flowQuestions, answers),
    [flowQuestions, answers],
  );
  const { visibility } = navigation;
  const questionPath = questionNavigation.path;
  const activeQuestionId = currentQuestionId && questionPath.includes(currentQuestionId)
    ? currentQuestionId
    : (questionPath[0] ?? null);

  const isRenderableQuestion = (question: (typeof allQuestions)[number]) => (
    !isSystemFieldBlock(question)
    && !(isContentBlock(question) && getNormalizedBlockType(question) === 'pageBreak')
    && visibility.get(question.id) !== false
  );

  const currentPageQuestions = useMemo(() => {
    if (!activeQuestionId) return [];
    const byId = new Map(flowQuestions.map((question) => [question.id, question]));
    const accompanying = questionNavigation.accompanying.get(activeQuestionId) || [];
    return [...accompanying, activeQuestionId]
      .map((id) => byId.get(id))
      .filter((question): question is (typeof allQuestions)[number] => Boolean(question))
      .filter((question) => (
        !isSystemFieldBlock(question)
        && visibility.get(question.id) !== false
      ));
  }, [activeQuestionId, flowQuestions, questionNavigation.accompanying, visibility]);

  // "Reached by N respondents" in the analytics needs a question id per event, so report every
  // block the respondent is actually shown (once per session), including blocks revealed by logic.
  const reachedQuestionIdsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!publicCode || isPreviewMode || flowState !== 'questions') {
      return;
    }

    const sessionId = getOrCreateInsightsSessionId(publicCode);
    for (const question of currentPageQuestions) {
      if (reachedQuestionIdsRef.current.has(question.id)) {
        continue;
      }
      reachedQuestionIdsRef.current.add(question.id);
      void trackSurveyInsight(publicCode, {
        sessionId,
        eventType: 'question_reached',
        questionId: question.id,
        pageIndex: navigation.pages.findIndex((page) => page.questionIds.includes(question.id)),
      });
    }
  }, [activeQuestionId, currentPageQuestions, flowState, isPreviewMode, navigation.pages, publicCode]);

  // Answers that count for rules: visible questions on pages the respondent has been through.
  const pathAnswers = useMemo(
    () => getPathAnswers(flowQuestions, answers, navigation),
    [flowQuestions, answers, navigation],
  );

  const nextStep = useMemo(
    () => (activeQuestionId
      ? resolveNextQuestion(flowQuestions, answers, activeQuestionId)
      : { type: 'end' as const }),
    [activeQuestionId, flowQuestions, answers],
  );
  const isLastPage = nextStep.type === 'end' || nextStep.type === 'terminate';
  const currentQuestion = currentPageQuestions.find((question) => question.id === activeQuestionId) ?? null;
  const canSkipCurrent = Boolean(currentQuestion && !currentQuestion.isRequired);

  const questionSerialMap = useMemo(() => {
    const byId = new Map(flowQuestions.map((question) => [question.id, question]));
    const ordered = questionPath
      .map((id) => byId.get(id))
      .filter((question): question is (typeof allQuestions)[number] => Boolean(question))
      .filter(isRenderableQuestion);
    return buildQuestionSerialMap(ordered);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flowQuestions, questionPath, visibility]);

  const pathProgress = getQuestionProgress(questionPath, activeQuestionId || '');
  const startsWithSectionTitle = useMemo(() => {
    const first = currentPageQuestions.find((question) => question.isVisible !== false);
    return Boolean(first && first.type === 'content'
      && ['title', 'heading', 'heading1', 'heading2', 'heading3'].includes(first.contentKind ?? ''));
  }, [currentPageQuestions]);

  const progressState = useMemo(
    () => getProgressState(survey?.appearance, {
      currentPage: pathProgress.currentStep,
      totalPages: pathProgress.totalSteps,
      unit: 'question',
    }),
    [pathProgress.currentStep, pathProgress.totalSteps, survey?.appearance],
  );

  // `disable_completion` logic actions (e.g. consent = No) block final submission.
  const completionDisabled = useMemo(
    () => isCompletionDisabledForAnswers(flowQuestions, pathAnswers) || automationState.completionDisabled,
    [automationState.completionDisabled, flowQuestions, pathAnswers],
  );

  // `?fresh=1` (review/testing aid) forgets this browser's saved progress and result, then starts over.
  useEffect(() => {
    if (!publicCode || isPreviewMode || typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (url.searchParams.get('fresh') !== '1') return;
    clearStoredResult(publicCode);
    clearStoredResponseDraft(publicCode);
    url.searchParams.delete('fresh');
    window.location.replace(url.toString());
  }, [isPreviewMode, publicCode]);

  // Restore the respondent's place after a refresh: a reached result page, or the exact page + answers.
  // The Welcome page is skipped for someone who is already part-way through.
  useEffect(() => {
    if (!survey || restoredRef.current || isPreviewMode) {
      return;
    }

    const storedResult = getStoredResult(publicCode);
    if (storedResult) {
      restoredRef.current = true;
      setResult(storedResult);
      setFlowState(storedResult.outcome === 'completed' ? 'thankYou' : 'terminated');
      return;
    }

    if (!restoredDraft) {
      return;
    }
    restoredRef.current = true;
    if (restoredDraft.status === 'terminated' && restoredDraft.termination) {
      showResult({
        outcome: restoredDraft.termination.outcome ?? 'terminated',
        title: restoredDraft.termination.title,
        message: restoredDraft.termination.message,
      });
      return;
    }

    if (typeof restoredDraft.pageIndex === 'number') {
      setPageIndex(restoredDraft.pageIndex);
    }
    if (restoredDraft.currentQuestionId) {
      setCurrentQuestionId(restoredDraft.currentQuestionId);
    }
    if (restoredDraft.respondentName) setRespondentName(restoredDraft.respondentName);
    if (restoredDraft.respondentEmail) setRespondentEmail(restoredDraft.respondentEmail);
    if (Array.isArray(restoredDraft.skippedQuestionIds)) {
      setSkippedQuestionIds(restoredDraft.skippedQuestionIds);
    }
    if (!(recordingEnabled && !permissions)) {
      setFlowState(resolveRestoredFlowState({
        identityConfig,
        flowState: restoredDraft.flowState,
        respondentName: restoredDraft.respondentName,
        respondentEmail: restoredDraft.respondentEmail,
        currentQuestionId: restoredDraft.currentQuestionId,
        pageIndex: restoredDraft.pageIndex,
        answers: restoredDraft.answers,
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPreviewMode, restoredDraft, survey]);

  // Remember the current page. Skipped until the restore above has run so it cannot overwrite the saved page with 0.
  useEffect(() => {
    if (
      (flowState === 'questions' || flowState === 'identityName' || flowState === 'identityEmail')
      && !isPreviewMode
      && responseId
      && (restoredRef.current || !restoredDraft)
    ) {
      updateStoredDraft({
        pageIndex,
        flowState,
        currentQuestionId: flowState === 'questions' ? (activeQuestionId || undefined) : undefined,
        respondentName,
        respondentEmail,
        skippedQuestionIds,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeQuestionId, flowState, pageIndex, respondentEmail, respondentName, responseId, skippedQuestionIds]);

  const goToTermination = async (info: Pick<TerminationInfo, 'title' | 'message' | 'outcome' | 'questionId' | 'actionId' | 'pageIndex'>) => {
    if (!survey) return;

    if (!isPreviewMode) {
      const submittableAnswers = getSubmittableAnswers(flowQuestions, answers, {
        ...navigation,
        enabled: questionNavigation.enabled,
      });
      const formattedAnswers: Answer[] = Object.entries(submittableAnswers).map(([questionId, value]) => ({
        questionId,
        value,
      }));

      await submitResponse({
        surveyId: survey.id,
        answers: formattedAnswers,
        responseId: responseId || undefined,
        sessionToken: sessionToken || undefined,
        publicCode,
        participantEmail: respondentEmail.trim() || undefined,
        submissionMode: 'terminated',
        metadata: {
          submitTime: new Date().toISOString(),
          userAgent: navigator.userAgent,
          respondentName: respondentName.trim() || undefined,
          respondentEmail: respondentEmail.trim() || undefined,
          deviceToken: getOrCreateDeviceToken(),
          skippedQuestionIds,
          termination: {
            questionId: info.questionId,
            actionId: info.actionId,
            pageIndex: info.pageIndex,
            title: info.title,
            message: info.message,
            outcome: info.outcome,
            terminatedAt: new Date().toISOString(),
          },
          ...(usesRandomization(allQuestions, survey.settings) && randomizationSeed ? { randomization: { seed: randomizationSeed } } : {}),
          ...(questionOrder?.length ? { questionOrder } : {}),
          ...buildHiddenFieldMetadata(
            resolveHiddenFieldBlockValues(allQuestions, new URLSearchParams(window.location.search)),
          ),
          ...buildComputedFieldMetadata(calculatedFieldValues),
        },
      });

      if (publicCode) {
        void trackSurveyInsight(publicCode, {
          sessionId: getOrCreateInsightsSessionId(publicCode),
          eventType: 'form_terminate',
          pageIndex: info.pageIndex,
        });
      }

      updateStoredDraft({
        status: 'terminated',
        termination: { title: info.title, message: info.message, questionId: info.questionId, outcome: info.outcome },
        answers: submittableAnswers,
      });
    }

    const terminationRedirect = getSafeHttpUrl(survey.settings?.completion?.terminationRedirectUrl);
    if (terminationRedirect && !isPreviewMode) {
      window.location.assign(terminationRedirect);
      return;
    }

    showResult({
      outcome: info.outcome,
      title: info.title || survey.settings?.completion?.terminationTitle,
      message: info.message || survey.settings?.completion?.terminationMessage,
    });
  };

  const validateCurrentQuestion = (): boolean => {
    if (!currentQuestion) return true;
    if (questionNavigation.enabled.get(currentQuestion.id) === false) {
      setFieldError(null);
      return true;
    }
    const requiredQuestions = applyLogicRequirements([currentQuestion], flowQuestions, answers);
    const message = getFirstValidationError(requiredQuestions, answers)?.message
      || validateRequiredAnswer(requiredQuestions[0], answers[currentQuestion.id]);
    if (message) {
      setFieldError(message);
      return false;
    }
    setFieldError(null);
    return true;
  };

  const handleNext = async () => {
    if (!validateCurrentQuestion()) {
      return;
    }

    if (nextStep.type === 'terminate') {
      try {
        await goToTermination(nextStep.termination);
      } catch (terminationError) {
        console.error('Error ending survey:', terminationError);
        if (showResultForError(terminationError)) {
          return;
        }
        toast('Could not end the survey', {
          description: terminationError instanceof Error ? terminationError.message : 'Please try again.',
        });
      }
      return;
    }

    if (automationState.jumpToPage && activeQuestionId) {
      const targetPage = navigation.pages.find((page) => page.number === automationState.jumpToPage);
      const currentIndex = flowQuestions.findIndex((question) => question.id === activeQuestionId);
      const targetId = targetPage?.questionIds.find((id) => {
        const index = flowQuestions.findIndex((question) => question.id === id);
        return index > currentIndex && questionPath.includes(id);
      });
      if (targetId) {
        setCurrentQuestionId(targetId);
        setFieldError(null);
        window.scrollTo?.({ top: 0 });
        return;
      }
    }

    if (nextStep.type === 'question') {
      setCurrentQuestionId(nextStep.questionId);
      setFieldError(null);
      window.scrollTo?.({ top: 0 });
    }
  };

  const handleSkip = async () => {
    if (!currentQuestion || currentQuestion.isRequired) {
      return;
    }
    const nextAnswers = { ...answers, [currentQuestion.id]: '' };
    const nextSkippedIds = skippedQuestionIds.includes(currentQuestion.id)
      ? skippedQuestionIds
      : [...skippedQuestionIds, currentQuestion.id];
    handleAnswerChange(currentQuestion.id, '');
    setSkippedQuestionIds(nextSkippedIds);
    setFieldError(null);
    const next = resolveNextQuestion(
      flowQuestions,
      nextAnswers,
      currentQuestion.id,
    );
    if (next.type === 'terminate') {
      await goToTermination(next.termination);
      return;
    }
    if (next.type === 'question') {
      setCurrentQuestionId(next.questionId);
      window.scrollTo?.({ top: 0 });
      return;
    }
    try {
      await submitCompletedSurvey(nextAnswers, nextSkippedIds);
    } catch (error) {
      console.error("Error submitting response:", error);
      if (showResultForError(error)) {
        return;
      }
      toast("Submission failed", {
        description: error instanceof Error ? error.message : "There was an error submitting your response",
      });
    }
  };

  const handlePrevious = () => {
    const previous = activeQuestionId ? getPreviousQuestion(questionPath, activeQuestionId) : null;
    if (previous) {
      setCurrentQuestionId(previous);
      setFieldError(null);
      window.scrollTo?.({ top: 0 });
      return;
    }
    if (identityConfig.enabled) {
      setFlowState('identityEmail');
    }
  };

  if (isLoading) {
    return (
      <PublicSurveyLayout surveyTitle="Loading..." isPreviewMode={isPreviewMode}>
        <div className="fixed inset-0 flex items-center justify-center" role="status" aria-label="Loading survey">
          <Loader className="h-8 w-8 animate-spin text-primary" />
        </div>
      </PublicSurveyLayout>
    );
  }

  if (error || !survey) {
    return (
      <PublicSurveyLayout surveyTitle="Survey Not Available" isPreviewMode={isPreviewMode}>
        <div className="container max-w-3xl py-10 px-4">
          <div className="p-6 bg-destructive/10 rounded-lg">
            <h2 className="text-xl font-bold mb-2 text-destructive">Survey Not Available</h2>
            <p className="text-destructive-foreground">
              {error?.message || "This survey does not exist or is not published yet."}
            </p>
          </div>
        </div>
      </PublicSurveyLayout>
    );
  }

  if (passwordRequired) {
    return (
      <PublicSurveyLayout
        surveyTitle={survey?.title || 'Protected Survey'}
        isPreviewMode={isPreviewMode}
        appearance={survey.appearance}
        branding={survey.branding}
      >
        <div className="container max-w-3xl px-4 py-10">
          <PasswordGate
            surveyTitle={survey.title}
            password={password}
            errorMessage={passwordError}
            isUnlocking={isUnlocking}
            locale={survey.settings?.locale}
            onPasswordChange={setPassword}
            onUnlock={handleUnlock}
          />
        </div>
      </PublicSurveyLayout>
    );
  }

  // Which end screen applies: the one the respondent reached, else one forced by the form's access state.
  const accessError = sessionError as (Error & { code?: string; title?: string; description?: string }) | null;
  const accessResult: StoredResult | null = (() => {
    if (closedContent && !isPreviewMode) {
      return {
        outcome: survey.publicAccessState?.closedReason === 'quota' ? 'over_quota' : 'closed',
        title: closedContent.title,
        message: closedContent.description,
      };
    }
    if (accessError?.code === 'RESPONSE_LIMIT_REACHED') return { outcome: 'over_quota' };
    if (accessError?.code === 'FORM_CLOSED') {
      return { outcome: 'closed', title: accessError.title, message: accessError.description };
    }
    return null;
  })();
  const activeResult = result ?? accessResult;

  const copy = getResultCopy(resultLocale);
  const renderResultPage = (shown: StoredResult) => {
    const outcomeCopy = copy.outcomes[shown.outcome];
    let title: string;
    let message: string;
    let actionHref: string | undefined;
    let actionLabel: string | undefined;

    if (shown.outcome === 'completed') {
      title = pickOutcomeText(shown.title ?? survey.thankYouTitle, outcomeCopy.title, [
        'Thank you', 'Thank you!', 'Thank You', 'Survey completed', 'Your survey has been completed.',
      ]);
      message = pickOutcomeText(shown.message ?? survey.thankYouMessage, outcomeCopy.message, [
        'We appreciate your feedback...',
        'Thank you for your participation.',
        'Thank you for completing the survey',
        'Thank you! Your response has been recorded.',
      ]);
      actionHref = getSafeHttpUrl(automationState.completionRedirect) || getEffectiveCompletionRedirect(survey) || undefined;
      actionLabel = survey.thankYouButtonText?.trim() || undefined;
    } else if (shown.outcome === 'closed' || shown.outcome === 'over_quota') {
      title = pickOutcomeText(shown.title, outcomeCopy.title, [
        'This form is closed', 'Response limit reached', 'Survey closed', 'Quota reached',
        'This survey is currently closed.', 'The survey has reached its response limit.',
        DEFAULT_TERMINATION_TITLE,
      ]);
      message = pickOutcomeText(shown.message, outcomeCopy.message, [
        'This form is currently not accepting responses.',
        'This form is no longer accepting responses.',
        'This form is no longer accepting new responses.',
        'This survey is no longer accepting responses.',
        'This survey is not accepting responses right now.',
        'Thank you for your interest. No further responses can be accepted.',
        DEFAULT_TERMINATION_MESSAGE,
      ]);
    } else {
      title = pickOutcomeText(shown.title, outcomeCopy.title, [
        DEFAULT_TERMINATION_TITLE, 'Survey ended', 'Your survey has been terminated.', 'Your survey session has ended.',
      ]);
      message = pickOutcomeText(shown.message, outcomeCopy.message, [
        DEFAULT_TERMINATION_MESSAGE,
        'Thank you for your time. Based on your answers you are not eligible to continue this survey.',
        'Your responses did not pass our quality checks, so we have ended the survey. Thank you for your time.',
      ]);
    }

    return (
      <SurveyResultPage
        outcome={shown.outcome}
        title={title}
        message={message}
        locale={resultLocale}
        referenceId={shown.outcome === 'closed' ? undefined : shown.referenceId}
        actionHref={actionHref}
        actionLabel={actionLabel}
        onRestartPreview={isPreviewMode && shown.outcome !== 'closed' ? () => {
          setResult(null);
          setFlowState('questions');
        } : undefined}
      />
    );
  };

  // A result already reached in this tab wins over everything else (refresh keeps it).
  if (activeResult) {
    return (
      <PublicSurveyLayout
        surveyTitle={survey.title}
        isPreviewMode={isPreviewMode}
        appearance={survey.appearance}
        branding={survey.branding}
      >
        <div className="container max-w-3xl px-4 py-10" data-testid="result-container">
          {renderResultPage(activeResult)}
        </div>
      </PublicSurveyLayout>
    );
  }

  return (
    <PublicSurveyLayout 
      surveyTitle={survey?.title || "Loading..."} 
      isPreviewMode={isPreviewMode}
      appearance={survey.appearance}
      branding={survey.branding}
    >
      <div className="container max-w-3xl py-10 px-4">
      
        {/* Welcome page - only show if there's welcome content */}
        {flowState === 'welcome' && hasWelcomeContent && (
          <WelcomePage
            welcomeTitle={survey.welcomeTitle || survey.title || 'Welcome'}
            welcomeMessage={survey.welcomeMessage || survey.description || ''}
            welcomeInstructions={survey.welcomeInstructions || ''}
            welcomeButtonText={survey.welcomeButtonText || 'Start'}
            onStart={handleStartSurvey}
          />
        )}

        {(flowState === 'identityName' || flowState === 'identityEmail') && (
          <>
            {progressState && progressState.position !== 'bottom' ? (
              <PublicSurveyProgressBar
                progressState={{
                  ...progressState,
                  summaryLabel: flowState === 'identityName' ? 'Your details' : 'Your details',
                }}
                className="mb-8"
              />
            ) : null}
            <RespondentIdentityStep
              field={flowState === 'identityName' ? 'name' : 'email'}
              value={flowState === 'identityName' ? respondentName : respondentEmail}
              error={identityError}
              required={flowState === 'identityName' ? identityConfig.nameRequired : identityConfig.emailRequired}
              onChange={(value) => {
                setIdentityError(null);
                if (flowState === 'identityName') setRespondentName(value);
                else setRespondentEmail(value);
              }}
              onPrevious={flowState === 'identityEmail'
                ? () => {
                  setIdentityError(null);
                  setFlowState('identityName');
                }
                : () => {
                  setIdentityError(null);
                  setFlowState('welcome');
                }}
              onNext={() => {
                if (flowState === 'identityName') {
                  const error = validateRespondentName(respondentName, identityConfig.nameRequired);
                  if (error) {
                    setIdentityError(error);
                    return;
                  }
                  setIdentityError(null);
                  setFlowState('identityEmail');
                  return;
                }
                const error = validateRespondentEmail(respondentEmail, identityConfig.emailRequired);
                if (error) {
                  setIdentityError(error);
                  return;
                }
                setIdentityError(null);
                setFlowState('questions');
              }}
            />
          </>
        )}

        {/* Recording Permission Dialog */}
        <RecordingPermissionDialog
          isOpen={flowState === 'permissions'}
          onPermissionGranted={handlePermissionGranted}
          onDecline={handlePermissionDeclined}
          requiresAudio={recordingEnabled}
          requiresVideo={recordingEnabled}
          surveyTitle={survey?.title}
        />

        {/* Questions */}
        {flowState === 'questions' && (
          <>
            {/* Progress is the very first thing on every page, directly above the section title and questions. */}
            {progressState && progressState.position !== 'bottom' ? (
              <PublicSurveyProgressBar progressState={progressState} className="mb-8" />
            ) : null}

            {/* The survey title and description introduce the survey on its first page only, and only when the page
                does not already open with the author's own section title (e.g. "Section A"). */}
            {pathProgress.currentStep <= 1 && !startsWithSectionTitle && (
              <div className="mb-8">
                <h2 className="mb-2 text-3xl font-bold">{survey.title}</h2>
                {survey.description && (
                  <p className="text-muted-foreground">{survey.description}</p>
                )}
              </div>
            )}

            {/* Recording Status */}
            {recordingEnabled && permissions && responseId && (
              <div className="mb-6">
                <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-md text-green-800">
                  <p className="text-sm font-medium">Recording is active for this survey</p>
                  <p className="text-xs">Your responses are being recorded as configured</p>
                </div>

                <RecordingWidget
                  responseId={responseId}
                  onRecordingComplete={handleRecordingComplete}
                  className="w-full"
                />
                
                {isUploading && (
                  <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded-md text-blue-800 text-sm">
                    Uploading recording...
                  </div>
                )}

                {uploadError && (
                  <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded-md text-red-800 text-sm">
                    Failed to upload recording: {uploadError}
                  </div>
                )}
              </div>
            )}

            {/* Recording declined but optional */}
            {recordingEnabled && recordingDeclined && !recordingRequired && (
              <div className="mb-6 p-3 bg-yellow-50 border border-yellow-200 rounded-md text-yellow-800">
                <p className="text-sm font-medium">Recording was declined</p>
                <p className="text-xs">You can continue with the survey without recording</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-8" noValidate>
              {sessionError && (
                <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                  {sessionError.message}
                </div>
              )}

              {randomizationPending && (
                <div className="flex justify-center py-10" data-testid="randomization-pending">
                  <Loader className="h-6 w-6 animate-spin text-primary" />
                </div>
              )}

              {!randomizationPending && currentPageQuestions.map((question) => (
                <QuestionItem
                  key={question.id}
                  question={question}
                  index={questionSerialMap.get(question.id) ?? null}
                  answers={answers}
                  onAnswerChange={(questionId, value) => {
                    handleAnswerChange(questionId, value);
                    if (questionId === activeQuestionId) {
                      setFieldError(null);
                      setSkippedQuestionIds((current) => current.filter((id) => id !== questionId));
                    }
                  }}
                  responseId={responseId}
                  error={question.id === activeQuestionId ? fieldError : null}
                  disabled={questionNavigation.enabled.get(question.id) === false}
                />
              ))}

              <div className="space-y-4 pt-4">
                {/* Navigation: Previous on the left, Next / Submit on the right. */}
                <div className="flex items-center justify-between gap-3" data-testid="survey-navigation">
                  {(activeQuestionId && getPreviousQuestion(questionPath, activeQuestionId)) || identityConfig.enabled ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handlePrevious}
                    >
                      Previous
                    </Button>
                  ) : (
                    <span aria-hidden="true" />
                  )}

                  <div className="flex items-center gap-2">
                  {canSkipCurrent ? (
                    <Button key="skip-question" type="button" variant="ghost" onClick={() => { void handleSkip(); }}>
                      Skip
                    </Button>
                  ) : null}
                  {!isLastPage ? (
                    <Button key="next-page" type="button" onClick={handleNext}>
                      Next
                    </Button>
                  ) : (
                    <Button
                      key="submit-survey"
                      type="submit"
                      disabled={
                        isSubmitting
                        || isStartingSession
                        || completionDisabled
                        || (!isPreviewMode && (!responseId || !sessionToken))
                      }
                    >
                      {isSubmitting ? (
                        <>
                          <Loader className="mr-2 h-4 w-4 animate-spin" />
                          Submitting...
                        </>
                      ) : isStartingSession ? (
                        <>
                          <Loader className="mr-2 h-4 w-4 animate-spin" />
                          Preparing...
                        </>
                      ) : isPreviewMode ? (
                        "Preview Submit"
                      ) : (
                        "Submit"
                      )}
                    </Button>
                  )}
                  </div>
                </div>

                {progressState?.position === 'bottom' ? (
                  <PublicSurveyProgressBar progressState={progressState} />
                ) : null}
              </div>
            </form>
          </>
        )}
      </div>
    </PublicSurveyLayout>
  );
};

export default PublicSurvey;
