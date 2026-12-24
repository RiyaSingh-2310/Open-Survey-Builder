import React from 'react';

import { DatePicker } from '@/components/ui/date-picker';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TimePicker } from '@/components/ui/time-picker';
import { validateDateRangeValue, validateDateValue, validateTimeValue, type DateRangeValue } from '@/lib/date-time';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import type {
  AnswerValue,
  FileUploadAnswerValue,
  MatrixAnswerValue,
  PaymentAnswerValue,
  Question,
  RankingAnswerValue,
  SignatureAnswerValue,
  VerificationAnswerValue,
} from '@/types/survey';
import {
  isFileUploadAnswerValue,
  isMatrixAnswerValue,
  isPaymentAnswerValue,
  isRankingAnswerValue,
  isSignatureAnswerValue,
  isVerificationAnswerValue,
} from '@/lib/answer-values';
import {
  getNormalizedBlockType,
  isContentBlock,
  isScaleBlock,
  isTextInputBlock,
} from '@/features/survey-editor/lib/editor-blocks';
import { MultipleChoiceRenderer } from './MultipleChoiceRenderer';
import { CheckboxesRenderer } from './CheckboxesRenderer';
import { LikertScaleRenderer } from './LikertScaleRenderer';
import { NpsQuestionRenderer } from './NpsQuestionRenderer';
import { npsFollowUpKey } from '@/lib/nps';
import { RankingQuestionRenderer } from './RankingQuestionRenderer';
import { MatrixQuestionRenderer } from './MatrixQuestionRenderer';
import { FileUploadQuestionRenderer } from './FileUploadQuestionRenderer';
import { SignatureQuestionRenderer } from './SignatureQuestionRenderer';
import { VerificationQuestionRenderer } from './VerificationQuestionRenderer';
import { PaymentQuestionRenderer } from './PaymentQuestionRenderer';

interface QuestionRendererProps {
  question: Question;
  answers: Record<string, AnswerValue>;
  onAnswerChange: (questionId: string, value: AnswerValue) => void;
  error?: string | null;
  disabled?: boolean;
}

/** "12 / 200" under a text answer that has a character limit; the minimum is shown until it is reached. */
const CharacterCounter: React.FC<{ question: Question; length: number }> = ({ question, length }) => {
  const min = typeof question.minLength === 'number' && question.minLength > 0 ? question.minLength : undefined;
  const max = typeof question.maxLength === 'number' && question.maxLength > 0 ? question.maxLength : undefined;
  if (min === undefined && max === undefined) {
    return null;
  }
  const belowMin = min !== undefined && length > 0 && length < min;
  return (
    <p
      data-testid="character-counter"
      aria-live="polite"
      className={`mt-2 px-2 text-right text-xs ${belowMin ? 'text-red-500' : 'text-muted-foreground'}`}
    >
      {max !== undefined ? `${length} / ${max}` : `${length}`}
      {min !== undefined && length < min ? ` · at least ${min} characters` : ''}
    </p>
  );
};

const parseDateRangeAnswer = (value: string): DateRangeValue => {
  const [from, to] = value.split('/');
  return { from: from || undefined, to: to || undefined };
};

