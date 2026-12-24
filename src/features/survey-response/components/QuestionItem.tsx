
import React from 'react';
import { AnswerValue, Question } from '@/types/survey';
import { QuestionRenderer } from './QuestionRenderer';
import { QuestionMedia } from './QuestionMedia';
import { isContentBlock } from '@/features/survey-editor/lib/editor-blocks';
import { getSafeHttpUrl } from '@/lib/safe-url';

interface QuestionItemProps {
  question: Question;
  /** 1-based display serial among answerable questions; omit/null for unnumbered blocks */
  index: number | null;
  answers: Record<string, AnswerValue>;
  onAnswerChange: (questionId: string, value: AnswerValue) => void;
  responseId?: string;
  onRecordingComplete?: (questionId: string, recordingUrl: string) => void;
  error?: string | null;
  disabled?: boolean;
}

export const QuestionItem: React.FC<QuestionItemProps> = ({
  question,
  index,
  answers,
  onAnswerChange,
  responseId,
  onRecordingComplete,
  error,
  disabled = false,
}) => {
  const isContent = isContentBlock(question);
  const safeFigmaUrl = getSafeHttpUrl(question.figmaPrototypeUrl);
  const serialNumber = typeof index === 'number' && index > 0 ? index : null;
  
  return (
    <div
      id={`question-${question.id}`}
      className={`${isContent ? 'py-3' : 'py-12'} animate-in fade-in slide-in-from-bottom-4 duration-700`}
    >
      {!isContent && (
        <div className="space-y-4 mb-8">
          <h3 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight leading-tight">
            {serialNumber !== null && (
              <span className="mr-2 tabular-nums text-muted-foreground" aria-hidden="true">
                {serialNumber}.{" "}
              </span>
            )}
            <span>{question.text}</span>
            {question.isRequired && (
              <>
                <span className="ml-1 text-red-500" aria-hidden="true" data-testid="required-indicator">*</span>
                <span className="sr-only"> (required)</span>
              </>
            )}
          </h3>
          
          {question.description && (
            <p className="text-lg text-muted-foreground font-medium leading-relaxed max-w-2xl">
              {question.description}
            </p>
          )}
        </div>
      )}

      <div className="space-y-6">
        <QuestionMedia media={question.media} />

        {safeFigmaUrl && (
          <div className="mt-4">
            <a 
              href={safeFigmaUrl} 
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm font-bold text-primary/60 hover:text-primary transition-colors uppercase tracking-widest"
            >
              View Figma Prototype ↗
            </a>
          </div>
        )}

        <div className="pt-4">
          <fieldset disabled={disabled} className="min-w-0 border-0 p-0" data-disabled={disabled ? 'true' : undefined}>
          <QuestionRenderer 
            question={question} 
            answers={answers} 
            onAnswerChange={disabled ? () => undefined : onAnswerChange}
            error={error}
            disabled={disabled}
          />
          </fieldset>
          {error ? (
            <p
              id={`question-${question.id}-error`}
              role="alert"
              className="mt-2 text-sm text-destructive"
              data-testid={`question-error-${question.id}`}
            >
              {error}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
};
