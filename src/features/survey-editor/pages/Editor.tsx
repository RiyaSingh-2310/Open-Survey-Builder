import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { arrayMove } from '@dnd-kit/sortable';

import { debugLog, debugWarn } from '@/lib/logger';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { useActiveUsers } from '@/hooks/useActiveUsers';
import { useIsMobile } from '@/hooks/use-mobile';
import { useAuth } from '@/providers/AuthProvider';
import { rememberLastSurveyId } from '@/lib/last-survey';
import { ActiveUser } from '@/types/survey-organization';
import { Question, QuestionType, QuestionOption } from '@/types/survey';

import { useSurveyState } from '../hooks/useSurveyState';
import { useAnswersTab } from '../hooks/useAnswersTab';
import SurveyLayout from '../components/SurveyLayout';
import AnswersTab from '../components/AnswersTab';

import SurveyTitle from '../components/SurveyTitle';
import { WelcomeCard } from '../components/WelcomeCard';
import { QuestionSection } from '../components/QuestionSection';
import { ThankYouCard } from '../components/ThankYouCard';
import { ManualSaveBar } from '../components/ManualSaveBar';
import { SettingsWorkspace, type SettingsSectionId } from '../components/SettingsWorkspace';
import { SurveyNavigationHeader } from '../components/SurveyNavigationHeader';
import PreviewTab from '../components/PreviewTab';
import { EditorSkeleton } from '../components/EditorSkeleton';
import { RecordingsTab } from '../components/RecordingsTab';
import { BlockInserter } from '../components/BlockInserter';
import { EditorTabCanvas } from '../components/EditorTabCanvas';
import { QuestionSettingsPopover } from '../components/QuestionSettingsPopover';
import { BulkInsertOptionsDialog } from '../components/BulkInsertOptionsDialog';
import { getBulkInsertTargets } from '../lib/option-order';
import { type EditorInsertType } from '../lib/editor-blocks';
import { getActiveQuestionShortcutAction } from '../lib/editor-shortcuts';

import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { scrollWithinEditor } from '@/features/survey-editor/lib/editor-scroll';
import { SurveySidebar } from '@/features/survey-editor/components/SurveySidebar';

const editorTabs = ['edit', 'settings', 'answers', 'recordings'] as const;
type EditorTab = typeof editorTabs[number];

