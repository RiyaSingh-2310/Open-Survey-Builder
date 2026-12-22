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
import { Answer } from '@/types/survey';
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
} from '@/features/survey-response/lib/hidden-fields';
import { getProgressState } from '@/features/survey-response/lib/public-survey-theme';
import { applyLogicRequirements, isCompletionDisabledForAnswers } from '@/features/survey-response/lib/question-visibility';
import {
  buildSurveyPages,
  clampToPath,
  computeNavigationPath,
  getActiveQuestions,
  getPathAnswers,
  getPathProgress,
  getPreviousPage,
  getSubmittableAnswers,
  resolveNextPage,
  DEFAULT_TERMINATION_MESSAGE,
  DEFAULT_TERMINATION_TITLE,
  type TerminationInfo,
} from '@/features/survey-response/lib/survey-flow';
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
type SurveyFlowState = 'welcome' | 'permissions' | 'questions' | 'thankYou' | 'terminated';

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
  const restoredRef = useRef(false);
  const formStartSentRef = useRef(false);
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

  const handleStartSurvey = () => {
    if (recordingEnabled && !permissions) {
      setFlowState('permissions');
    } else {
      setFlowState('questions');
    }
  };

  const handlePermissionGranted = (grantedPermissions: { audio: boolean; video: boolean }) => {
    debugLog('Recording permissions granted:', grantedPermissions);
    setFlowState('questions');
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
    } else {
      // If recording is optional, continue to survey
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      if (!survey) return;

      if (completionDisabled) {
        toast.error('This survey cannot be submitted', {
          description: 'Based on your answers, you are not able to complete this survey.',
        });
        return;
      }

      // Enter-key submits on a page that is not the last one behave like "Next".
      if (!isLastPage) {
        await handleNext();
        return;
      }

      if (nextStep.type === 'terminate') {
        await handleNext();
        return;
      }

      // Only questions the respondent actually went through (visible, on the path) can block submission.
      const visibleQuestions = getActiveQuestions(allQuestions, navigation);
      const validationError = getFirstValidationError(applyLogicRequirements(visibleQuestions, allQuestions, answers), answers);
      if (validationError) {
        const invalidQuestion = visibleQuestions.find((question) => question.id === validationError.questionId);
        const questionLabel = invalidQuestion?.text?.trim();
        toast.error('Please complete required questions', {
          description: questionLabel
            ? `${questionLabel} — ${validationError.message}`
            : validationError.message,
        });

        // The invalid question may sit on an earlier page; jump there so the respondent can fix it.
        const invalidPageIndex = pages.findIndex((page) => (
          page.questionIds.includes(validationError.questionId)
        ));
        if (invalidPageIndex >= 0 && invalidPageIndex !== activePage) {
          setPageIndex(invalidPageIndex);
        }
        window.setTimeout(() => {
          const target = document.getElementById(`question-${validationError.questionId}`);
          target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 50);
        return;
      }
      
      // In preview mode, don't actually submit the response
      if (isPreviewMode) {
        showResult({ outcome: 'completed' });
        toast("Preview Submission", {
          description: "This is a preview. Your response has not been recorded.",
        });
        return;
      }

      // Transform answers from Record to Answer[] format
      const submittableAnswers = getSubmittableAnswers(allQuestions, answers, navigation);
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

      await submitResponse({
        surveyId: survey.id,
        answers: formattedAnswers,
        responseId: responseId || undefined,
        sessionToken: sessionToken || undefined,
        publicCode,
        metadata: {
          submitTime: new Date().toISOString(),
          userAgent: navigator.userAgent,
          ...(Object.keys(npsMetadata).length > 0 ? { nps: npsMetadata } : {}),
          ...(usesRandomization(allQuestions) && randomizationSeed ? { randomization: { seed: randomizationSeed } } : {}),
          ...buildHiddenFieldMetadata(
            resolveHiddenFieldBlockValues(survey.questions || [], new URLSearchParams(window.location.search)),
          ),
        },
      });

      // The response is final: drop the local draft so a reload does not resume a submitted response.
      markSubmitted();

      if (publicCode) {
        void trackSurveyInsight(publicCode, {
          sessionId: getOrCreateInsightsSessionId(publicCode),
          eventType: 'form_submit',
        });
      }

      // Completed: show the result page (and remember it, so a refresh does not restart the survey).
      showResult({ outcome: 'completed' });

      toast("Response submitted", {
        description: "Thank you for completing the survey",
      });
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

  // Check if welcome page should be shown - show if ANY welcome field has content
  const hasWelcomeContent = survey && (
    survey.welcomeTitle?.trim() || 
    survey.welcomeMessage?.trim() || 
    survey.welcomeInstructions?.trim() || 
    survey.welcomeButtonText?.trim()
  );

  // If there's no welcome content, skip directly to permissions or questions
  React.useEffect(() => {
    if (survey && !hasWelcomeContent && flowState === 'welcome') {
      if (recordingEnabled && !permissions) {
        setFlowState('permissions');
      } else {
        setFlowState('questions');
      }
    }
  }, [survey, hasWelcomeContent, flowState, recordingEnabled, permissions]);

  const allQuestions = useMemo(() => survey?.questions || [], [survey?.questions]);

  // Structural pages, per-answer navigation path, termination and visibility (shared engine).
  const navigation = useMemo(
    () => computeNavigationPath(allQuestions, answers),
    [allQuestions, answers],
  );
  const { path, pages, visibility } = navigation;
  const activePage = clampToPath(path, pageIndex);

  // Seeded, per-respondent randomization of option / question order.
  const randomizationSeed = responseId || (isPreviewMode || sessionError ? previewSeedRef.current : null);
  const randomizationPending = usesRandomization(allQuestions) && !randomizationSeed;
  const displayQuestions = useMemo(
    () => applyRandomization(allQuestions, randomizationSeed),
    [allQuestions, randomizationSeed],
  );
  const displayPages = useMemo(() => buildSurveyPages(displayQuestions), [displayQuestions]);

  const isRenderableQuestion = (question: (typeof allQuestions)[number]) => (
    !isSystemFieldBlock(question)
    && !(isContentBlock(question) && getNormalizedBlockType(question) === 'pageBreak')
    && visibility.get(question.id) !== false
  );

  const currentPageQuestions = useMemo(() => {
    const byId = new Map(displayQuestions.map((question) => [question.id, question]));
    return (displayPages[activePage]?.questionIds || [])
      .map((id) => byId.get(id))
      .filter((question): question is (typeof allQuestions)[number] => Boolean(question))
      .filter((question) => (
        !isSystemFieldBlock(question)
        && visibility.get(question.id) !== false
      ));
  }, [activePage, displayPages, displayQuestions, visibility]);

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
        pageIndex: activePage,
      });
    }
  }, [activePage, currentPageQuestions, flowState, isPreviewMode, publicCode]);

  // Answers that count for rules: visible questions on pages the respondent has been through.
  const pathAnswers = useMemo(
    () => getPathAnswers(allQuestions, answers, navigation),
    [allQuestions, answers, navigation],
  );

  const nextStep = useMemo(
    () => resolveNextPage(allQuestions, answers, activePage),
    [activePage, allQuestions, answers],
  );
  const hasLaterRenderablePage = useMemo(
    () => pages.some((page) => page.index > activePage && page.questionIds.some((id) => {
      const question = allQuestions.find((candidate) => candidate.id === id);
      return Boolean(question) && !isSystemFieldBlock(question!) && visibility.get(id) !== false;
    })),
    [activePage, allQuestions, pages, visibility],
  );
  // Final page of the path: Submit. A termination rule on the last page also reads "Submit".
  const isLastPage = nextStep.type === 'end' || (nextStep.type === 'terminate' && !hasLaterRenderablePage);

  // Global serials across the pages the respondent goes through, in display order.
  const questionSerialMap = useMemo(() => {
    const byId = new Map(displayQuestions.map((question) => [question.id, question]));
    const ordered = path.flatMap((index) => (displayPages[index]?.questionIds || [])
      .map((id) => byId.get(id))
      .filter((question): question is (typeof allQuestions)[number] => Boolean(question))
      .filter(isRenderableQuestion));
    return buildQuestionSerialMap(ordered);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [displayPages, displayQuestions, path, visibility]);

  const pathProgress = getPathProgress(path, activePage);
  // True when the page opens with a title / heading block, which then sits directly under the progress bar.
  const startsWithSectionTitle = useMemo(() => {
    const first = currentPageQuestions.find((question) => question.isVisible !== false);
    return Boolean(first && first.type === 'content'
      && ['title', 'heading', 'heading1', 'heading2', 'heading3'].includes(first.contentKind ?? ''));
  }, [currentPageQuestions]);

  const progressState = useMemo(
    () => getProgressState(survey?.appearance, {
      currentPage: pathProgress.currentStep,
      totalPages: pathProgress.totalSteps,
    }),
    [pathProgress.currentStep, pathProgress.totalSteps, survey?.appearance],
  );

  // `disable_completion` logic actions (e.g. consent = No) block final submission.
  const completionDisabled = useMemo(
    () => isCompletionDisabledForAnswers(allQuestions, pathAnswers),
    [allQuestions, pathAnswers],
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

    const hasProgress = (typeof restoredDraft.pageIndex === 'number' && restoredDraft.pageIndex > 0)
      || Object.keys(restoredDraft.answers || {}).length > 0;
    if (typeof restoredDraft.pageIndex === 'number') {
      setPageIndex(restoredDraft.pageIndex);
    }
    if (hasProgress && !(recordingEnabled && !permissions)) {
      setFlowState('questions');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPreviewMode, restoredDraft, survey]);

  // Remember the current page. Skipped until the restore above has run so it cannot overwrite the saved page with 0.
  useEffect(() => {
    if (flowState === 'questions' && !isPreviewMode && responseId && (restoredRef.current || !restoredDraft)) {
      updateStoredDraft({ pageIndex: activePage });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePage, flowState, responseId]);

  const goToTermination = async (info: Pick<TerminationInfo, 'title' | 'message' | 'outcome' | 'questionId' | 'actionId' | 'pageIndex'>) => {
    if (!survey) return;

    if (!isPreviewMode) {
      const submittableAnswers = getSubmittableAnswers(allQuestions, answers, navigation);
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
        submissionMode: 'terminated',
        metadata: {
          submitTime: new Date().toISOString(),
          userAgent: navigator.userAgent,
          termination: {
            questionId: info.questionId,
            actionId: info.actionId,
            pageIndex: info.pageIndex,
            title: info.title,
            message: info.message,
            outcome: info.outcome,
            terminatedAt: new Date().toISOString(),
          },
          ...(usesRandomization(allQuestions) && randomizationSeed ? { randomization: { seed: randomizationSeed } } : {}),
          ...buildHiddenFieldMetadata(
            resolveHiddenFieldBlockValues(allQuestions, new URLSearchParams(window.location.search)),
          ),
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

    showResult({ outcome: info.outcome, title: info.title, message: info.message });
  };

  const handleNext = async () => {
    // Validate only what the respondent can currently see before moving on.
    const validationError = getFirstValidationError(applyLogicRequirements(currentPageQuestions, allQuestions, answers), answers);
    if (validationError) {
      const invalidQuestion = currentPageQuestions.find((question) => question.id === validationError.questionId);
      const questionLabel = invalidQuestion?.text?.trim();
      toast.error('Please fix this page before continuing', {
        description: questionLabel
          ? `${questionLabel} — ${validationError.message}`
          : validationError.message,
      });
      window.setTimeout(() => {
        document.getElementById(`question-${validationError.questionId}`)
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 50);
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

    if (nextStep.type === 'page') {
      if (publicCode) {
        void trackSurveyInsight(publicCode, {
          sessionId: getOrCreateInsightsSessionId(publicCode),
          eventType: 'question_reached',
          pageIndex: nextStep.pageIndex,
        });
      }
      setPageIndex(nextStep.pageIndex);
      window.scrollTo?.({ top: 0 });
    }
  };

  const handlePrevious = () => {
    const previous = getPreviousPage(path, activePage);
    if (previous !== null) {
      setPageIndex(previous);
      window.scrollTo?.({ top: 0 });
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
        'Thank you', 'Thank you!', 'Thank You',
      ]);
      message = pickOutcomeText(shown.message ?? survey.thankYouMessage, outcomeCopy.message, [
        'We appreciate your feedback...',
        'Thank you for your participation.',
        'Thank you for completing the survey',
      ]);
      actionHref = getEffectiveCompletionRedirect(survey) || undefined;
      actionLabel = survey.thankYouButtonText?.trim() || undefined;
    } else if (shown.outcome === 'closed' || shown.outcome === 'over_quota') {
      title = pickOutcomeText(shown.title, outcomeCopy.title, [
        'This form is closed', 'Response limit reached', DEFAULT_TERMINATION_TITLE,
      ]);
      message = pickOutcomeText(shown.message, outcomeCopy.message, [
        'This form is currently not accepting responses.',
        'This form is no longer accepting responses.',
        'This form is no longer accepting new responses.',
        DEFAULT_TERMINATION_MESSAGE,
      ]);
    } else {
      title = pickOutcomeText(shown.title, outcomeCopy.title, [DEFAULT_TERMINATION_TITLE]);
      message = pickOutcomeText(shown.message, outcomeCopy.message, [DEFAULT_TERMINATION_MESSAGE]);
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
            welcomeTitle={survey.welcomeTitle || ''}
            welcomeMessage={survey.welcomeMessage || ''}
            welcomeInstructions={survey.welcomeInstructions || ''}
            welcomeButtonText={survey.welcomeButtonText || ''}
            onStart={handleStartSurvey}
          />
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

            <form onSubmit={handleSubmit} className="space-y-8">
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
                  onAnswerChange={handleAnswerChange}
                  responseId={responseId}
                />
              ))}

              <div className="space-y-4 pt-4">
                {/* Navigation: Previous on the left, Next / Submit on the right. */}
                <div className="flex items-center justify-between gap-3" data-testid="survey-navigation">
                  {getPreviousPage(path, activePage) !== null ? (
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
