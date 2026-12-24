import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { apiFetch } from '@/lib/api';
import { Answer, AnswerValue, Question } from '@/types/survey';
import { useSubmitResponse } from './useSubmitResponse';
import {
  buildPublicFormAccessHeaders,
  getStoredPublicFormAccessToken,
} from '@/features/survey-response/lib/public-form-access';
import {
  clearStoredResponseDraft,
  getStoredResponseDraft,
  setStoredResponseDraft,
  type StoredResponseDraft,
} from '@/features/survey-response/lib/response-draft-storage';
import { isQuestionVisibleForAnswers } from '@/features/survey-response/lib/question-visibility';

type ResponseSessionPayload = {
  responseId: string;
  responseToken?: string;
  sessionToken?: string;
  status?: 'draft' | 'partial' | 'submitted' | 'terminated';
  questionOrder?: string[];
  randomizationSeed?: string;
};

export const useSurveyResponseLogic = (
  surveyId?: string,
  draftKey?: string,
  publicCode?: string,
  questions: Question[] = [],
) => {
  const effectiveDraftKey = useMemo(() => draftKey || surveyId, [draftKey, surveyId]);
  // Read the saved draft synchronously so the very first render already knows the response id. That stops
  // a refresh from opening a second (orphan) response session before the saved one is applied.
  const initialDraft = useMemo(() => getStoredResponseDraft(effectiveDraftKey), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>(initialDraft?.answers || {});
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const [responseId, setResponseId] = useState<string | null>(initialDraft?.responseId ?? null);
  const [sessionToken, setSessionToken] = useState<string | null>(initialDraft?.sessionToken ?? null);
  const [questionOrder, setQuestionOrder] = useState<string[] | null>(initialDraft?.questionOrder ?? null);
  const [sessionError, setSessionError] = useState<Error | null>(null);
  const [isStartingSession, setIsStartingSession] = useState(false);
  const { submitResponse, isSubmitting } = useSubmitResponse();

  const [restoredDraft, setRestoredDraft] = useState<StoredResponseDraft | null>(initialDraft);
  // Set once the response is submitted so late effects (page index sync, answer edits) cannot
  // re-create a draft that points at an already-submitted response.
  const submittedRef = useRef(false);
  const submitLockRef = useRef(false);

  useEffect(() => {
    const existingDraft = getStoredResponseDraft(effectiveDraftKey);
    if (existingDraft) {
      setResponseId(existingDraft.responseId);
      setSessionToken(existingDraft.sessionToken);
      setQuestionOrder(existingDraft.questionOrder ?? null);
      setAnswers(existingDraft.answers || {});
      setRestoredDraft(existingDraft);
    }
  }, [effectiveDraftKey]);

  /** Merges extra state (current page, termination status) into the stored draft. */
  const updateStoredDraft = useCallback((patch: Partial<StoredResponseDraft>) => {
    if (!responseId || !sessionToken || submittedRef.current) {
      return;
    }
    const current = getStoredResponseDraft(effectiveDraftKey);
    setStoredResponseDraft(effectiveDraftKey, {
      responseId,
      sessionToken,
      answers: current?.answers,
      ...current,
      ...patch,
      updatedAt: new Date().toISOString(),
    });
  }, [effectiveDraftKey, responseId, sessionToken]);

  // Do not put isStartingSession in the dependency array: setIsStartingSession(true)
  // would re-run this effect, cancel the in-flight request via cleanup (active=false),
  // skip the follow-up run (because isStartingSession is true), and never clear the flag.
  useEffect(() => {
    if (!surveyId || responseId) {
      return;
    }

    let active = true;
    setIsStartingSession(true);
    setSessionError(null);

    const startResponseSession = async () => {
      try {
        const session = await apiFetch(`/surveys/${surveyId}/response-session`, {
          method: 'POST',
          headers: buildPublicFormAccessHeaders(
            publicCode ? getStoredPublicFormAccessToken(publicCode) : undefined,
          ),
          body: JSON.stringify({
            metadata: {
              deviceToken: typeof window !== 'undefined'
                ? (window.localStorage.getItem('osb-device-token') || undefined)
                : undefined,
            },
          }),
        }) as ResponseSessionPayload;

        if (!active) {
          return;
        }

        const nextResponseId = session.responseId;
        const nextSessionToken = session.sessionToken || session.responseToken || '';

        setResponseId(nextResponseId);
        setSessionToken(nextSessionToken);
        setQuestionOrder(Array.isArray(session.questionOrder) ? session.questionOrder : null);

        setStoredResponseDraft(effectiveDraftKey, {
          responseId: nextResponseId,
          sessionToken: nextSessionToken,
          status: session.status,
          questionOrder: Array.isArray(session.questionOrder) ? session.questionOrder : undefined,
          // Answers typed before the session was ready must survive a refresh too.
          answers: answersRef.current,
        });
      } catch (error) {
        if (active) {
          setSessionError(error as Error);
        }
      } finally {
        if (active) {
          setIsStartingSession(false);
        }
      }
    };

    void startResponseSession();

    return () => {
      active = false;
    };
  }, [effectiveDraftKey, publicCode, responseId, surveyId]);

  /**
   * Call after a successful submit: forgets the draft and blocks late effects (page-index sync, answer
   * edits) from re-creating it, so a reload starts a fresh response instead of the submitted one.
   */
  const markSubmitted = useCallback(() => {
    submittedRef.current = true;
    clearStoredResponseDraft(effectiveDraftKey);
  }, [effectiveDraftKey]);

  const handleAnswerChange = useCallback((questionId: string, value: AnswerValue) => {
    setAnswers((prev) => {
      const nextAnswers = {
        ...prev,
        [questionId]: value,
      };

      if (responseId && sessionToken && !submittedRef.current) {
        const current = getStoredResponseDraft(effectiveDraftKey);
        setStoredResponseDraft(effectiveDraftKey, {
          ...current,
          responseId,
          sessionToken,
          answers: nextAnswers,
          status: current?.status === 'terminated' ? 'terminated' : 'draft',
          updatedAt: new Date().toISOString(),
        });
      }

      return nextAnswers;
    });
  }, [effectiveDraftKey, responseId, sessionToken]);

  const handleSubmit = useCallback(async (isPublished: boolean) => {
    if (!surveyId || submitLockRef.current) {
      return;
    }

    const formattedAnswers: Answer[] = Object.entries(answers).map(([questionId, value]) => ({
      questionId,
      value,
    }));

    submitLockRef.current = true;
    try {
      await submitResponse({
        surveyId,
        answers: formattedAnswers,
        metadata: { isPublished },
        responseId: responseId || undefined,
        sessionToken: sessionToken || undefined,
        publicCode,
      });
    } catch (error) {
      submitLockRef.current = false;
      throw error;
    }

    markSubmitted();
  }, [answers, markSubmitted, publicCode, responseId, sessionToken, submitResponse, surveyId]);

  const isQuestionVisible = useCallback((question: Question): boolean => (
    isQuestionVisibleForAnswers(question, questions, answers)
  ), [answers, questions]);

  return {
    answers,
    isSubmitting,
    isQuestionVisible,
    handleAnswerChange,
    handleSubmit,
    markSubmitted,
    restoredDraft,
    updateStoredDraft,
    responseId,
    sessionToken,
    questionOrder,
    isStartingSession,
    sessionError,
  };
};
