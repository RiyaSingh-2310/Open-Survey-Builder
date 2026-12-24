import { debugLog, debugWarn } from '@/lib/logger';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Survey, Question } from '@/types/survey';
import { useToast } from '@/hooks/use-toast';
import { useQuerySurvey } from '@/hooks/survey/useQuerySurvey';
import { useMutateSurvey } from '@/hooks/survey/useMutateSurvey';
import { useQueryClient } from '@tanstack/react-query';
import { useQuestionManagement } from './useQuestionManagement';
import { useSmartAutoSave } from './useSmartAutoSave';
import {
  fingerprintSurveyPayload,
  type AutosaveReason,
} from '@/features/survey-editor/lib/autosave-controller';
import type { QuestionBlockType } from '@/types/survey';
import { validateLogicConfiguration } from '@/features/survey-response/lib/survey-flow';
import { validateQuestionRandomization } from '@/features/survey-response/lib/question-order';

export const useSurveyState = (surveyId: string | undefined) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { survey: surveyData, isLoading, error } = useQuerySurvey(surveyId || undefined);
  const { updateSurvey } = useMutateSurvey();

  const [survey, setSurvey] = useState<Survey>({
    id: surveyId || '',
    title: 'Untitled Survey',
    description: 'Survey description',
    questions: [],
    isPublished: false,
    publicCode: '',
    teamId: undefined,
    welcomeTitle: '',
    welcomeMessage: '',
    welcomeInstructions: '',
    welcomeButtonText: '',
    thankYouTitle: '',
    thankYouMessage: '',
    thankYouButtonText: '',
    redirectUrl: '',
    recordingEnabled: false,
    recordingRequired: false,
  });

  const [pendingUpdates, setPendingUpdates] = useState<Partial<Survey>>({});

  const {
    questions,
    setQuestions,
    addQuestion,
    updateQuestion,
    deleteQuestion,
    duplicateQuestion,
  } = useQuestionManagement(survey.questions);

  // Keep mutable refs so deferred autosaves always persist the latest editor state
  // (avoids stale closures from the render that scheduled the debounce timer).
  const surveyRef = useRef(survey);
  const questionsRef = useRef(questions);
  const pendingUpdatesRef = useRef(pendingUpdates);
  const surveyIdRef = useRef(surveyId);
  const localDirtyRef = useRef(false);
  const lastSavedFingerprintRef = useRef<string | null>(null);
  const hasHydratedRef = useRef(false);

  useEffect(() => {
    surveyRef.current = survey;
  }, [survey]);

  useEffect(() => {
    questionsRef.current = questions;
  }, [questions]);

  useEffect(() => {
    pendingUpdatesRef.current = pendingUpdates;
  }, [pendingUpdates]);

  useEffect(() => {
    surveyIdRef.current = surveyId;
    hasHydratedRef.current = false;
    localDirtyRef.current = false;
    lastSavedFingerprintRef.current = null;
  }, [surveyId]);

  // Hydrate from server once per survey load. Do not clobber in-progress local edits
  // when a background refetch returns (e.g. after an unrelated list invalidation).
  useEffect(() => {
    if (!surveyId || !surveyData || surveyData.id !== surveyId) {
      return;
    }

    if (localDirtyRef.current) {
      debugLog(`Skipping server hydrate for ${surveyId} — local dirty state present`);
      return;
    }

    if (hasHydratedRef.current && surveyData.id === surveyRef.current.id) {
      // Already hydrated; ignore identity-changing query refreshes while clean.
      // Still allow first paint / hard remount via hasHydratedRef reset on surveyId change.
      return;
    }

    debugLog(`Initializing survey state for ID: ${surveyId}`, surveyData);
    setSurvey(surveyData);
    setQuestions(surveyData.questions);
    hasHydratedRef.current = true;
    lastSavedFingerprintRef.current = fingerprintSurveyPayload(
      buildPersistablePayload(surveyData, surveyData.questions, {}),
    );
  }, [surveyData, surveyId, setQuestions]);

  // Keep editor title/description in sync when renamed from the sidebar (or another tab)
  // without clobbering an in-progress local title edit.
  useEffect(() => {
    if (!surveyId || !surveyData || surveyData.id !== surveyId || !hasHydratedRef.current) {
      return;
    }

    const pending = pendingUpdatesRef.current;
    const titlePending = Object.prototype.hasOwnProperty.call(pending, 'title');
    const descriptionPending = Object.prototype.hasOwnProperty.call(pending, 'description');

    setSurvey((prev) => {
      let next = prev;
      if (!titlePending && surveyData.title && surveyData.title !== prev.title) {
        next = { ...next, title: surveyData.title };
      }
      if (
        !descriptionPending &&
        surveyData.description !== undefined &&
        surveyData.description !== prev.description
      ) {
        next = next === prev ? { ...prev, description: surveyData.description } : { ...next, description: surveyData.description };
      }
      return next;
    });
  }, [surveyData?.title, surveyData?.description, surveyData?.id, surveyId]);

  const updateLocalCache = useCallback(
    (updates: Partial<Survey>) => {
      if (!surveyId) {
        return;
      }

      debugLog(`Updating local cache for survey ${surveyId}:`, updates);
      queryClient.setQueryData(['survey', surveyId], (oldData: Survey | undefined) => {
        if (!oldData || oldData.id !== surveyId) {
          debugWarn(`Cache mismatch for survey ${surveyId}`);
          return oldData;
        }

        return {
          ...oldData,
          ...updates,
          questions: updates.questions || oldData.questions,
        };
      });
    },
    [surveyId, queryClient],
  );

  const handleSave = useCallback(
    async ({ reason }: { reason: AutosaveReason }) => {
      const activeSurveyId = surveyIdRef.current;
      if (!activeSurveyId) {
        console.error('Cannot save: no survey ID');
        throw new Error('No survey ID provided');
      }

      const completeUpdates = buildPersistablePayload(
        surveyRef.current,
        questionsRef.current,
        pendingUpdatesRef.current,
      );

      const fingerprint = fingerprintSurveyPayload(completeUpdates);
      if (fingerprint === lastSavedFingerprintRef.current) {
        debugLog(`Skipping ${reason} save for ${activeSurveyId} — payload unchanged`);
        localDirtyRef.current = false;
        return;
      }

      debugLog(`Saving survey ${activeSurveyId} (${reason})`);

      try {
        const result = await updateSurvey({
          surveyId: activeSurveyId,
          updates: completeUpdates,
          // Autosave must not refetch the open survey — that resets the editor mid-typing.
          skipInvalidation: true,
        });

        lastSavedFingerprintRef.current = fingerprint;
        localDirtyRef.current = false;
        setPendingUpdates({});
        pendingUpdatesRef.current = {};

        if (result.publicCode && result.publicCode !== surveyRef.current.publicCode) {
          debugLog(`Received updated public code from database: ${result.publicCode}`);
          setSurvey((prev) => ({ ...prev, publicCode: result.publicCode }));
          updateLocalCache({ publicCode: result.publicCode });
        } else {
          updateLocalCache(completeUpdates);
        }

        // Keep sidebar survey names fresh without refetching the open document.
        queryClient.invalidateQueries({ queryKey: ['surveys'] });

        if (reason === 'manual') {
          toast({
            title: 'Survey saved',
            description: 'Your survey has been saved successfully',
          });
        }
      } catch (error) {
        console.error(`Error saving survey ${activeSurveyId}:`, error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';

        if (reason === 'manual') {
          toast({
            title: 'Error saving survey',
            description: `${errorMessage}. Please try again.`,
            variant: 'destructive',
          });
        }

        throw error;
      }
    },
    [updateSurvey, queryClient, toast, updateLocalCache],
  );

  const initialLastSaved = surveyData?.updatedAt
    ? new Date(surveyData.updatedAt as string)
    : null;

  const {
    markTextChange,
    markStructuralChange,
    manualSave,
    hasPendingChanges,
    hasUnsavedChanges,
    isSaving,
    isTyping,
    lastSaved,
    retryCount,
    saveError,
  } = useSmartAutoSave({
    onSave: handleSave,
    initialLastSaved,
    textFieldDelay: 2000,
    structuralChangeDelay: 1000,
    autoSaveEnabled: false,
  });

  const markLocalDirty = useCallback(() => {
    localDirtyRef.current = true;
  }, []);

  const batchUpdate = useCallback(
    (updates: Partial<Survey>) => {
      debugLog(`Batching update for survey ${surveyId}:`, updates);
      markLocalDirty();

      const safeUpdates = { ...updates, id: surveyId };

      // Keep edits in React state only until explicit Save. Do not write the
      // query cache here — that would make unsaved drafts look persisted.
      setPendingUpdates((prev) => {
        const mergedUpdates = { ...prev, ...safeUpdates };

        setSurvey((prevSurvey) => {
          if (surveyId && prevSurvey.id !== surveyId) {
            debugWarn(`State update mismatch: expected ${surveyId}, got ${prevSurvey.id}`);
            return prevSurvey;
          }

          return { ...prevSurvey, ...mergedUpdates };
        });

        return mergedUpdates;
      });
    },
    [surveyId, markLocalDirty],
  );

  const immediateUpdate = useCallback(
    async (updates: Partial<Survey>) => {
      if (!surveyId) {
        console.error('Cannot immediately update: no survey ID');
        return;
      }

      debugLog(`Immediate update for survey ${surveyId}:`, updates);
      markLocalDirty();
      setSurvey((prev) => ({ ...prev, ...updates }));
      updateLocalCache(updates);

      try {
        await updateSurvey({
          surveyId,
          updates,
          skipInvalidation: true,
        });
        queryClient.invalidateQueries({ queryKey: ['surveys'] });
        localDirtyRef.current = false;
        debugLog(`Immediate update completed for survey ${surveyId}`);
      } catch (error) {
        console.error(`Error in immediate update for survey ${surveyId}:`, error);
        setSurvey((prev) => {
          const reverted = { ...prev };
          Object.keys(updates).forEach((key) => {
            delete reverted[key as keyof Survey];
          });
          return reverted;
        });

        toast({
          title: 'Error updating survey',
          description: 'There was an error saving your changes. Please try again.',
          variant: 'destructive',
        });
      }
    },
    [surveyId, updateSurvey, updateLocalCache, toast, queryClient, markLocalDirty],
  );

  const handleTitleChange = useCallback(
    (title: string) => {
      debugLog(`Title change for survey ${surveyId}: ${title}`);
      batchUpdate({ title });
      document.title = title;
      markTextChange();
    },
    [surveyId, batchUpdate, markTextChange],
  );

  const handleDescriptionChange = useCallback(
    (description: string) => {
      debugLog(`Description change for survey ${surveyId}: ${description}`);
      batchUpdate({ description });
      markTextChange();
    },
    [surveyId, batchUpdate, markTextChange],
  );

  const updateSurveyField = useCallback(
    (field: keyof Survey, value: unknown) => {
      debugLog(`Updating field ${field} for survey ${surveyId} with value:`, value);

      if (field === 'redirectUrl' && value && typeof value === 'string' && !value.startsWith('http')) {
        debugWarn('Invalid URL format for redirectUrl:', value);
      }

      if (field === 'questions' && Array.isArray(value)) {
        markLocalDirty();
        setQuestions(value as Question[]);
        markStructuralChange();
        return;
      }

      // Recording toggles stay local until the user clicks Save (same as other fields).
      batchUpdate({ [field]: value } as Partial<Survey>);

      const textFields = [
        'welcomeTitle',
        'welcomeMessage',
        'welcomeInstructions',
        'welcomeButtonText',
        'thankYouTitle',
        'thankYouMessage',
        'thankYouButtonText',
        'redirectUrl',
      ];

      if (textFields.includes(field)) {
        markTextChange();
      } else {
        markStructuralChange();
      }
    },
    [surveyId, batchUpdate, markTextChange, markStructuralChange, markLocalDirty, setQuestions],
  );

  const handleQuestionChange = useCallback(
    (updatedQuestion: Question) => {
      debugLog(`Question change for survey ${surveyId}:`, updatedQuestion.id);
      markLocalDirty();
      updateQuestion(updatedQuestion);
      markTextChange();
    },
    [surveyId, updateQuestion, markTextChange, markLocalDirty],
  );

  const handleAddQuestion = useCallback(
    (blockType: QuestionBlockType = 'shortText', insertIndex?: number) => {
      debugLog(`Adding ${blockType} question to survey ${surveyId} at index ${insertIndex ?? 'end'}`);
      markLocalDirty();
      const newQuestion = addQuestion(blockType, insertIndex);
      markStructuralChange();
      return newQuestion;
    },
    [surveyId, addQuestion, markStructuralChange, markLocalDirty],
  );

  const handleDeleteQuestion = useCallback(
    (questionId: string) => {
      debugLog(`Deleting question ${questionId} from survey ${surveyId}`);
      markLocalDirty();
      deleteQuestion(questionId);
      markStructuralChange();
    },
    [surveyId, deleteQuestion, markStructuralChange, markLocalDirty],
  );

  const handleDuplicateQuestion = useCallback(
    (question: Question) => {
      debugLog(`Duplicating question ${question.id} in survey ${surveyId}`);
      markLocalDirty();
      const newQuestion = duplicateQuestion(question);
      markStructuralChange();
      return newQuestion;
    },
    [surveyId, duplicateQuestion, markStructuralChange, markLocalDirty],
  );

  const togglePublish = useCallback(async () => {
    if (!surveyId) {
      console.error('Cannot toggle publish: no survey ID');
      return;
    }

    const newPublishState = !survey.isPublished;
    debugLog(`Toggling publish state for survey ${surveyId}: ${newPublishState}`);

    if (newPublishState) {
      const logicErrors = validateLogicConfiguration(survey.questions).filter((issue) => issue.severity === 'error');
      if (logicErrors.length > 0) {
        toast({
          title: 'Cannot publish this survey',
          description: logicErrors[0].message,
          variant: 'destructive',
        });
        return;
      }
      const randomizationIssues = validateQuestionRandomization(survey.questions, survey.settings);
      if (randomizationIssues.length > 0) {
        toast({
          title: 'Cannot publish this survey',
          description: randomizationIssues[0],
          variant: 'destructive',
        });
        return;
      }
    }

    const updates = {
      isPublished: newPublishState,
    };

    batchUpdate(updates);

    try {
      const result = await updateSurvey({
        surveyId,
        updates,
        skipInvalidation: true,
      });

      if (result.publicCode && result.publicCode !== survey.publicCode) {
        debugLog(`Received new public code from database: ${result.publicCode}`);
        setSurvey((prev) => ({ ...prev, publicCode: result.publicCode }));
      }

      // Publish is persisted immediately. Do not leave the editor dirty when
      // that was the only pending change, or a later navigation warns about
      // unsaved work that is already live.
      const remainingPending = { ...pendingUpdatesRef.current };
      delete remainingPending.isPublished;
      delete remainingPending.id;
      const publishOnly = Object.keys(remainingPending).length === 0;
      updateLocalCache({
        isPublished: newPublishState,
        ...(result.publicCode ? { publicCode: result.publicCode } : {}),
      });
      if (publishOnly) {
        pendingUpdatesRef.current = {};
        setPendingUpdates({});
        localDirtyRef.current = false;
        lastSavedFingerprintRef.current = fingerprintSurveyPayload(
          buildPersistablePayload(
            { ...surveyRef.current, isPublished: newPublishState, publicCode: result.publicCode || surveyRef.current.publicCode },
            questionsRef.current,
            {},
          ),
        );
      }

      queryClient.invalidateQueries({ queryKey: ['surveys'] });

      toast({
        title: newPublishState ? 'Survey published' : 'Survey unpublished',
        description: newPublishState
          ? 'The survey is now live and can receive responses'
          : 'The survey is now in draft mode',
      });
    } catch (error) {
      batchUpdate({
        isPublished: !newPublishState,
      });

      console.error('Error updating survey publish status:', error);
      toast({
        title: 'Error updating survey',
        description:
          error instanceof Error
            ? error.message
            : 'There was an error updating your survey. Please try again.',
        variant: 'destructive',
      });
    }
  }, [
    survey.isPublished,
    survey.publicCode,
    survey.questions,
    surveyId,
    batchUpdate,
    updateSurvey,
    queryClient,
    toast,
    updateLocalCache,
  ]);

  const currentSurvey: Survey = {
    ...survey,
    id: surveyId || survey.id,
    questions,
    publicCode: survey.publicCode || '',
    teamId: survey.teamId,
  };

  return {
    survey: currentSurvey,
    handleTitleChange,
    handleDescriptionChange,
    updateSurveyField,
    addQuestion: handleAddQuestion,
    updateQuestion: handleQuestionChange,
    deleteQuestion: handleDeleteQuestion,
    duplicateQuestion: handleDuplicateQuestion,
    togglePublish,
    handleSave: manualSave,
    pendingChanges: hasUnsavedChanges || hasPendingChanges() || isTyping || localDirtyRef.current,
    setPendingChanges: () => {},
    isLoading,
    error,
    isSaving,
    isTyping,
    lastSaved,
    retryCount,
    saveError,
  };
};

function buildPersistablePayload(
  survey: Survey,
  questions: Question[],
  pendingUpdates: Partial<Survey>,
) {
  return {
    title: survey.title,
    description: survey.description,
    questions,
    isPublished: survey.isPublished,
    teamId: survey.teamId,
    welcomeTitle: survey.welcomeTitle,
    welcomeMessage: survey.welcomeMessage,
    welcomeInstructions: survey.welcomeInstructions,
    welcomeButtonText: survey.welcomeButtonText,
    thankYouTitle: survey.thankYouTitle,
    thankYouMessage: survey.thankYouMessage,
    thankYouButtonText: survey.thankYouButtonText,
    redirectUrl: survey.redirectUrl,
    recordingEnabled: survey.recordingEnabled,
    recordingRequired: survey.recordingRequired,
    appearance: survey.appearance,
    branding: survey.branding,
    shareMeta: survey.shareMeta,
    seo: survey.seo,
    settings: survey.settings,
    notifications: survey.notifications,
    hiddenFields: survey.hiddenFields,
    computedFields: survey.computedFields,
    automationRules: survey.automationRules,
    retention: survey.retention,
    delivery: survey.delivery,
    ...pendingUpdates,
  };
}
