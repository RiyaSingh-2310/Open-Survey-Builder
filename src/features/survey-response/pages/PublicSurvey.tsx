import { debugLog } from '@/lib/logger';

import React, { useEffect, useMemo, useState } from 'react';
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
import { ThankYouPage } from '../../survey-editor/components/ThankYouPage';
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
import { getProgressState } from '@/features/survey-response/lib/public-survey-theme';
import { PublicSurveyProgressBar } from '@/features/survey-response/components/PublicSurveyProgressBar';

interface PublicSurveyProps {
  isPreviewMode?: boolean;
}

// Define enum for survey flow states
type SurveyFlowState = 'welcome' | 'permissions' | 'questions' | 'thankYou';

const PublicSurvey = ({ isPreviewMode = false }: PublicSurveyProps) => {
  const { code: publicCode } = useParams<{ code: string }>();
  const {
    data: survey,
    isLoading,
    error,
    refetch,
  } = useQuerySurveyByPublicCode(publicCode || '', isPreviewMode);
  const { 
    answers, 
    handleAnswerChange, 
    isSubmitting,
    isQuestionVisible,
    responseId,
    sessionToken,
    isStartingSession,
    sessionError,
  } = useSurveyResponseLogic(
    survey?.id,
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

  debugLog('PublicSurvey survey data:', survey);

  // Check if recording is enabled and required
  const recordingEnabled = survey?.recordingEnabled || false;
  const recordingRequired = survey?.recordingRequired || false;
  const passwordRequired = Boolean(survey?.publicAccessState?.passwordRequired);
  const closedContent = getPublicAccessClosedContent(survey);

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
      // If recording is required and user declines, skip to thank you page
      setFlowState('thankYou');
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
    if (!publicCode || isPreviewMode || passwordRequired || closedContent) {
      return;
    }

    const sessionId = getOrCreateInsightsSessionId(publicCode);
    void trackSurveyInsight(publicCode, {
      sessionId,
      eventType: 'form_view',
    });
  }, [closedContent, isPreviewMode, passwordRequired, publicCode]);

  useEffect(() => {
    if (!publicCode || isPreviewMode || flowState !== 'questions') {
      return;
    }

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

      const visibleQuestions = (survey.questions || []).filter((question) => isQuestionVisible(question));
      const validationError = getFirstValidationError(visibleQuestions, answers);
      if (validationError) {
        toast.error('Please complete required questions', {
          description: validationError.message,
        });
        const target = document.getElementById(`question-${validationError.questionId}`);
        target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      
      // In preview mode, don't actually submit the response
      if (isPreviewMode) {
        setFlowState('thankYou');
        toast("Preview Submission", {
          description: "This is a preview. Your response has not been recorded.",
        });
        return;
      }

      // Transform answers from Record to Answer[] format
      const formattedAnswers: Answer[] = Object.entries(answers).map(([questionId, value]) => ({
        questionId,
        value
      }));

      await submitResponse({
        surveyId: survey.id,
        answers: formattedAnswers,
        responseId: responseId || undefined,
        sessionToken: sessionToken || undefined,
        publicCode,
        metadata: {
          submitTime: new Date().toISOString(),
          userAgent: navigator.userAgent,
        },
      });

      if (publicCode) {
        void trackSurveyInsight(publicCode, {
          sessionId: getOrCreateInsightsSessionId(publicCode),
          eventType: 'form_submit',
        });
      }

      // Change flow state to thank you page
      setFlowState('thankYou');

      toast("Response submitted", {
        description: "Thank you for completing the survey",
      });
    } catch (error) {
      console.error("Error submitting response:", error);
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

  // Check if thank you page should be shown - show if ANY thank you field has content
  const hasThankYouContent = survey && (
    survey.thankYouTitle?.trim() || 
    survey.thankYouMessage?.trim() || 
    survey.thankYouButtonText?.trim() || 
    survey.redirectUrl?.trim()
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

  const visibleQuestions = useMemo(
    () => (survey?.questions || []).filter((question) => isQuestionVisible(question)),
    [isQuestionVisible, survey?.questions],
  );

  const questionPages = useMemo(() => {
    const pages: typeof visibleQuestions[] = [[]];
    visibleQuestions.forEach((question) => {
      if (isContentBlock(question) && getNormalizedBlockType(question) === 'pageBreak') {
        pages.push([]);
        return;
      }
      pages[pages.length - 1].push(question);
    });
    return pages.filter((page) => page.length > 0);
  }, [visibleQuestions]);

  const currentPageQuestions = questionPages[Math.min(pageIndex, Math.max(questionPages.length - 1, 0))] || [];
  const isLastPage = pageIndex >= Math.max(questionPages.length - 1, 0);

  // Global serials across the whole survey (not page-local), among visible answerable questions.
  const questionSerialMap = useMemo(
    () => buildQuestionSerialMap(visibleQuestions),
    [visibleQuestions],
  );

  const progressState = useMemo(
    () => getProgressState(survey?.appearance, {
      currentPage: pageIndex + 1,
      totalPages: Math.max(questionPages.length, 1),
    }),
    [pageIndex, questionPages.length, survey?.appearance],
  );

  if (isLoading) {
    return (
      <PublicSurveyLayout surveyTitle="Loading..." isPreviewMode={isPreviewMode}>
        <div className="flex items-center justify-center min-h-screen">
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

  if (closedContent && !isPreviewMode) {
    return (
      <PublicSurveyLayout
        surveyTitle={survey.title}
        isPreviewMode={isPreviewMode}
        appearance={survey.appearance}
        branding={survey.branding}
      >
        <div className="container max-w-3xl px-4 py-10">
          <div className="rounded-[28px] border border-border/70 bg-muted/10 px-6 py-8">
            <h2 className="text-2xl font-semibold text-foreground">{closedContent.title}</h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">{closedContent.description}</p>
          </div>
        </div>
      </PublicSurveyLayout>
    );
  }

  // Thank you page logic with recording context
  const getThankYouProps = () => {
    if (recordingDeclined && recordingRequired) {
      return {
        thankYouTitle: "Recording Required",
        thankYouMessage: "This survey requires recording permissions to participate. Thank you for your understanding.",
        thankYouButtonText: survey.thankYouButtonText || "Continue",
        redirectUrl: getEffectiveCompletionRedirect(survey),
      };
    }

    return {
      thankYouTitle: survey.thankYouTitle || "Thank You",
      thankYouMessage: survey.thankYouMessage || "Thank you for your participation.",
      thankYouButtonText: survey.thankYouButtonText || "Continue",
      redirectUrl: getEffectiveCompletionRedirect(survey),
    };
  };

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
            <div className="mb-8">
              <h1 className="text-3xl font-bold mb-2">{survey.title}</h1>
              {survey.description && (
                <p className="text-muted-foreground">{survey.description}</p>
              )}
            </div>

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

              {currentPageQuestions.map((question) => (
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
                {progressState?.position === 'top' ? (
                  <PublicSurveyProgressBar progressState={progressState} />
                ) : null}

                <div className="flex flex-wrap gap-3">
                  {pageIndex > 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setPageIndex((current) => Math.max(0, current - 1))}
                    >
                      Previous
                    </Button>
                  )}

                  {!isLastPage ? (
                    <Button
                      type="button"
                      onClick={() => {
                        if (publicCode) {
                          void trackSurveyInsight(publicCode, {
                            sessionId: getOrCreateInsightsSessionId(publicCode),
                            eventType: 'question_reached',
                            pageIndex: pageIndex + 1,
                          });
                        }
                        setPageIndex((current) => Math.min(questionPages.length - 1, current + 1));
                      }}
                    >
                      Next
                    </Button>
                  ) : (
                    <Button 
                      type="submit" 
                      className="w-full md:w-auto" 
                      disabled={isSubmitting || isStartingSession || (!isPreviewMode && (!responseId || !sessionToken))}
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
                        "Submit Response"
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

        {/* Thank You page - only show if there's thank you content or recording was declined */}
        {flowState === 'thankYou' && (hasThankYouContent || (recordingDeclined && recordingRequired)) && (
          <ThankYouPage {...getThankYouProps()} />
        )}
      </div>
    </PublicSurveyLayout>
  );
};

export default PublicSurvey;