const SurveyEditorPage = () => {
  const [searchParams] = useSearchParams();
  const initialTabParam = searchParams.get('tab');
  const initialTab = editorTabs.includes(initialTabParam as EditorTab)
    ? (initialTabParam as EditorTab)
    : 'edit';
  const [activeTab, setActiveTab] = useState<EditorTab>(initialTab);
  const [settingsScrollTarget, setSettingsScrollTarget] = useState<SettingsSectionId | null>(
    initialTab === 'settings' && window.location.hash.includes('account') ? 'account' : null,
  );
  const [inserterOpen, setInserterOpen] = useState(false);
  const [inserterPos, setInserterPos] = useState({ top: 0, left: 0 });
  const [insertIndex, setInsertIndex] = useState<number | undefined>(undefined);

  // Active question state for the settings popover
  const [activeQuestionId, setActiveQuestionId] = useState<string | null>(null);
  const [popoverAnchorRect, setPopoverAnchorRect] = useState<DOMRect | null>(null);
  const activeQuestionElementRef = useRef<HTMLElement | null>(null);
  const [bulkInsertOpen, setBulkInsertOpen] = useState(false);
  // Pin the target question so bulk insert still works after the settings
  // popover closes (dialog mousedown clears activeQuestionId).
  const [bulkInsertQuestionId, setBulkInsertQuestionId] = useState<string | null>(null);
  // logicQuestionId is independent from activeQuestionId so interacting with the
  // logic panel (which deactivates the question) doesn't close it.
  const [logicQuestionId, setLogicQuestionId] = useState<string | null>(null);
  const logicQuestionIdRef = useRef<string | null>(null);

  const { id: surveyId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    rememberLastSurveyId(surveyId);
  }, [surveyId]);

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (editorTabs.includes(tab as EditorTab)) {
      setActiveTab(tab as EditorTab);
    }
    if (tab === 'settings' && window.location.hash.includes('account')) {
      setSettingsScrollTarget('account');
    }
  }, [searchParams]);

  useEffect(() => {
    if (isAdmin) {
      navigate('/admin', { replace: true });
      return;
    }
    if (!surveyId) navigate('/dashboard');
  }, [surveyId, navigate, isAdmin]);

  // Lock document scroll so only the editor canvas scrolls (prevents body jump/extra height).
  useEffect(() => {
    const html = document.documentElement;
    const { body } = document;
    const prev = {
      htmlOverflow: html.style.overflow,
      bodyOverflow: body.style.overflow,
      htmlHeight: html.style.height,
      bodyHeight: body.style.height,
      htmlOverscroll: html.style.overscrollBehavior,
      bodyOverscroll: body.style.overscrollBehavior,
    };
    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    html.style.height = '100%';
    body.style.height = '100%';
    html.style.overscrollBehavior = 'none';
    body.style.overscrollBehavior = 'none';
    return () => {
      html.style.overflow = prev.htmlOverflow;
      body.style.overflow = prev.bodyOverflow;
      html.style.height = prev.htmlHeight;
      body.style.height = prev.bodyHeight;
      html.style.overscrollBehavior = prev.htmlOverscroll;
      body.style.overscrollBehavior = prev.bodyOverscroll;
    };
  }, []);

  const { activeUsers } = useActiveUsers(surveyId) as { activeUsers: ActiveUser[] };

  const {
    survey,
    handleTitleChange,
    handleDescriptionChange,
    updateSurveyField,
    addQuestion,
    updateQuestion,
    deleteQuestion,
    duplicateQuestion,
    togglePublish,
    handleSave,
    pendingChanges,
    isSaving,
    lastSaved,
    retryCount,
    saveError,
    isLoading,
    error,
  } = useSurveyState(isAdmin ? undefined : surveyId);

  useEffect(() => {
    if (survey?.title) document.title = survey.title;
  }, [survey?.title]);

  // BrowserRouter does not support useBlocker — guard in-app exits + refresh/close.
  useEffect(() => {
    if (!pendingChanges || isSaving) return;

    const confirmLeave = () =>
      window.confirm('You have unsaved changes. Leave without saving?');

    const onDocumentClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('mailto:')) return;
      if (href.includes(`/survey/${surveyId}`)) return;
      if (!confirmLeave()) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    document.addEventListener('click', onDocumentClick, true);
    return () => document.removeEventListener('click', onDocumentClick, true);
  }, [pendingChanges, isSaving, surveyId]);

  // Keep ref in sync for the auto-close effect below
  useEffect(() => { logicQuestionIdRef.current = logicQuestionId; }, [logicQuestionId]);

  // Close logic only when the user moves to a *different* block — not when
  // activeQuestionId goes null (e.g. clicking inside the logic panel).
  useEffect(() => {
    if (activeQuestionId !== null && activeQuestionId !== logicQuestionIdRef.current) {
      setLogicQuestionId(null);
    }
  }, [activeQuestionId]);

  const handleUpdateQuestions = (updatedQuestions: Question[]) => {
    updateSurveyField('questions', updatedQuestions);
  };

  /** Moves a block one position up (-1) or down (+1); pages follow because they are made of the blocks in between. */
  const moveQuestionBy = useCallback((questionId: string, delta: -1 | 1) => {
    const list = survey?.questions ?? [];
    const from = list.findIndex((q) => q.id === questionId);
    const to = from + delta;
    if (from < 0 || to < 0 || to >= list.length) return;
    updateSurveyField('questions', arrayMove(list, from, to));
  }, [survey?.questions, updateSurveyField]);

  const {
    chartType,
    filterText,
    setFilterText,
    sortBy,
    setSortBy,
    responses,
    submissionResponses,
    insights,
    isLoading: responsesLoading,
    error: responsesError,
    filteredResponses,
    totalResponses,
    exportToCSV,
    exportReport,
    isExporting,
    handleChartTypeChange,
  } = useAnswersTab(survey, surveyId);

  const openBlockInserter = useCallback((nextInsertIndex?: number, rect?: DOMRect) => {
    setInsertIndex(nextInsertIndex);
    setInserterPos({
      top: rect ? rect.bottom + 12 : 200,
      left: rect ? rect.left + Math.max(rect.width / 2 - 160, 0) : window.innerWidth / 2 - 160,
    });
    setInserterOpen(true);
  }, []);

  // '/' shortcut to open block inserter
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === '/' && activeTab === 'edit' && !inserterOpen) {
        const target = e.target as HTMLElement;
        if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) return;
        e.preventDefault();
        openBlockInserter(survey?.questions.length);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [activeTab, inserterOpen, openBlockInserter, survey?.questions.length]);

  // Keyboard shortcuts operating on active question
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (!activeQuestionId || activeTab !== 'edit') return;
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) return;

      const activeQuestion = survey?.questions.find((q) => q.id === activeQuestionId) ?? null;
      const action = getActiveQuestionShortcutAction(
        {
          key: e.key,
          ctrlKey: e.ctrlKey,
          metaKey: e.metaKey,
          shiftKey: e.shiftKey,
          altKey: e.altKey,
        },
        activeQuestion,
      );

      switch (action) {
        case 'close':
          setActiveQuestionId(null);
          setPopoverAnchorRect(null);
          return;
        case 'delete':
          deleteQuestion(activeQuestionId);
          setActiveQuestionId(null);
          setPopoverAnchorRect(null);
          return;
        case 'duplicate':
          e.preventDefault();
          if (activeQuestion) duplicateQuestion(activeQuestion);
          return;
        case 'move-up':
        case 'move-down':
          e.preventDefault();
          moveQuestionBy(activeQuestionId, action === 'move-up' ? -1 : 1);
          return;
        case 'toggle-visibility':
          e.preventDefault();
          if (activeQuestion) {
            updateQuestion({ ...activeQuestion, isVisible: activeQuestion.isVisible === false ? true : false });
          }
          return;
        case 'bulk-insert':
          e.preventDefault();
          setBulkInsertQuestionId(activeQuestionId);
          setBulkInsertOpen(true);
          return;
        case 'toggle-logic':
          e.preventDefault();
          setLogicQuestionId((v) => (v ? null : activeQuestionId));
          return;
        default:
          return;
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [activeQuestionId, activeTab, deleteQuestion, duplicateQuestion, moveQuestionBy, updateQuestion, survey?.questions]);

  // Keep popover rect in sync with scroll
  useEffect(() => {
    const update = () => {
      if (activeQuestionElementRef.current) {
        setPopoverAnchorRect(activeQuestionElementRef.current.getBoundingClientRect());
      }
    };
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, []);

  const handleActivateQuestion = useCallback((questionId: string, element: HTMLElement) => {
    setActiveQuestionId(questionId);
    activeQuestionElementRef.current = element;
    setPopoverAnchorRect(element.getBoundingClientRect());
  }, []);

  const handleSelectQuestion = useCallback((questionId: string) => {
    setActiveQuestionId(questionId);
    setPopoverAnchorRect(null);
    activeQuestionElementRef.current = null;
  }, []);

  const handleDeactivate = useCallback(() => {
    setActiveQuestionId(null);
    setPopoverAnchorRect(null);
    activeQuestionElementRef.current = null;
  }, []);

  const handleBlockSelect = (type: EditorInsertType) => {
    setInserterOpen(false);
    setInsertIndex(undefined);
    if (type === 'welcome') {
      updateSurveyField('welcomeTitle', 'Welcome');
    } else if (type === 'thanks') {
      updateSurveyField('thankYouTitle', 'Thank You');
    } else {
      const created = addQuestion(type, insertIndex);
      // Bring the new block into view inside the canvas (after React has rendered it), without moving the page.
      if (created?.id) {
        const id = created.id;
        window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
          const node = document.querySelector<HTMLElement>(`[data-question-id="${CSS.escape(id)}"]`);
          if (node) scrollWithinEditor(node, { align: 'nearest' });
        }));
      }
    }
  };

  const activeQuestion = survey?.questions.find((q) => q.id === activeQuestionId) ?? null;

  const bulkInsertQuestion = survey?.questions.find((q) => q.id === (bulkInsertQuestionId ?? activeQuestionId)) ?? null;

  const openBulkInsert = useCallback((questionId: string | null) => {
    if (!questionId) return;
    setBulkInsertQuestionId(questionId);
    setBulkInsertOpen(true);
  }, []);

  const handleBulkApply = useCallback((updated: Question) => {
    updateQuestion(updated);
    setBulkInsertQuestionId(null);
  }, [updateQuestion]);

  if (isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="max-w-md space-y-3 text-center">
          <p className="text-sm text-muted-foreground">Admin accounts use the Admin Portal.</p>
          <Button onClick={() => navigate('/admin', { replace: true })}>Open Admin Portal</Button>
        </div>
      </div>
    );
  }

  if (!surveyId) {
    return (
      <div className="flex min-h-dvh items-center justify-center p-6">
        <div role="alert" className="max-w-md text-center">
          <h1 className="text-xl font-semibold">Survey not found</h1>
          <p className="mt-2 text-sm text-muted-foreground">This survey link is missing an id.</p>
          <Button className="mt-4" onClick={() => navigate('/dashboard')}>Back to dashboard</Button>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background" role="status" aria-label="Loading survey">
        <EditorSkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-dvh items-center justify-center p-6">
        <div role="alert" className="max-w-md text-center">
          <h1 className="text-2xl font-semibold">Error Loading Survey</h1>
          <p className="mt-2 text-muted-foreground">{error instanceof Error ? error.message : 'An unexpected error occurred'}</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button variant="outline" onClick={() => window.location.reload()}>Try Again</Button>
            <Button onClick={() => navigate('/dashboard')}>Back to dashboard</Button>
          </div>
        </div>
      </div>
    );
  }

  if (!survey) {
    return (
      <div className="flex min-h-dvh items-center justify-center p-6">
        <div role="alert" className="max-w-md text-center">
          <h1 className="text-xl font-semibold">Survey unavailable</h1>
          <p className="mt-2 text-sm text-muted-foreground">The survey could not be loaded. Try again or return to the dashboard.</p>
          <div className="mt-6 flex justify-center gap-3">
            <Button variant="outline" onClick={() => window.location.reload()}>Try Again</Button>
            <Button onClick={() => navigate('/dashboard')}>Back to dashboard</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider>
      {inserterOpen && (
        <BlockInserter
          anchorPosition={inserterPos}
          onSelect={handleBlockSelect}
          onClose={() => setInserterOpen(false)}
        />
      )}

      {/* Settings popover */}
      {activeQuestion && popoverAnchorRect && activeTab === 'edit' && (
        <QuestionSettingsPopover
          question={activeQuestion}
          questions={survey.questions}
          anchorRect={popoverAnchorRect}
          onQuestionChange={updateQuestion}
          onDelete={() => {
            deleteQuestion(activeQuestion.id);
            handleDeactivate();
          }}
          onDuplicate={() => duplicateQuestion(activeQuestion)}
          onMoveUp={survey.questions[0]?.id !== activeQuestion.id && (() => moveQuestionBy(activeQuestion.id, -1))}
          onMoveDown={survey.questions[survey.questions.length - 1]?.id !== activeQuestion.id && (() => moveQuestionBy(activeQuestion.id, 1))}
          onBulkInsert={() => {
            openBulkInsert(activeQuestion.id);
            handleDeactivate();
          }}
          onOpenLogic={() => {
            // Close the settings popover so it does not cover the logic panel it just opened.
            setLogicQuestionId(activeQuestionId);
            handleDeactivate();
          }}
          onClose={handleDeactivate}
        />
      )}

      {/* Bulk insert dialog */}
      <BulkInsertOptionsDialog
        open={bulkInsertOpen}
        onOpenChange={(open) => {
          setBulkInsertOpen(open);
          if (!open) setBulkInsertQuestionId(null);
        }}
        question={bulkInsertQuestion}
        onApply={handleBulkApply}
        targets={getBulkInsertTargets(
          bulkInsertQuestion?.type === 'matrix',
          bulkInsertQuestion?.type === 'ranking',
        )}
      />

      <div className="flex h-dvh max-h-dvh w-full overflow-clip bg-background">
        <SurveySidebar />
        <SidebarInset className="flex min-h-0 min-w-0 flex-1 flex-col overflow-clip">
          <SurveyNavigationHeader
            activeUsers={activeUsers}
            isSaving={isSaving}
            lastSaved={lastSaved}
            survey={survey}
            onPublishToggle={togglePublish}
            onSave={handleSave}
            statusText={
              saveError
                ? 'Save failed'
                : pendingChanges
                  ? 'Unsaved changes'
                  : null
            }
            onNavigateAway={() => {
              if (!pendingChanges) return true;
              return window.confirm('You have unsaved changes. Leave without saving?');
            }}
          />
          <div className="flex min-h-0 flex-1 flex-col overflow-clip">
            {isLoading ? (
              <EditorSkeleton />
            ) : error ? (
              <div className="flex items-center justify-center h-full">
                <div role="alert" className="text-center p-8 max-w-md">
                  <h2 className="text-2xl font-semibold mb-3 text-foreground">Error Loading Survey</h2>
                  <p className="text-muted-foreground">{error instanceof Error ? error.message : 'An unexpected error occurred'}</p>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <Button variant="outline" className="gap-2" onClick={() => window.location.reload()}>
                      Try Again
                    </Button>
                    <Button className="gap-2" onClick={() => navigate('/dashboard')}>
                      Back to dashboard
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <SurveyLayout activeTab={activeTab} setActiveTab={setActiveTab}>
                {activeTab === 'edit' && (
                  <EditorTabCanvas
                    width="full"
                    contentClassName="space-y-6"
                    onCanvasClick={handleDeactivate}
                  >
                    <div onClick={(e) => e.stopPropagation()}>
                      <SurveyTitle
                        title={survey.title || ''}
                        description={survey.description || ''}
                        onTitleChange={handleTitleChange}
                        onDescriptionChange={handleDescriptionChange}
                      />
                    </div>

                    <div onClick={(e) => e.stopPropagation()}>
                      <WelcomeCard
                        welcomeTitle={survey.welcomeTitle || ''}
                        welcomeMessage={survey.welcomeMessage || ''}
                        welcomeInstructions={survey.welcomeInstructions || ''}
                        welcomeButtonText={survey.welcomeButtonText || ''}
                        onWelcomeTitleChange={(v) => updateSurveyField('welcomeTitle', v)}
                        onWelcomeMessageChange={(v) => updateSurveyField('welcomeMessage', v)}
                        onWelcomeInstructionsChange={(v) => updateSurveyField('welcomeInstructions', v)}
                        onWelcomeButtonTextChange={(v) => updateSurveyField('welcomeButtonText', v)}
                      />
                    </div>

                    <QuestionSection
                      questions={survey.questions}
                      activeQuestionId={activeQuestionId}
                      logicQuestionId={logicQuestionId}
                      onSelectQuestion={handleSelectQuestion}
                      onActivateQuestion={handleActivateQuestion}
                      onUpdateQuestions={handleUpdateQuestions}
                      onDeleteQuestion={deleteQuestion}
                      onDuplicateQuestion={(q: Question) => duplicateQuestion(q)}
                      updateQuestion={updateQuestion}
                      onOpenInserter={openBlockInserter}
                      onCloseLogic={() => setLogicQuestionId(null)}
                    />

                    <div onClick={(e) => e.stopPropagation()}>
                      <ThankYouCard
                        thankYouTitle={survey.thankYouTitle || ''}
                        thankYouMessage={survey.thankYouMessage || ''}
                        thankYouButtonText={survey.thankYouButtonText || ''}
                        redirectUrl={survey.redirectUrl || ''}
                        onThankYouTitleChange={(v) => updateSurveyField('thankYouTitle', v)}
                        onThankYouMessageChange={(v) => updateSurveyField('thankYouMessage', v)}
                        onThankYouButtonTextChange={(v) => updateSurveyField('thankYouButtonText', v)}
                        onRedirectUrlChange={(v) => updateSurveyField('redirectUrl', v)}
                      />
                    </div>

                    <div onClick={(e) => e.stopPropagation()}>
                      <ManualSaveBar
                        pendingChanges={Boolean(pendingChanges)}
                        isSaving={isSaving}
                        saveError={saveError}
                        onSave={handleSave}
                      />
                    </div>
                  </EditorTabCanvas>
                )}

                {activeTab === 'settings' && (
                  <EditorTabCanvas width="full" contentClassName="space-y-8">
                    <SettingsWorkspace
                      survey={survey}
                      updateSurveyField={updateSurveyField}
                      pendingChanges={Boolean(pendingChanges)}
                      isSaving={isSaving}
                      saveError={saveError}
                      onSave={handleSave}
                      scrollToSection={settingsScrollTarget}
                    />
                  </EditorTabCanvas>
                )}

                {activeTab === 'answers' && (
                  <div className="h-full flex-1 min-h-0">
                    <AnswersTab
                      survey={survey}
                      responses={responses}
                      submissionResponses={submissionResponses}
                      insights={insights}
                      isLoading={responsesLoading}
                      error={responsesError instanceof Error ? responsesError : responsesError ? new Error(String(responsesError)) : null}
                      filteredResponses={filteredResponses}
                      totalResponses={totalResponses}
                      filterText={filterText}
                      setFilterText={setFilterText}
                      sortBy={sortBy}
                      setSortBy={(value: string) => setSortBy(value as 'default' | 'count' | 'alpha')}
                      chartType={chartType}
                      handleChartTypeChange={handleChartTypeChange}
                      exportToCSV={exportToCSV}
                      onExport={exportReport}
                      isExporting={isExporting}
                    />
                  </div>
                )}

                {activeTab === 'recordings' && (
                  <EditorTabCanvas width="full" contentClassName="space-y-8">
                    <RecordingsTab surveyId={surveyId} />
                  </EditorTabCanvas>
                )}
              </SurveyLayout>
            )}
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
};

export default SurveyEditorPage;
