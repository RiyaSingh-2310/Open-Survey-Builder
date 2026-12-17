import { useCallback, useEffect, useMemo, useState } from 'react';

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
} from '@/features/survey-response/lib/response-draft-storage';
import { isQuestionVisibleForAnswers } from '@/features/survey-response/lib/question-visibility';

type ResponseSessionPayload = {
  responseId: string;
  responseToken?: string;
  sessionToken?: string;
  status?: 'draft' | 'partial' | 'submitted';
};

export const useSurveyResponseLogic = (
  surveyId?: string,
  draftKey?: string,
  publicCode?: string,
  questions: Question[] = [],
) => {
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [responseId, setResponseId] = useState<string | null>(null);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [sessionError, setSessionError] = useState<Error | null>(null);
  const [isStartingSession, setIsStartingSession] = useState(false);
  const { submitResponse, isSubmitting } = useSubmitResponse();

  const effectiveDraftKey = useMemo(() => draftKey || surveyId, [draftKey, surveyId]);

  useEffect(() => {
    const existingDraft = getStoredResponseDraft(effectiveDraftKey);
    if (existingDraft) {
      setResponseId(existingDraft.responseId);
      setSessionToken(existingDraft.sessionToken);
      setAnswers(existingDraft.answers || {});
    }
  }, [effectiveDraftKey]);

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
          body: JSON.stringify({}),
        }) as ResponseSessionPayload;

        if (!active) {
          return;
        }

        const nextResponseId = session.responseId;
        const nextSessionToken = session.sessionToken || session.responseToken || '';

        setResponseId(nextResponseId);
        setSessionToken(nextSessionToken);

        setStoredResponseDraft(effectiveDraftKey, {
          responseId: nextResponseId,
          sessionToken: nextSessionToken,
          status: session.status,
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

  const handleAnswerChange = useCallback((questionId: string, value: AnswerValue) => {
    setAnswers((prev) => {
      const nextAnswers = {
        ...prev,
        [questionId]: value,
      };

      if (responseId && sessionToken) {
        setStoredResponseDraft(effectiveDraftKey, {
          responseId,
          sessionToken,
          answers: nextAnswers,
          status: 'draft',
          updatedAt: new Date().toISOString(),
        });
      }

      return nextAnswers;
    });
  }, [effectiveDraftKey, responseId, sessionToken]);

  const handleSubmit = useCallback(async (isPublished: boolean) => {
    if (!surveyId) {
      return;
    }

    const formattedAnswers: Answer[] = Object.entries(answers).map(([questionId, value]) => ({
      questionId,
      value,
    }));

    await submitResponse({
      surveyId,
      answers: formattedAnswers,
      metadata: { isPublished },
      responseId: responseId || undefined,
      sessionToken: sessionToken || undefined,
      publicCode,
    });

    clearStoredResponseDraft(effectiveDraftKey);
  }, [answers, effectiveDraftKey, publicCode, responseId, sessionToken, submitResponse, surveyId]);

  const isQuestionVisible = useCallback((question: Question): boolean => (
    isQuestionVisibleForAnswers(question, questions, answers)
  ), [answers, questions]);

  return {
    answers,
    isSubmitting,
    isQuestionVisible,
    handleAnswerChange,
    handleSubmit,
    responseId,
    sessionToken,
    isStartingSession,
    sessionError,
  };
};