export const QuestionRenderer: React.FC<QuestionRendererProps> = ({
  question,
  answers,
  onAnswerChange,
  error,
  disabled = false,
}) => {
  const normalizedBlockType = getNormalizedBlockType(question);

  if (isContentBlock(question)) {
    if (normalizedBlockType === 'divider') {
      return <div className="h-px w-full bg-border/80" />;
    }

    if (normalizedBlockType === 'title') {
      return <div className="text-5xl font-bold tracking-tight text-foreground">{question.text}</div>;
    }

    if (normalizedBlockType === 'heading1' || normalizedBlockType === 'heading') {
      return <div className="text-4xl font-semibold tracking-tight text-foreground">{question.text}</div>;
    }

    if (normalizedBlockType === 'heading2') {
      return <div className="text-2xl font-semibold text-foreground/85">{question.text}</div>;
    }

    if (normalizedBlockType === 'heading3') {
      return <div className="text-xl font-semibold text-foreground/75">{question.text}</div>;
    }

    if (normalizedBlockType === 'label') {
      return <div className="text-[11px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">{question.text}</div>;
    }

    if (normalizedBlockType === 'textBlock') {
      return <div className="max-w-2xl text-lg leading-8 text-muted-foreground">{question.text}</div>;
    }

    if (normalizedBlockType === 'pageBreak') {
      return <div className="rounded-[24px] border border-dashed border-border/70 bg-muted/10 px-4 py-3 text-sm text-muted-foreground">Page break</div>;
    }

    if (normalizedBlockType === 'audio') {
      const audioUrl = question.mediaUrl || question.media?.url;
      return audioUrl ? (
        <audio controls src={audioUrl} className="w-full" />
      ) : (
        <div className="rounded-[24px] border border-dashed border-border/70 bg-muted/10 px-4 py-3 text-sm text-muted-foreground">
          Audio media has not been configured for this block.
        </div>
      );
    }

    if (normalizedBlockType === 'image' || question.media?.type === 'image' || question.media?.type === 'gif') {
      const imageUrl = question.mediaUrl || question.media?.url;
      return imageUrl ? (
        <img
          src={imageUrl}
          alt={question.text || 'Survey image'}
          className="max-h-[480px] w-full rounded-[24px] object-contain"
        />
      ) : (
        <div className="rounded-[24px] border border-dashed border-border/70 bg-muted/10 px-4 py-3 text-sm text-muted-foreground">
          Image media has not been configured for this block.
        </div>
      );
    }

    if (normalizedBlockType === 'video' || question.media?.type === 'video') {
      const videoUrl = question.mediaUrl || question.media?.url;
      return videoUrl ? (
        <video controls src={videoUrl} className="max-h-[480px] w-full rounded-[24px]" />
      ) : (
        <div className="rounded-[24px] border border-dashed border-border/70 bg-muted/10 px-4 py-3 text-sm text-muted-foreground">
          Video media has not been configured for this block.
        </div>
      );
    }

    if (normalizedBlockType === 'embed') {
      return question.embedUrl ? (
        <iframe
          src={question.embedUrl}
          className="w-full rounded-[24px] border border-border/70"
          style={{ height: 400 }}
          allow="autoplay; fullscreen"
          sandbox="allow-scripts allow-same-origin allow-presentation"
          title={question.text || 'Embedded content'}
        />
      ) : null;
    }

    return <div className="text-muted-foreground">{question.text}</div>;
  }

  if (isTextInputBlock(question)) {
    const value = (answers[question.id] as string) || '';

    if (question.inputType === 'textarea') {
      return (
        <div>
          <Textarea
            value={value}
            onChange={(event) => onAnswerChange(question.id, event.target.value)}
            rows={4}
            maxLength={question.maxLength && question.maxLength > 0 ? question.maxLength : undefined}
            placeholder={question.placeholder || 'Type your answer here...'}
            className="min-h-[120px] rounded-[24px] border-border/70 bg-muted/10 px-5 py-4 text-base shadow-none"
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={error ? `question-${question.id}-error` : undefined}
          />
          <CharacterCounter question={question} length={value.trim().length} />
        </div>
      );
    }

    const inputType = question.inputType || 'text';

    if (inputType === 'date') {
      return (
        <DatePicker
          id={`date-${question.id}`}
          value={value}
          onChange={(next) => onAnswerChange(question.id, next)}
          placeholder={question.placeholder || 'Select a date'}
          aria-label={question.text || 'Select a date'}
          min={question.minDate}
          max={question.maxDate}
          disabled={disabled}
          error={value ? validateDateValue(value, { min: question.minDate, max: question.maxDate }) : null}
          variant="field"
        />
      );
    }

    if (inputType === 'time') {
      return (
        <TimePicker
          id={`time-${question.id}`}
          value={value}
          onChange={(next) => onAnswerChange(question.id, next)}
          placeholder={question.placeholder || 'Select a time'}
          aria-label={question.text || 'Select a time'}
          min={question.minTime}
          max={question.maxTime}
          disabled={disabled}
          error={value ? validateTimeValue(value, { min: question.minTime, max: question.maxTime }) : null}
          variant="field"
        />
      );
    }

    if (inputType === 'dateRange') {
      const range = parseDateRangeAnswer(value);
      return (
        <DateRangePicker
          id={`date-range-${question.id}`}
          value={range}
          onChange={(next) => onAnswerChange(question.id, next.from || next.to ? `${next.from ?? ''}/${next.to ?? ''}` : '')}
          placeholder={question.placeholder || 'Select a date range'}
          min={question.minDate}
          max={question.maxDate}
          disabled={disabled}
          error={value ? validateDateRangeValue(range, { min: question.minDate, max: question.maxDate }) : null}
          variant="field"
        />
      );
    }

    return (
      <div>
        <Input
          value={value}
          onChange={(event) => {
            const next = event.target.value;
            if (inputType === 'number' && next !== '' && !/^-?\d*\.?\d*$/.test(next)) {
              return;
            }
            onAnswerChange(question.id, next);
          }}
          type={inputType === 'number' ? 'text' : inputType}
          inputMode={inputType === 'number' ? 'decimal' : undefined}
          maxLength={question.maxLength && question.maxLength > 0 ? question.maxLength : undefined}
          placeholder={question.placeholder || 'Type your answer here...'}
          className="h-14 rounded-[24px] border-border/70 bg-muted/10 px-5 text-base shadow-none"
          aria-label={question.text || 'Answer'}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? `question-${question.id}-error` : undefined}
        />
        {inputType !== 'number' && <CharacterCounter question={question} length={value.trim().length} />}
      </div>
    );
  }

  if (question.type === 'multipleChoice') {
    if (!question.options?.length) {
      return (
        <div className="rounded-[24px] border border-dashed border-border/70 bg-muted/10 px-5 py-4 text-sm text-muted-foreground">
          No options have been configured for this question.
        </div>
      );
    }

    if (normalizedBlockType === 'dropdown') {
      return (
        <Select
          value={(answers[question.id] as string) || undefined}
          onValueChange={(next) => onAnswerChange(question.id, next)}
        >
          <SelectTrigger
            aria-label={question.text || 'Select an option'}
            className="h-14 rounded-[24px] border-border/70 bg-muted/10 px-5 text-base shadow-none focus:ring-1 focus:ring-offset-0"
          >
            <SelectValue placeholder="Select an option" />
          </SelectTrigger>
          <SelectContent className="max-h-72 rounded-[24px] border-border/70 p-2">
            {question.options.map((option) => (
              <SelectItem key={option.id} value={option.id} className="rounded-2xl py-2.5 text-base">
                {option.text}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    }

    return (
      <MultipleChoiceRenderer
        question={question}
        value={(answers[question.id] as string) || ''}
        onChange={(value) => onAnswerChange(question.id, value)}
      />
    );
  }

  if (question.type === 'checkboxes') {
    if (!question.options?.length) {
      return (
        <div className="rounded-[24px] border border-dashed border-border/70 bg-muted/10 px-5 py-4 text-sm text-muted-foreground">
          No options have been configured for this question.
        </div>
      );
    }

    // multiSelect and checkboxes both use checkbox controls so bulk-inserted
    // options render as selectable choices (not a native multi-select list box).
    return (
      <CheckboxesRenderer
        question={question}
        selectedValues={(answers[question.id] as string[]) || []}
        onChange={(values) => onAnswerChange(question.id, values)}
      />
    );
  }

  if (question.type === 'nps') {
    return (
      <NpsQuestionRenderer
        question={question}
        value={typeof answers[question.id] === 'string' ? (answers[question.id] as string) : ''}
        followUpValue={typeof answers[npsFollowUpKey(question.id)] === 'string'
          ? (answers[npsFollowUpKey(question.id)] as string)
          : ''}
        onChange={(value) => onAnswerChange(question.id, value)}
        onFollowUpChange={(value) => onAnswerChange(npsFollowUpKey(question.id), value)}
      />
    );
  }

  if (isScaleBlock(question)) {
    if (normalizedBlockType === 'rating') {
      return (
        <RadioGroup
          value={(answers[question.id] as string) || ''}
          onValueChange={(value) => onAnswerChange(question.id, value)}
          className="grid grid-cols-5 gap-3"
        >
          {question.options.map((option, index) => {
            const isSelected = (answers[question.id] as string) === option.id;

            return (
              <label
                key={option.id}
                htmlFor={`rating-${question.id}-${option.id}`}
                className={cn(
                  'flex cursor-pointer flex-col items-center justify-center rounded-[24px] border px-3 py-4 transition-all',
                  isSelected ? 'border-primary/30 bg-primary/5' : 'border-border/70 bg-muted/10',
                )}
              >
                <div className="text-xl">{'★'.repeat(index + 1)}</div>
                <span className="mt-2 text-xs text-muted-foreground">{option.text}</span>
                <RadioGroupItem id={`rating-${question.id}-${option.id}`} value={option.id} className="sr-only" />
              </label>
            );
          })}
        </RadioGroup>
      );
    }

    return (
      <LikertScaleRenderer
        question={question}
        value={(answers[question.id] as string) || ''}
        onChange={(value) => onAnswerChange(question.id, value)}
      />
    );
  }

  if (question.type === 'ranking') {
    return (
      <RankingQuestionRenderer
        question={question}
        value={isRankingAnswerValue(answers[question.id]) ? (answers[question.id] as RankingAnswerValue) : undefined}
        onChange={(value) => onAnswerChange(question.id, value)}
      />
    );
  }

  if (question.type === 'matrix') {
    return (
      <MatrixQuestionRenderer
        question={question}
        value={isMatrixAnswerValue(answers[question.id]) ? (answers[question.id] as MatrixAnswerValue) : undefined}
        onChange={(value) => onAnswerChange(question.id, value)}
      />
    );
  }

  if (question.type === 'fileUpload') {
    return (
      <FileUploadQuestionRenderer
        value={isFileUploadAnswerValue(answers[question.id]) ? (answers[question.id] as FileUploadAnswerValue) : undefined}
        onChange={(value) => onAnswerChange(question.id, value)}
      />
    );
  }

  if (question.type === 'signature') {
    return (
      <SignatureQuestionRenderer
        value={isSignatureAnswerValue(answers[question.id]) ? (answers[question.id] as SignatureAnswerValue) : undefined}
        onChange={(value) => onAnswerChange(question.id, value)}
      />
    );
  }

  if (question.type === 'payment') {
    return (
      <PaymentQuestionRenderer
        question={question}
        value={isPaymentAnswerValue(answers[question.id]) ? (answers[question.id] as PaymentAnswerValue) : undefined}
        onChange={(value) => onAnswerChange(question.id, value)}
      />
    );
  }

  if (question.type === 'recaptcha') {
    return (
      <VerificationQuestionRenderer
        value={isVerificationAnswerValue(answers[question.id]) ? (answers[question.id] as VerificationAnswerValue) : undefined}
        onChange={(value) => onAnswerChange(question.id, value)}
      />
    );
  }

  return (
    <div className="rounded-[24px] border border-dashed border-border/70 bg-muted/10 px-5 py-4 text-sm text-muted-foreground">
      This question type cannot be answered in the current build.
    </div>
  );
};
